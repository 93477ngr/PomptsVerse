import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, getDoc, query, where, orderBy, limit } from 'firebase/firestore';

const BASE_URL = 'https://promptsone.com';

const firebaseConfig = {
  apiKey: 'AIzaSyBlG12KHQmiAw28sgULgkvyd1G829EU0rg',
  authDomain: 'promptsverse-ai.firebaseapp.com',
  projectId: 'promptsverse-ai',
  storageBucket: 'promptsverse-ai.firebasestorage.app',
  messagingSenderId: '643305778874',
  appId: '1:643305778874:web:44e92dc6109479f04c9c83'
};

export async function generateSitemap() {
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  // Fetch SEO settings for genuine homepage lastmod
  let homeLastmod = '2026-10-29';
  try {
    const seoSnap = await getDoc(doc(db, 'settings', 'seo'));
    if (seoSnap.exists() && seoSnap.data().updatedAt?.seconds) {
      homeLastmod = new Date(seoSnap.data().updatedAt.seconds * 1000).toISOString().split('T')[0];
    }
  } catch (e) {
    console.warn('Using baseline lastmod for homepage:', e.message);
  }

  // Real canonical public static pages (strictly excluding /search, /dashboard, /admin, /404)
  const staticPages = [
    { path: '/', priority: '1.0', changefreq: 'daily', lastmod: homeLastmod },
    { path: '/categories', priority: '0.9', changefreq: 'daily', lastmod: homeLastmod },
    { path: '/trending', priority: '0.9', changefreq: 'daily', lastmod: homeLastmod },
    { path: '/featured', priority: '0.8', changefreq: 'daily', lastmod: homeLastmod },
    { path: '/latest', priority: '0.8', changefreq: 'daily', lastmod: homeLastmod },
    { path: '/blog', priority: '0.8', changefreq: 'daily', lastmod: '2026-11-30' },
    { path: '/collections', priority: '0.8', changefreq: 'weekly', lastmod: '2026-10-29' },
    { path: '/about', priority: '0.7', changefreq: 'monthly', lastmod: '2026-11-30' },
    { path: '/contact', priority: '0.7', changefreq: 'monthly', lastmod: '2026-11-30' },
    { path: '/docs', priority: '0.6', changefreq: 'monthly', lastmod: '2026-11-30' },
    { path: '/privacy', priority: '0.5', changefreq: 'monthly', lastmod: '2026-11-30' },
    { path: '/terms', priority: '0.5', changefreq: 'monthly', lastmod: '2026-11-30' },
    { path: '/disclaimer', priority: '0.5', changefreq: 'monthly', lastmod: '2026-12-07' },
    { path: '/cookies', priority: '0.5', changefreq: 'monthly', lastmod: '2026-11-30' }
  ];

  // Fetch Active Categories
  const categoryEntries = [];
  try {
    const catSnap = await getDocs(collection(db, 'categories'));
    catSnap.forEach(d => {
      const c = d.data();
      if (c.isActive !== false && c.status !== 'inactive') {
        const slug = c.slug && c.slug !== d.id ? c.slug : c.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        categoryEntries.push({
          path: `/${slug}`,
          priority: '0.8',
          changefreq: 'daily',
          lastmod: homeLastmod
        });
      }
    });
    console.log(`Included ${categoryEntries.length} active categories in sitemap`);
  } catch (err) {
    console.warn('Notice querying categories for sitemap:', err.message);
  }

  // Fetch Active AI Tools
  const toolEntries = [];
  try {
    const toolSnap = await getDocs(collection(db, 'aiTools'));
    toolSnap.forEach(d => {
      const t = d.data();
      if (t.isActive !== false && t.status !== 'inactive') {
        const slug = t.slug ? t.slug.toLowerCase().trim() : t.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (slug) {
          toolEntries.push({
            path: `/${slug}`,
            priority: '0.8',
            changefreq: 'weekly',
            lastmod: homeLastmod
          });
        }
      }
    });
    console.log(`Included ${toolEntries.length} active AI tools in sitemap`);
  } catch (err) {
    console.warn('Notice querying aiTools for sitemap:', err.message);
  }

  // Fetch Published Blogs from CMS
  const blogEntries = [];
  try {
    const blogSnap = await getDocs(query(collection(db, 'blogs')));
    const now = new Date();

    blogSnap.forEach(docSnap => {
      const b = docSnap.data();
      // Only include genuinely published blogs (skip drafts, deleted, malformed slugs, or future scheduled posts)
      const isFutureScheduled = b.status === 'scheduled' && b.publishDate?.seconds && (b.publishDate.seconds * 1000 > now.getTime());
      if (b.status === 'published' && !isFutureScheduled) {
        const slug = (b.slug ? b.slug.trim() : docSnap.id).replace(/^\/+|\/+$/g, '');
        if (!slug || /\s/.test(slug)) return;
        
        let genuineDate = '2026-11-05';
        if (b.publishDate?.seconds) {
          genuineDate = new Date(b.publishDate.seconds * 1000).toISOString().split('T')[0];
        } else if (b.timestamp?.seconds) {
          genuineDate = new Date(b.timestamp.seconds * 1000).toISOString().split('T')[0];
        } else if (b.publishDate && typeof b.publishDate === 'string') {
          genuineDate = b.publishDate.split('T')[0];
        }

        blogEntries.push({
          path: `/blog/${slug}`,
          priority: '0.8',
          changefreq: 'weekly',
          lastmod: genuineDate
        });
      }
    });
    console.log(`Included ${blogEntries.length} published blog articles from CMS`);
  } catch (err) {
    console.warn('Notice querying blogs:', err.message);
  }

  // Fetch Approved Prompts for deep indexation
  const promptEntries = [];
  try {
    const promptSnap = await getDocs(query(collection(db, 'prompts'), where('status', '==', 'approved'), limit(2000)));
    promptSnap.forEach(docSnap => {
      const p = docSnap.data();
      const slug = p.slug || docSnap.id;
      let lastmod = homeLastmod;
      if (p.updatedAt?.seconds) {
        lastmod = new Date(p.updatedAt.seconds * 1000).toISOString().split('T')[0];
      } else if (p.createdAt?.seconds) {
        lastmod = new Date(p.createdAt.seconds * 1000).toISOString().split('T')[0];
      }
      let imageMeta = null;
      if (p.image && typeof p.image === 'string' && p.image.trim()) {
        imageMeta = {
          loc: `${BASE_URL}/images/${encodeURIComponent(slug)}.jpg`,
          title: p.title || 'AI Prompt Reference Image',
          caption: `${p.title || 'AI Prompt'} – Free ${p.tool || 'AI'} ${p.category || 'Prompt'} on PromptsOne`
        };
      }
      promptEntries.push({
        path: `/prompt/${slug}`,
        priority: '0.7',
        changefreq: 'weekly',
        lastmod,
        imageMeta
      });
    });
    console.log(`Included ${promptEntries.length} approved prompt pages in sitemap`);
  } catch (err) {
    console.warn('Notice querying prompts for sitemap:', err.message);
  }

  // Combine entries (Clean, deduplicated, trailing-slash normalized, strictly excluding noindex/redirect routes)
  const excludedPaths = new Set([
    '/search', '/dashboard', '/admin', '/admin.html', '/404', '/blog-detail',
    '/couple-vibes', '/couples', '/couple', '/boys', '/boysprompts', '/girls', '/girlsprompts', '/treding'
  ]);
  const rawUrls = [...staticPages, ...categoryEntries, ...toolEntries, ...blogEntries, ...promptEntries];
  const seenPaths = new Set();
  const allUrls = [];
  for (const u of rawUrls) {
    const cleanPath = u.path === '/' ? '/' : u.path.replace(/\/+$/, '').trim();
    if (!cleanPath || excludedPaths.has(cleanPath)) continue;
    if (!seenPaths.has(cleanPath)) {
      seenPaths.add(cleanPath);
      allUrls.push({ ...u, path: cleanPath });
    }
  }

  const escapeXml = str =>
    String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

  // Generate valid XML with Image Sitemap tags pointing to branded promptsone.com/images/<slug>.jpg URLs
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${allUrls.map(u => {
    const imgXml = u.imageMeta
      ? `\n    <image:image>\n      <image:loc>${escapeXml(u.imageMeta.loc)}</image:loc>\n      <image:title>${escapeXml(u.imageMeta.title)}</image:title>\n      <image:caption>${escapeXml(u.imageMeta.caption)}</image:caption>\n    </image:image>`
      : '';
    return `  <url>
    <loc>${BASE_URL}${u.path}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>${imgXml}
  </url>`;
  }).join('\n')}
</urlset>
`;

  writeFileSync('public/sitemap.xml', xml, 'utf8');
  if (existsSync('dist')) {
    writeFileSync('dist/sitemap.xml', xml, 'utf8');
  }

  console.log(`Generated sitemap.xml successfully with ${allUrls.length} valid canonical URLs.`);
  console.log('URLs:');
  allUrls.forEach((u, idx) => console.log(`  ${idx + 1}. ${BASE_URL}${u.path} (lastmod: ${u.lastmod})`));
  process.exit(0);
}

generateSitemap().catch(err => {
  console.error('Failed to generate sitemap:', err);
  process.exit(1);
});
