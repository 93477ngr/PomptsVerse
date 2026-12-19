import {
  CFContext,
  SITE_ORIGIN,
  escapeHtml,
  optimizeOgImageUrl,
  fetchBlogBySlugOrId
} from '../../cf-helpers/firestore';

export async function onRequest(context: CFContext): Promise<Response> {
  const url = new URL(context.request.url);
  const rawSlug = Array.isArray(context.params.slug)
    ? context.params.slug[0]
    : context.params.slug;
  const cleanSlug = decodeURIComponent(rawSlug || '').replace(/\/+$/, '').trim();

  if (!cleanSlug) {
    return Response.redirect(`${url.origin}/blog`, 301);
  }

  // 1. Serve pre-rendered static HTML first (0 Firestore reads)
  try {
    const staticAssetUrl = new URL(`/blog/${encodeURIComponent(cleanSlug)}.html`, url.origin);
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

  // 2. Check Cloudflare edge cache
  const edgeCache = typeof caches !== 'undefined' ? (caches as any).default : null;
  const cacheKey = new Request(`${SITE_ORIGIN}/__cf_blog_ssr_v1/${encodeURIComponent(cleanSlug)}`);
  if (edgeCache) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) return cached;
    } catch {
      // Ignore
    }
  }

  // 3. Dynamically fetch newly published blog from Firestore REST API
  const blog = await fetchBlogBySlugOrId(cleanSlug);
  if (!blog) {
    try {
      const notFoundAsset = await context.env.ASSETS.fetch(new URL('/404.html', url.origin));
      return new Response(await notFoundAsset.text(), {
        status: 404,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'X-Robots-Tag': 'noindex, nofollow',
          'Cache-Control': 'no-store'
        }
      });
    } catch {
      return new Response('Blog Post Not Found', { status: 404 });
    }
  }

  const baseAsset = await context.env.ASSETS.fetch(new URL('/index.html', url.origin));
  let html = await baseAsset.text();

  const finalSlug = (blog.slug || blog.id || cleanSlug).trim();
  const blogUrl = `${SITE_ORIGIN}/blog/${encodeURIComponent(finalSlug)}`;
  const title = `${blog.title || 'AI Prompting Guide'} | PromptsOne Blog`;
  const description = blog.summary || `Read ${blog.title} on PromptsOne.`;
  const ogImage = optimizeOgImageUrl(blog.featuredImage || blog.image);

  html = html.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(/<meta name="description" content=".*?" \/>/i, `<meta name="description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta name="robots" content=".*?" \/>/i, '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />');
  html = html.replace(/<link id="canonical-url" rel="canonical" href=".*?" \/>/i, `<link id="canonical-url" rel="canonical" href="${blogUrl}" />`);
  html = html.replace(/<meta property="og:type" content=".*?" \/>/i, '<meta property="og:type" content="article" />');
  html = html.replace(/<meta property="og:title" content=".*?" \/>/i, `<meta property="og:title" content="${escapeHtml(title)}" />`);
  html = html.replace(/<meta property="og:description" content=".*?" \/>/i, `<meta property="og:description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta property="og:url" content=".*?" \/>/i, `<meta property="og:url" content="${blogUrl}" />`);
  html = html.replace(/<meta property="og:image" content=".*?" \/>/i, `<meta property="og:image" content="${escapeHtml(ogImage)}" />`);
  html = html.replace(/<meta property="og:image:secure_url" content=".*?" \/>/i, `<meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" />`);
  html = html.replace(/<meta property="og:image:type" content=".*?" \/>/i, '<meta property="og:image:type" content="image/jpeg" />');
  html = html.replace(/<meta name="twitter:card" content=".*?" \/>/i, '<meta name="twitter:card" content="summary_large_image" />');
  html = html.replace(/<meta name="twitter:title" content=".*?" \/>/i, `<meta name="twitter:title" content="${escapeHtml(title)}" />`);
  html = html.replace(/<meta name="twitter:description" content=".*?" \/>/i, `<meta name="twitter:description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta name="twitter:image" content=".*?" \/>/i, `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`);

  html = html.replace('id="view-home" class="view-panel"', 'id="view-home" class="view-panel hidden" hidden aria-hidden="true"');
  html = html.replace(/id="view-blog-detail"\s+class="view-panel\s+hidden([^"]*)"(?:\s+hidden)?(?:\s+aria-hidden="true")?/i, 'id="view-blog-detail" class="view-panel$1"');
  html = html.replace(/<h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">.*?<\/h1>/i, '<div class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Free AI Prompts &amp; Image Inspiration Gallery</div>');

  const articleHtml = `
    <div class="space-y-6">
      <h1 class="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 leading-tight">${escapeHtml(blog.title || '')}</h1>
      ${blog.featuredImage ? `<img src="${escapeHtml(ogImage)}" alt="${escapeHtml(blog.title || '')}" class="w-full max-h-[460px] object-cover rounded-2xl" />` : ''}
      <div class="prose blog-content max-w-none text-slate-700 leading-relaxed">${blog.contentHTML || blog.content || ''}</div>
    </div>
  `;
  html = html.replace(/<(article|div) id="blog-detail-content"[^>]*>.*?<\/\1>/is, `<article id="blog-detail-content" class="lg:col-span-8 space-y-6 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-card">${articleHtml}</article>`);

  const response = new Response(html, {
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
