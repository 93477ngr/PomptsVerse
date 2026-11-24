import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where, limit } from 'firebase/firestore';

const BASE_URL = 'https://promptsone.com';

const firebaseConfig = {
  apiKey: 'AIzaSyBlG12KHQmiAw28sgULgkvyd1G829EU0rg',
  authDomain: 'promptsverse-ai.firebaseapp.com',
  projectId: 'promptsverse-ai',
  storageBucket: 'promptsverse-ai.firebasestorage.app',
  messagingSenderId: '643305778874',
  appId: '1:643305778874:web:44e92dc6109479f04c9c83'
};

function ensureDir(filePath) {
  const dir = dirname(filePath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export async function prerender() {
  const distIndex = join(process.cwd(), 'dist', 'index.html');
  if (!existsSync(distIndex)) {
    console.error('dist/index.html not found. Run vite build first.');
    process.exit(1);
  }

  const template = readFileSync(distIndex, 'utf8');
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  let prerenderCount = 0;

  function renderPage({ path, title, description, image = 'https://promptsone.com/logo.png', canonical, structuredData, activeViewId, h1Text, promptContent }) {
    let html = template;

    // 1. Replace Title
    html = html.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);

    // 2. Replace Description
    html = html.replace(/<meta name="description" content=".*?" \/>/i, `<meta name="description" content="${escapeHtml(description)}" />`);

    // 3. Replace Canonical
    const fullCanonical = canonical || `${BASE_URL}${path}`;
    html = html.replace(/<link id="canonical-url" rel="canonical" href=".*?" \/>/i, `<link id="canonical-url" rel="canonical" href="${fullCanonical}" />`);

    // 4. Replace Open Graph
    html = html.replace(/<meta property="og:title" content=".*?" \/>/i, `<meta property="og:title" content="${escapeHtml(title)}" />`);
    html = html.replace(/<meta property="og:description" content=".*?" \/>/i, `<meta property="og:description" content="${escapeHtml(description)}" />`);
    html = html.replace(/<meta property="og:url" content=".*?" \/>/i, `<meta property="og:url" content="${fullCanonical}" />`);
    if (image) {
      html = html.replace(/<meta property="og:image" content=".*?" \/>/i, `<meta property="og:image" content="${image}" />`);
      html = html.replace(/<meta property="og:image:secure_url" content=".*?" \/>/i, `<meta property="og:image:secure_url" content="${image}" />`);
    }

    // 5. Replace Twitter
    html = html.replace(/<meta name="twitter:title" content=".*?" \/>/i, `<meta name="twitter:title" content="${escapeHtml(title)}" />`);
    html = html.replace(/<meta name="twitter:description" content=".*?" \/>/i, `<meta name="twitter:description" content="${escapeHtml(description)}" />`);
    html = html.replace(/<meta name="twitter:url" content=".*?" \/>/i, `<meta name="twitter:url" content="${fullCanonical}" />`);
    if (image && image !== 'https://promptsone.com/logo.png') {
      html = html.replace(/<meta name="twitter:card" content=".*?" \/>/i, `<meta name="twitter:card" content="summary_large_image" />`);
      html = html.replace(/<meta name="twitter:image" content=".*?" \/>/i, `<meta name="twitter:image" content="${image}" />`);
    }

    // 6. Inject Schema.org JSON-LD if provided
    if (structuredData) {
      const ldString = `<script type="application/ld+json">\n${JSON.stringify(structuredData, null, 2)}\n</script>\n</head>`;
      html = html.replace('</head>', ldString);
    }

    // 7. Activate matching view panel in pre-rendered DOM (for crawlers without JS)
    if (activeViewId && activeViewId !== 'view-home') {
      html = html.replace('id="view-home" class="view-panel"', 'id="view-home" class="view-panel hidden"');
      html = html.replace(`id="${activeViewId}" class="view-panel hidden`, `id="${activeViewId}" class="view-panel`);

      // Demote homepage H1 when not on homepage
      html = html.replace(/<h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">.*?<\/h1>/i, '<h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Free AI Prompts &amp; Image Inspiration Gallery</h2>');

      // Promote target view heading to H1
      if (activeViewId === 'view-search') {
        html = html.replace(/<h2 class="text-2xl font-bold text-slate-900">Advanced Prompt Search Engine<\/h2>/i, '<h1 class="text-2xl font-bold text-slate-900">Advanced Prompt Search Engine</h1>');
      } else if (activeViewId === 'view-collections') {
        html = html.replace(/<h2 class="text-2xl font-bold text-slate-900">Curated Prompt Collections<\/h2>/i, '<h1 class="text-2xl font-bold text-slate-900">Curated Prompt Collections</h1>');
      } else if (activeViewId === 'view-blog') {
        html = html.replace(/<h2 class="text-3xl font-extrabold text-slate-900">PromptsOne AI Blog<\/h2>/i, '<h1 class="text-3xl font-extrabold text-slate-900">PromptsOne AI Blog</h1>');
      } else if (activeViewId === 'view-docs') {
        html = html.replace(/<h2 class="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Help Center (&|&amp;) FAQ<\/h2>/i, '<h1 class="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">Help Center &amp; FAQ</h1>');
      } else if (activeViewId === 'view-contact') {
        html = html.replace(/<h2 class="text-2xl sm:text-3xl font-extrabold text-white">Get in Touch<\/h2>/i, '<h1 class="text-2xl sm:text-3xl font-extrabold text-white">Get in Touch</h1>');
      }
    } else if (h1Text && activeViewId === 'view-home') {
      // Custom H1 for category / tool pages that use view-home
      html = html.replace(/<h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">.*?<\/h1>/i, `<h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">${escapeHtml(h1Text)}</h1>`);
    }

    // 8. If dynamic prompt details, populate pre-rendered contents
    if (activeViewId === 'view-details' && h1Text) {
      html = html.replace(/<h2 id="detail-title"[^>]*>.*?<\/h2>/i, `<h1 id="detail-title" class="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">${escapeHtml(h1Text)}</h1>`);
      if (promptContent) {
        html = html.replace(/<div id="detail-full-prompt"[^>]*>.*?<\/div>/is, `<div id="detail-full-prompt" class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap break-words line-clamp-2 transition-all duration-300">${escapeHtml(promptContent)}</div>`);
      }
      if (image) {
        html = html.replace(/<img id="detail-image" src="" alt=".*?"/i, `<img id="detail-image" src="${image}" alt="${escapeHtml(h1Text)} – Free AI Prompt Reference Image"`);
      }
    }

    const outPath = join(process.cwd(), 'dist', path.replace(/^\//, ''), 'index.html');
    ensureDir(outPath);
    writeFileSync(outPath, html, 'utf8');
    prerenderCount++;
  }

  console.log('Starting SEO pre-rendering pipeline...');

  // --- Static Pages ---
  const staticRoutes = [
    {
      path: '/search',
      title: 'Search Free AI Prompts | PromptsOne',
      description: 'Search thousands of free AI prompts for ChatGPT, Gemini, Midjourney, and Flux. Filter by category, tool, and style.',
      activeViewId: 'view-search'
    },
    {
      path: '/trending',
      title: 'Trending AI Prompts & Viral Ideas | PromptsOne',
      description: 'Discover trending and viral AI prompts for ChatGPT and Gemini. Copy verified prompts updated daily.',
      activeViewId: 'view-home'
    },
    {
      path: '/collections',
      title: 'Curated Prompt Collections | PromptsOne',
      description: 'Hand-crafted prompt bundles and collections for designers, marketers, and developers on PromptsOne.',
      activeViewId: 'view-collections'
    },
    {
      path: '/blog',
      title: 'Blog & Prompting Guides | PromptsOne',
      description: 'Master prompt engineering with comprehensive tutorials, tips, and guides for ChatGPT, Midjourney, and Gemini.',
      activeViewId: 'view-blog'
    },
    {
      path: '/docs',
      title: 'Help Center & FAQ | PromptsOne',
      description: 'Find answers, guides, and FAQs about using and sharing AI prompts on PromptsOne.',
      activeViewId: 'view-docs',
      structuredData: {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
          {
            "@type": "Question",
            "name": "How do I copy prompts on PromptsOne?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Simply click the 'Copy' or 'Copy Main + Negative Prompt' button on any prompt card or prompt details page to copy it to your clipboard."
            }
          },
          {
            "@type": "Question",
            "name": "Are the AI prompts free to use?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes, all community and curated prompts on PromptsOne are 100% free to explore, copy, and use for creative generation."
            }
          },
          {
            "@type": "Question",
            "name": "How do I recreate an AI photo with my own face?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Click 'Copy Main + Negative Prompt', upload your clear photo to Google Gemini or ChatGPT, paste the copied prompt, and generate your customized AI image."
            }
          }
        ]
      }
    },
    {
      path: '/about',
      title: 'About Us | PromptsOne',
      description: 'Learn about PromptsOne, the free AI prompt discovery, sharing, and creative engineering platform.',
      activeViewId: 'view-about',
      structuredData: {
        "@context": "https://schema.org",
        "@type": "AboutPage",
        "name": "About PromptsOne",
        "url": "https://promptsone.com/about",
        "description": "Learn about PromptsOne, the free AI prompt discovery, sharing, and creative engineering platform."
      }
    },
    {
      path: '/contact',
      title: 'Contact & Support Desk | PromptsOne',
      description: 'Get in touch with the PromptsOne support and prompt engineering team for help, questions, and partnerships.',
      activeViewId: 'view-contact',
      structuredData: {
        "@context": "https://schema.org",
        "@type": "ContactPage",
        "name": "Contact PromptsOne Support",
        "url": "https://promptsone.com/contact"
      }
    },
    {
      path: '/privacy',
      title: 'Privacy Policy | PromptsOne',
      description: 'Read the PromptsOne Privacy Policy to understand how we protect and manage your personal data.',
      activeViewId: 'view-privacy'
    },
    {
      path: '/terms',
      title: 'Terms of Service | PromptsOne',
      description: 'Review the Terms of Service for using the PromptsOne platform and community services.',
      activeViewId: 'view-terms'
    },
    {
      path: '/cookies',
      title: 'Cookie Policy | PromptsOne',
      description: 'Learn how PromptsOne uses cookies and session tracking to provide platform functionality.',
      activeViewId: 'view-cookies'
    }
  ];

  for (const page of staticRoutes) {
    renderPage(page);
  }
  console.log(`Pre-rendered ${staticRoutes.length} static routes`);

  // --- Categories ---
  try {
    const catSnap = await getDocs(collection(db, 'categories'));
    catSnap.forEach(d => {
      const c = d.data();
      if (c.isActive !== false && c.status !== 'inactive') {
        const slug = c.slug && c.slug !== d.id ? c.slug : c.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const title = `${c.name} AI Prompts & Image Ideas | PromptsOne`;
        const description = `Discover and copy free ${c.name} AI prompts for ChatGPT, Gemini, Midjourney and Flux on PromptsOne. High-quality image prompts and ideas.`;
        const path = `/${slug}`;
        renderPage({
          path,
          title,
          description,
          h1Text: `${c.name} AI Prompts & Image Ideas`,
          activeViewId: 'view-home',
          structuredData: {
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "CollectionPage",
                "@id": `${BASE_URL}${path}#collection`,
                "name": `${c.name} AI Prompts & Image Ideas`,
                "url": `${BASE_URL}${path}`,
                "description": description,
                "publisher": {
                  "@type": "Organization",
                  "name": "PromptsOne",
                  "url": "https://promptsone.com/",
                  "logo": "https://promptsone.com/logo.png"
                }
              },
              {
                "@type": "BreadcrumbList",
                "@id": `${BASE_URL}${path}#breadcrumb`,
                "itemListElement": [
                  { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://promptsone.com/" },
                  { "@type": "ListItem", "position": 2, "name": `${c.name} Prompts`, "item": `${BASE_URL}${path}` }
                ]
              }
            ]
          }
        });
      }
    });
  } catch (e) {
    console.warn('Notice querying categories for prerender:', e.message);
  }

  // --- AI Tools ---
  try {
    const toolSnap = await getDocs(collection(db, 'aiTools'));
    toolSnap.forEach(d => {
      const t = d.data();
      if (t.isActive !== false && t.status !== 'inactive') {
        const slug = t.slug ? t.slug.toLowerCase().trim() : t.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (slug) {
          const title = `${t.name} AI Prompts & Image Ideas | PromptsOne`;
          const description = `Explore and copy free ${t.name} AI prompts and image ideas on PromptsOne. High-quality engineered prompts for creative AI generation.`;
          const path = `/${slug}`;
          renderPage({
            path,
            title,
            description,
            h1Text: `${t.name} AI Prompts & Image Ideas`,
            activeViewId: 'view-home',
            structuredData: {
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "CollectionPage",
                  "@id": `${BASE_URL}${path}#collection`,
                  "name": `${t.name} AI Prompts & Image Ideas`,
                  "url": `${BASE_URL}${path}`,
                  "description": description
                },
                {
                  "@type": "BreadcrumbList",
                  "@id": `${BASE_URL}${path}#breadcrumb`,
                  "itemListElement": [
                    { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://promptsone.com/" },
                    { "@type": "ListItem", "position": 2, "name": `${t.name} Prompts`, "item": `${BASE_URL}${path}` }
                  ]
                }
              ]
            }
          });
        }
      }
    });
  } catch (e) {
    console.warn('Notice querying aiTools for prerender:', e.message);
  }

  // --- Approved Prompts ---
  try {
    const promptSnap = await getDocs(query(collection(db, 'prompts'), where('status', '==', 'approved'), limit(500)));
    promptSnap.forEach(docSnap => {
      const p = docSnap.data();
      const slug = p.slug || docSnap.id;
      const toolName = p.tool || 'AI';
      const cleanSnippet = (p.prompt || '').replace(/\s+/g, ' ').replace(/"/g, "'").trim();
      let metaDescription = `Free ${toolName} prompt for ${p.title}. ${cleanSnippet}`;
      if (metaDescription.length > 155) {
        metaDescription = metaDescription.slice(0, 152) + '...';
      }

      const promptUrl = `${BASE_URL}/prompt/${slug}`;
      const catSlug = (p.category || 'search').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const catCanonicalUrl = catSlug ? `${BASE_URL}/${catSlug}` : `${BASE_URL}/search`;

      const promptStructuredData = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CreativeWork",
            "@id": `${promptUrl}#creativework`,
            "name": p.title,
            "headline": `${p.title} – Free AI Prompt`,
            "description": metaDescription,
            "image": p.image,
            "datePublished": p.createdAt?.seconds ? new Date(p.createdAt.seconds * 1000).toISOString() : new Date().toISOString(),
            "dateModified": p.updatedAt?.seconds ? new Date(p.updatedAt.seconds * 1000).toISOString() : (p.createdAt?.seconds ? new Date(p.createdAt.seconds * 1000).toISOString() : new Date().toISOString()),
            "author": {
              "@type": "Person",
              "name": p.creator || "PromptsOne Creator"
            },
            "publisher": {
              "@type": "Organization",
              "name": "PromptsOne",
              "url": "https://promptsone.com/",
              "logo": {
                "@type": "ImageObject",
                "url": "https://promptsone.com/logo.png"
              }
            },
            "keywords": [p.tool, p.category, ...(p.tags || [])].filter(Boolean).join(', '),
            "url": promptUrl
          },
          {
            "@type": "BreadcrumbList",
            "@id": `${promptUrl}#breadcrumb`,
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://promptsone.com/" },
              { "@type": "ListItem", "position": 2, "name": p.category || "Prompts", "item": catCanonicalUrl },
              { "@type": "ListItem", "position": 3, "name": p.title, "item": promptUrl }
            ]
          }
        ]
      };

      // Render primary slug URL: /prompt/:slug
      renderPage({
        path: `/prompt/${slug}`,
        title: `${p.title} – Free AI Prompt | PromptsOne`,
        description: metaDescription,
        image: p.image,
        canonical: promptUrl,
        structuredData: promptStructuredData,
        activeViewId: 'view-details',
        h1Text: p.title,
        promptContent: p.prompt
      });

      // Also render fallback ID URL: /prompt/:id if slug is different
      if (p.slug && p.slug !== docSnap.id) {
        renderPage({
          path: `/prompt/${docSnap.id}`,
          title: `${p.title} – Free AI Prompt | PromptsOne`,
          description: metaDescription,
          image: p.image,
          canonical: promptUrl, // Canonical points to slug URL
          structuredData: promptStructuredData,
          activeViewId: 'view-details',
          h1Text: p.title,
          promptContent: p.prompt
        });
      }
    });
    console.log(`Pre-rendered ${promptSnap.size} approved prompt pages`);
  } catch (e) {
    console.warn('Notice querying prompts for prerender:', e.message);
  }

  console.log(`\nPre-rendering complete! Total pre-rendered HTML files generated: ${prerenderCount}`);
  process.exit(0);
}

prerender().catch(err => {
  console.error('Pre-rendering pipeline error:', err);
  process.exit(1);
});
