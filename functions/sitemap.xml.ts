import { CFContext, SITE_ORIGIN, runCollectionListQuery } from '../cf-helpers/firestore';

const EXCLUDED_PATHS = new Set([
  '/search',
  '/dashboard',
  '/admin',
  '/admin.html',
  '/404',
  '/blog-detail',
  '/couple-vibes',
  '/couples',
  '/couple',
  '/boys',
  '/boysprompts',
  '/girls',
  '/girlsprompts',
  '/treding'
]);

const STATIC_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/categories', priority: '0.9', changefreq: 'daily' },
  { path: '/trending', priority: '0.9', changefreq: 'daily' },
  { path: '/featured', priority: '0.8', changefreq: 'daily' },
  { path: '/latest', priority: '0.8', changefreq: 'daily' },
  { path: '/blog', priority: '0.8', changefreq: 'daily' },
  { path: '/collections', priority: '0.8', changefreq: 'weekly' },
  { path: '/about', priority: '0.7', changefreq: 'monthly' },
  { path: '/contact', priority: '0.7', changefreq: 'monthly' },
  { path: '/docs', priority: '0.6', changefreq: 'monthly' },
  { path: '/privacy', priority: '0.5', changefreq: 'monthly' },
  { path: '/terms', priority: '0.5', changefreq: 'monthly' },
  { path: '/disclaimer', priority: '0.5', changefreq: 'monthly' },
  { path: '/cookies', priority: '0.5', changefreq: 'monthly' }
];

function toDateStr(ts: any, fallback: string): string {
  if (ts && typeof ts === 'object' && ts.seconds) {
    return new Date(ts.seconds * 1000).toISOString().split('T')[0];
  }
  if (typeof ts === 'string' && ts.includes('-')) {
    return ts.split('T')[0];
  }
  return fallback;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function onRequest(context: CFContext): Promise<Response> {
  const edgeCache = typeof caches !== 'undefined' ? (caches as any).default : null;
  const cacheKey = new Request(`${SITE_ORIGIN}/__cf_sitemap_v2.xml`);
  if (edgeCache) {
    try {
      const cached = await edgeCache.match(cacheKey);
      if (cached) return cached;
    } catch {
      // Ignore cache error
    }
  }

  try {
    const [categories, tools, blogs, prompts] = await Promise.all([
      runCollectionListQuery('categories', 200),
      runCollectionListQuery('aiTools', 100),
      runCollectionListQuery('blogs', 300),
      runCollectionListQuery('prompts', 1500, { field: 'status', value: 'approved' })
    ]);

    if (prompts.length === 0) {
      // Fallback to static build sitemap if Firestore REST had an issue
      return context.env.ASSETS.fetch(new URL('/sitemap.xml', context.request.url));
    }

    const today = new Date().toISOString().split('T')[0];
    const entries: Array<{
      path: string;
      lastmod: string;
      changefreq: string;
      priority: string;
      imageMeta?: { loc: string; title: string; caption: string };
    }> = [];

    for (const r of STATIC_ROUTES) {
      entries.push({ ...r, lastmod: today });
    }

    for (const c of categories) {
      if (c.isActive === false || c.status === 'inactive') continue;
      const slug =
        c.slug && c.slug !== c.id
          ? String(c.slug).trim()
          : String(c.name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (slug) {
        entries.push({ path: `/${slug}`, lastmod: today, changefreq: 'daily', priority: '0.8' });
      }
    }

    for (const t of tools) {
      if (t.isActive === false || t.status === 'inactive') continue;
      const slug = t.slug
        ? String(t.slug).toLowerCase().trim()
        : String(t.name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (slug) {
        entries.push({ path: `/${slug}`, lastmod: today, changefreq: 'weekly', priority: '0.8' });
      }
    }

    const nowMs = Date.now();
    for (const b of blogs) {
      const isFutureScheduled = b.status === 'scheduled' && b.publishDate?.seconds && b.publishDate.seconds * 1000 > nowMs;
      if (b.status === 'published' && !isFutureScheduled) {
        const slug = String(b.slug || b.id || '').trim().replace(/^\/+|\/+$/g, '');
        if (!slug || /\s/.test(slug)) continue;
        entries.push({
          path: `/blog/${slug}`,
          lastmod: toDateStr(b.updatedAt || b.publishDate || b.timestamp, today),
          changefreq: 'weekly',
          priority: '0.8'
        });
      }
    }

    for (const p of prompts) {
      const slug = String(p.slug || p.id || '').trim().replace(/^\/+|\/+$/g, '');
      if (!slug || /\s/.test(slug)) continue;
      const imageMeta =
        p.image && typeof p.image === 'string' && p.image.trim()
          ? {
              loc: `${SITE_ORIGIN}/images/${encodeURIComponent(slug)}.jpg`,
              title: String(p.title || 'AI Prompt Reference Image'),
              caption: `${p.title || 'AI Prompt'} – Free ${p.tool || 'AI'} ${p.category || 'Prompt'} on PromptsOne`
            }
          : undefined;
      entries.push({
        path: `/prompt/${slug}`,
        lastmod: toDateStr(p.updatedAt || p.createdAt, today),
        changefreq: 'weekly',
        priority: '0.7',
        imageMeta
      });
    }

    const seen = new Set<string>();
    const cleanEntries = entries.filter(e => {
      const p = e.path === '/' ? '/' : e.path.replace(/\/+$/, '').trim();
      if (!p || EXCLUDED_PATHS.has(p) || seen.has(p)) return false;
      seen.add(p);
      return true;
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${cleanEntries
      .map(u => {
        const imgXml = u.imageMeta
          ? `\n    <image:image>\n      <image:loc>${escapeXml(u.imageMeta.loc)}</image:loc>\n      <image:title>${escapeXml(u.imageMeta.title)}</image:title>\n      <image:caption>${escapeXml(u.imageMeta.caption)}</image:caption>\n    </image:image>`
          : '';
        return `  <url>\n    <loc>${escapeXml(`${SITE_ORIGIN}${u.path}`)}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>${imgXml}\n  </url>`;
      })
      .join('\n')}\n</urlset>\n`;

    const resp = new Response(xml, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, max-age=3600, s-maxage=14400'
      }
    });

    if (edgeCache && context.waitUntil) {
      context.waitUntil(edgeCache.put(cacheKey, resp.clone()));
    }
    return resp;
  } catch {
    return context.env.ASSETS.fetch(new URL('/sitemap.xml', context.request.url));
  }
}
