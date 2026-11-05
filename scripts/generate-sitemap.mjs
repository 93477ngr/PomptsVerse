import { writeFileSync } from 'fs';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where, orderBy, limit } from 'firebase/firestore';

const BASE_URL = 'https://promptsone.com';

const staticRoutes = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/search', priority: '0.9', changefreq: 'daily' },
  { path: '/collections', priority: '0.8', changefreq: 'weekly' },
  { path: '/blog', priority: '0.8', changefreq: 'daily' },
  { path: '/contact', priority: '0.7', changefreq: 'monthly' },
  { path: '/about', priority: '0.7', changefreq: 'monthly' },
  { path: '/terms', priority: '0.5', changefreq: 'monthly' },
  { path: '/privacy', priority: '0.5', changefreq: 'monthly' },
  { path: '/cookies', priority: '0.5', changefreq: 'monthly' },
  { path: '/docs', priority: '0.6', changefreq: 'monthly' }
];

const firebaseConfig = {
  apiKey: 'AIzaSyBlG12KHQmiAw28sgULgkvyd1G829EU0rg',
  authDomain: 'promptsverse-ai.firebaseapp.com',
  projectId: 'promptsverse-ai',
  storageBucket: 'promptsverse-ai.firebasestorage.app',
  messagingSenderId: '643305778874',
  appId: '1:643305778874:web:44e92dc6109479f04c9c83'
};

export async function generateDynamicSitemap() {
  const dynamicEntries = [];
  const now = new Date().toISOString().split('T')[0];

  try {
    const app = initializeApp(firebaseConfig);
    const db = getFirestore(app);

    // 1. Fetch approved prompts
    const promptSnap = await getDocs(
      query(collection(db, 'prompts'), where('status', '==', 'approved'), limit(2000))
    );
    promptSnap.forEach(docSnap => {
      const data = docSnap.data();
      const lastmod = data.updatedAt?.seconds
        ? new Date(data.updatedAt.seconds * 1000).toISOString().split('T')[0]
        : (data.timestamp?.seconds ? new Date(data.timestamp.seconds * 1000).toISOString().split('T')[0] : now);
      
      dynamicEntries.push({
        path: `/prompt/${docSnap.id}`,
        priority: '0.7',
        changefreq: 'weekly',
        lastmod
      });
    });
    console.log(`Included ${promptSnap.size} approved prompts in sitemap`);

    // 2. Fetch published blogs
    const blogSnap = await getDocs(query(collection(db, 'blogs'), limit(500)));
    blogSnap.forEach(docSnap => {
      const b = docSnap.data();
      if (b.status === 'published') {
        const slug = b.slug || docSnap.id;
        const lastmod = b.publishDate?.seconds
          ? new Date(b.publishDate.seconds * 1000).toISOString().split('T')[0]
          : (b.timestamp?.seconds ? new Date(b.timestamp.seconds * 1000).toISOString().split('T')[0] : now);

        dynamicEntries.push({
          path: `/blog/${encodeURIComponent(slug)}`,
          priority: '0.8',
          changefreq: 'weekly',
          lastmod
        });
      }
    });
    console.log(`Included published blog articles in sitemap`);

  } catch (err) {
    console.warn('Notice: Firestore offline or limited during sitemap build, using static crawlable routes:', err.message);
  }

  const allEntries = [
    ...staticRoutes.map(r => ({ ...r, lastmod: now })),
    ...dynamicEntries
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allEntries.map(entry => `  <url>
    <loc>${BASE_URL}${entry.path}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

  writeFileSync('public/sitemap.xml', xml);
  console.log(`Successfully generated public/sitemap.xml with ${allEntries.length} total URLs.`);
  process.exit(0);
}

generateDynamicSitemap().catch(err => {
  console.error('Failed to generate dynamic sitemap:', err);
  process.exit(1);
});
