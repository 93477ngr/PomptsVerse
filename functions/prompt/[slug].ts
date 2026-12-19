import {
  CFContext,
  SITE_ORIGIN,
  fetchPromptBySlugOrId,
  injectPromptMetadataIntoHtml
} from '../../cf-helpers/firestore';

export async function onRequest(context: CFContext): Promise<Response> {
  const url = new URL(context.request.url);
  const rawSlug = Array.isArray(context.params.slug)
    ? context.params.slug[0]
    : context.params.slug;
  const cleanSlug = decodeURIComponent(rawSlug || '').replace(/\/+$/, '').trim();

  if (!cleanSlug) {
    return Response.redirect(`${url.origin}/`, 301);
  }

  // 1. Check if static pre-rendered HTML exists (0 Firestore reads)
  try {
    const staticAssetUrl = new URL(`/prompt/${encodeURIComponent(cleanSlug)}.html`, url.origin);
    const staticResp = await context.env.ASSETS.fetch(staticAssetUrl);
    if (staticResp.ok) {
      const staticHtml = await staticResp.text();
      if (!staticHtml.includes('404 - Page Not Found')) {
        return new Response(staticHtml, {
          status: 200,
          headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=300, s-maxage=900'
          }
        });
      }
    }
  } catch {
    // Fall through to dynamic Firestore lookup
  }

  // 2. Check Cloudflare edge cache for dynamically rendered new prompts (e.g. added via Admin Panel)
  const edgeCache = typeof caches !== 'undefined' ? (caches as any).default : null;
  const cacheKey = new Request(`${SITE_ORIGIN}/__cf_prompt_ssr_v1/${encodeURIComponent(cleanSlug)}`);
  if (edgeCache) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) return cached;
    } catch {
      // Ignore cache error
    }
  }

  // 3. Dynamically fetch prompt from Firestore REST API (works for ALL newly added prompts!)
  const prompt = await fetchPromptBySlugOrId(cleanSlug);
  if (!prompt) {
    try {
      const notFoundAsset = await context.env.ASSETS.fetch(new URL('/404.html', url.origin));
      const notFoundHtml = await notFoundAsset.text();
      return new Response(notFoundHtml, {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'no-store'
        }
      });
    } catch {
      return new Response('Prompt Not Found', { status: 404 });
    }
  }

  // 4. Hydrate base index.html with exact prompt OG tags, canonical, title & SSR details
  const baseAsset = await context.env.ASSETS.fetch(new URL('/index.html', url.origin));
  const baseHtml = await baseAsset.text();
  const ssrHtml = injectPromptMetadataIntoHtml(baseHtml, prompt, cleanSlug);

  const response = new Response(ssrHtml, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'public, max-age=300, s-maxage=600'
    }
  });

  if (edgeCache && context.waitUntil) {
    context.waitUntil(edgeCache.put(cacheKey, response.clone()));
  }

  return response;
}
