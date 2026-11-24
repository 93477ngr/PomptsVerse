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

  // Real canonical public static pages
  const staticPages = [
    { path: '/', priority: '1.0', changefreq: 'daily', lastmod: homeLastmod },
    { path: '/search', priority: '0.9', changefreq: 'daily', lastmod: homeLastmod },
    { path: '/trending', priority: '0.9', changefreq: 'daily', lastmod: homeLastmod },
    { path: '/blog', priority: '0.8', changefreq: 'daily', lastmod: '2026-11-05' },
    { path: '/collections', priority: '0.8', changefreq: 'weekly', lastmod: '2026-10-29' },
    { path: '/about', priority: '0.7', changefreq: 'monthly', lastmod: '2026-10-28' },
    { path: '/contact', priority: '0.7', changefreq: 'monthly', lastmod: '2026-10-28' },
    { path: '/docs', priority: '0.6', changefreq: 'monthly', lastmod: '2026-10-28' },
    { path: '/privacy', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-28' },
    { path: '/terms', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-28' },
    { path: '/cookies', priority: '0.5', changefreq: 'monthly', lastmod: '2026-10-28' }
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
      // Only include published blogs, excluding drafts, deleted, or unreleased
      if (b.status === 'published') {
        const slug = b.slug ? b.slug.trim() : docSnap.id;
        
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
    const promptSnap = await getDocs(query(collection(db, 'prompts'), where('status', '==', 'approved'), limit(500)));
    promptSnap.forEach(docSnap => {
      const p = docSnap.data();
      const slug = p.slug || docSnap.id;
      let lastmod = homeLastmod;
      if (p.updatedAt?.seconds) {
        lastmod = new Date(p.updatedAt.seconds * 1000).toISOString().split('T')[0];
      } else if (p.createdAt?.seconds) {
        lastmod = new Date(p.createdAt.seconds * 1000).toISOString().split('T')[0];
      }
      promptEntries.push({
        path: `/prompt/${slug}`,
        priority: '0.7',
        changefreq: 'weekly',
        lastmod
      });
    });
    console.log(`Included ${promptEntries.length} approved prompt pages in sitemap`);
  } catch (err) {
    console.warn('Notice querying prompts for sitemap:', err.message);
  }

  // Combine entries (Clean, deduplicated, canonical)
  const rawUrls = [...staticPages, ...categoryEntries, ...toolEntries, ...blogEntries, ...promptEntries];
  const seenPaths = new Set();
  const allUrls = [];
  for (const u of rawUrls) {
    if (!seenPaths.has(u.path)) {
      seenPaths.add(u.path);
      allUrls.push(u);
    }
  }

  // Generate valid XML
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls.map(u => `  <url>
    <loc>${BASE_URL}${u.path}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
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
