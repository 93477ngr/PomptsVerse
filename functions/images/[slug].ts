import {
  CFContext,
  SITE_ORIGIN,
  fetchPromptBySlugOrId
} from '../../cf-helpers/firestore';
import { buildCloudinaryUrl, resolveCloudinaryPreset } from '../../shared/cloudinaryUrl.mjs';

type CloudinaryPreset = 'thumb' | 'card' | 'hero';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80';

function buildStandardizedImageUrl(rawUrl: string, preset: CloudinaryPreset): string {
  if (!rawUrl || typeof rawUrl !== 'string') return FALLBACK_IMAGE;
  let clean = rawUrl.trim();
  if (
    !clean ||
    clean.startsWith('/images/') ||
    clean.startsWith(`${SITE_ORIGIN}/images/`) ||
    clean === '/' ||
    clean === SITE_ORIGIN ||
    clean === `${SITE_ORIGIN}/`
  ) {
    return FALLBACK_IMAGE;
  }
  if (clean.startsWith('http://')) {
    clean = clean.replace('http://', 'https://');
  }
  if (clean.startsWith('/')) {
    clean = `${SITE_ORIGIN}${clean}`;
  }
  return buildCloudinaryUrl(clean, preset);
}

export async function onRequest(context: CFContext): Promise<Response> {
  const url = new URL(context.request.url);
  const rawParam = Array.isArray(context.params.slug)
    ? context.params.slug[0]
    : context.params.slug;
  const decodedParam = decodeURIComponent(rawParam || '').trim();

  if (!decodedParam) {
    return new Response('Image Not Found', { status: 404 });
  }

  const extMatch = decodedParam.match(/\.(jpe?g|webp|png)$/i);
  const ext = extMatch ? extMatch[1].toLowerCase() : 'jpg';
  const format: 'jpg' | 'webp' = ext === 'webp' ? 'webp' : 'jpg';
  const cleanSlug = decodedParam.replace(/\.(jpe?g|webp|png)$/i, '').replace(/\/+$/, '').trim();

  const presetParam = url.searchParams.get('preset');
  const wParam = Number(url.searchParams.get('w'));
  const preset: CloudinaryPreset = presetParam
    ? resolveCloudinaryPreset(presetParam as CloudinaryPreset)
    : Number.isFinite(wParam) && wParam > 0
      ? resolveCloudinaryPreset(wParam)
      : (format === 'jpg' ? 'hero' : 'card');
  const versionParam = (url.searchParams.get('v') || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32);

  if (!cleanSlug) {
    return new Response('Image Not Found', { status: 404 });
  }

  // Check Cloudflare Edge Cache first (v5 prefix uses fixed preset derivatives)
  const edgeCache = typeof caches !== 'undefined' ? (caches as any).default : null;
  const cacheUrl = `${SITE_ORIGIN}/__cf_img_v5/${encodeURIComponent(cleanSlug)}.${format}?preset=${preset}${versionParam ? `&v=${versionParam}` : ''}`;
  const cacheKey = new Request(cacheUrl);
  if (edgeCache) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) return cached;
    } catch {
      // Ignore cache error
    }
  }

  const prompt = await fetchPromptBySlugOrId(cleanSlug);
  if (!prompt) {
    return new Response('Prompt Image Not Found', {
      status: 404,
      headers: { 'X-Robots-Tag': 'noindex, nofollow' }
    });
  }

  const sourceUrl = buildStandardizedImageUrl(String(prompt.image || ''), preset);
  const upstreamAccept = format === 'webp'
    ? 'image/webp,image/avif,image/*,*/*;q=0.8'
    : 'image/jpeg,image/png,*/*;q=0.8';

  try {
    let upstream = await fetch(sourceUrl, { headers: { Accept: upstreamAccept } });
    if (!upstream.ok && sourceUrl !== FALLBACK_IMAGE) {
      upstream = await fetch(FALLBACK_IMAGE);
    }
    if (!upstream.ok) {
      return new Response('Upstream Image Unavailable', { status: 502 });
    }

    const contentType = upstream.headers.get('Content-Type') || (format === 'webp' ? 'image/webp' : 'image/jpeg');
    // Unversioned direct URLs refresh every 5-10 min so Admin image removals/edits propagate fast;
    // versioned URLs (?v=...) cache aggressively since a new image always gets a new version param.
    const cacheControl = versionParam
      ? 'public, max-age=604800, s-maxage=2592000'
      : 'public, max-age=300, s-maxage=600';
    const headers = new Headers({
      'Content-Type': contentType,
      'Cache-Control': cacheControl,
      'Content-Disposition': `inline; filename="${cleanSlug}.${format}"`,
      'X-Robots-Tag': 'index, follow',
      'Access-Control-Allow-Origin': '*'
    });

    const response = new Response(upstream.body, { status: 200, headers });
    if (edgeCache && context.waitUntil) {
      context.waitUntil(edgeCache.put(cacheKey, response.clone()));
    }
    return response;
  } catch {
    return Response.redirect(sourceUrl, 302);
  }
}
