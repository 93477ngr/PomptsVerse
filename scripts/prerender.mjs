import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { dirname, join } from 'path';
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where, limit } from 'firebase/firestore';
import { buildCloudinaryUrl, resolveCloudinaryPreset } from '../shared/cloudinaryUrl.mjs';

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

const FALLBACK_PROMPT_IMAGE = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80';

function optimizeImageUrl(url, presetOrWidth = 'card') {
  if (!url || typeof url !== 'string') return FALLBACK_PROMPT_IMAGE;
  let cleanUrl = url.trim();
  if (!cleanUrl || cleanUrl === '/' || cleanUrl === 'https://promptsone.com' || cleanUrl === 'https://promptsone.com/' || cleanUrl === 'http://promptsone.com' || cleanUrl === 'http://promptsone.com/') {
    return FALLBACK_PROMPT_IMAGE;
  }
  // Enforce https:// for any http:// URLs
  if (cleanUrl.startsWith('http://')) {
    cleanUrl = cleanUrl.replace('http://', 'https://');
  }
  if (cleanUrl === '/logo.png') return '/logo.webp';
  if (cleanUrl === '/apple-touch-icon.png') return '/apple-touch-icon.webp';
  return buildCloudinaryUrl(cleanUrl, presetOrWidth);
}

function optimizeOgImageUrl(url) {
  if (!url || typeof url !== 'string') return 'https://promptsone.com/logo.png';
  let cleanUrl = url.trim();
  if (!cleanUrl || cleanUrl === '/' || cleanUrl === 'https://promptsone.com' || cleanUrl === 'https://promptsone.com/' || cleanUrl === 'http://promptsone.com' || cleanUrl === 'http://promptsone.com/') {
    return 'https://promptsone.com/logo.png';
  }
  if (cleanUrl.startsWith('http://')) {
    cleanUrl = cleanUrl.replace('http://', 'https://');
  }
  if (cleanUrl.startsWith('/')) {
    cleanUrl = `https://promptsone.com${cleanUrl}`;
  }
  return buildCloudinaryUrl(cleanUrl, 'hero');
}

function getBrandedPromptImageUrl(p, format = 'jpg', presetOrWidth) {
  if (!p || !p.image) return FALLBACK_PROMPT_IMAGE;
  const slug = encodeURIComponent(p.slug || p.id);
  const preset = presetOrWidth ? resolveCloudinaryPreset(presetOrWidth) : (format === 'jpg' ? 'hero' : 'card');
  return `${BASE_URL}/images/${slug}.${format}?preset=${preset}`;
}

function createPrerenderPromptCard(p) {
  const slug = p.slug || p.id;
  const fallbackCloudinary = optimizeImageUrl(p.image, 'card');
  const imgUrl = p.image ? `${BASE_URL}/images/${encodeURIComponent(slug)}.webp?preset=card` : FALLBACK_PROMPT_IMAGE;
  const rawPrompt = (p.prompt || '').replace(/\s+/g, ' ').trim();
  const excerpt = rawPrompt.length > 105 ? rawPrompt.slice(0, 102) + '...' : rawPrompt;
  return `
    <div class="bg-white rounded-2xl border border-[#dde8df] shadow-card hover:shadow-card-hover hover:-translate-y-1 transition duration-300 overflow-hidden group flex flex-col justify-between">
      <div>
        <div class="relative w-full overflow-hidden bg-[#f4f7f5] border-b border-[#dde8df] group">
          <img src="${imgUrl}" alt="${escapeHtml(p.title)} – Free ${escapeHtml(p.tool || 'AI')} Prompt Reference Image"
               width="600" height="750" decoding="async" class="w-full h-auto block group-hover:scale-[1.03] transition-transform duration-500" loading="lazy"
               onerror="if(this.dataset.fbDone!=='1'&&'${escapeHtml(fallbackCloudinary)}'!=='${FALLBACK_PROMPT_IMAGE}'){this.dataset.fbDone='1';this.src='${escapeHtml(fallbackCloudinary)}';}else{this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';}" />
          <div class="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-black/70 text-white font-bold text-[10px] backdrop-blur-md border border-white/10 shadow-sm flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-[#f5c518]"></span> ${escapeHtml(p.tool || 'AI')}
            </span>
            <span class="px-2 py-0.5 rounded-md bg-[#fff9e6] text-[#1a5c2a] border border-[#f5c518]/30 font-bold text-[10px] backdrop-blur-md shadow-sm">
              ${escapeHtml(p.category || 'Prompts')}
            </span>
          </div>
        </div>
      </div>
      <div class="p-4 flex flex-col justify-between flex-1 gap-3">
        <div>
          <div class="font-bold text-slate-900 text-sm line-clamp-1 group-hover:text-[#2d8a45] transition">
            <a href="/prompt/${slug}" class="hover:underline">${escapeHtml(p.title)}</a>
          </div>
          <p class="text-[11px] text-slate-500 line-clamp-2 mt-1 font-mono bg-slate-50 p-2 rounded-lg border border-slate-100">${escapeHtml(excerpt)}</p>
        </div>
        <div class="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
          <span>By PromptsOne</span>
          <span class="px-3 py-1 rounded-lg bg-[#e8f5ec] text-[#2d8a45] font-bold">Open Blueprint</span>
        </div>
      </div>
    </div>
  `;
}

function createPrerenderBlogCard(b) {
  const cleanSlug = b.slug || b.id;
  const hasImg = !!b.featuredImage;
  const optImg = hasImg ? optimizeImageUrl(b.featuredImage, 'card') : '';
  const imgTag = hasImg
    ? `<img src="${optImg}" alt="${escapeHtml(b.title)}" class="w-full h-44 object-cover" width="400" height="176" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />`
    : `<div class="w-full h-44 bg-blue-50 flex items-center justify-center text-blue-400"><svg xmlns="http://www.w3.org/2000/svg" class="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg></div>`;
  return `
    <a href="/blog/${cleanSlug}" class="bg-white rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:border-emerald-300 transition duration-300 overflow-hidden cursor-pointer flex flex-col justify-between block group text-inherit no-underline">
      <div>
        <div class="relative w-full overflow-hidden bg-slate-50">
          ${imgTag}
        </div>
        <div class="p-4 sm:p-5 space-y-2">
          <span class="inline-block px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[10px] font-extrabold uppercase tracking-wider">${escapeHtml(b.category || 'Tutorial')}</span>
          <h2 class="font-bold text-sm sm:text-base text-slate-900 leading-snug line-clamp-2 group-hover:text-emerald-700 transition">${escapeHtml(b.title)}</h2>
          <p class="text-xs text-slate-500 leading-relaxed line-clamp-3">${escapeHtml(b.summary || '')}</p>
        </div>
      </div>
      <div class="p-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-semibold">
        <span class="flex items-center gap-1.5">By ${escapeHtml(b.author || 'PromptsOne Team')}</span>
        <span>${escapeHtml(b.readingTime || '5 min read')}</span>
      </div>
    </a>
  `;
}

function createPrerenderFeaturedBlog(b) {
  const cleanSlug = b.slug || b.id;
  const optImg = b.featuredImage ? optimizeImageUrl(b.featuredImage, 'thumb') : '';
  const imgHtml = optImg
    ? `<img src="${optImg}" alt="${escapeHtml(b.title)}" width="40" height="40" loading="lazy" decoding="async" class="w-10 h-10 rounded-lg object-cover shrink-0" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />`
    : `<div class="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0 text-blue-400"><svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg></div>`;
  return `
    <a href="/blog/${cleanSlug}" class="flex items-center gap-3 p-2 rounded-xl border border-slate-100 hover:border-emerald-200 hover:bg-emerald-50/30 cursor-pointer transition text-inherit no-underline group">
      <div class="relative overflow-hidden shrink-0">
        ${imgHtml}
      </div>
      <div class="min-w-0 flex-1">
        <div class="font-bold text-xs text-slate-900 truncate group-hover:text-emerald-700 transition" title="${escapeHtml(b.title)}">${escapeHtml(b.title)}</div>
        <span class="text-[9px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">${escapeHtml(b.category || 'Tutorial')}</span>
        <span class="text-[9px] text-slate-400 font-medium ml-1">&middot; ${escapeHtml(b.readingTime || '5 min read')}</span>
      </div>
    </a>
  `;
}

export async function prerender() {
  const distIndex = join(process.cwd(), 'dist', 'index.html');
  if (!existsSync(distIndex)) {
    console.error('dist/index.html not found. Run vite build first.');
    process.exit(1);
  }

  const baseHtml = readFileSync(distIndex, 'utf8');
  const app = initializeApp(firebaseConfig);
  const db = getFirestore(app);

  let prerenderCount = 0;

  function renderPage({
    path,
    title,
    description,
    image,
    canonical,
    structuredData,
    activeViewId,
    h1Text,
    promptContent,
    cardsHtml,
    staticContent,
    blogContent,
    blogRelatedHtml,
    blogListHtml,
    homeFeaturedBlogsHtml,
    categoriesDirectoryHtml,
    collectionsGridHtml,
    archiveIntroHtml,
    categoryPillsHtml,
    homeDirectoryHtml,
    subtitleText,
    robotsContent,
    relatedCardsHtml,
    recCardsHtml,
    promptItem,
    is404
  }) {
    let html = baseHtml;
    const normalizedPath = path === '/' ? '/' : path.replace(/\/+$/, '');
    const fullCanonical = canonical || (normalizedPath === '/' ? `${BASE_URL}/` : `${BASE_URL}${normalizedPath}`);

    // 1. Replace Title
    html = html.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);

    // 2. Replace Description
    html = html.replace(/<meta name="description" content=".*?" \/>/i, `<meta name="description" content="${escapeHtml(description)}" />`);

    // 3. Replace Canonical
    html = html.replace(/<link id="canonical-url" rel="canonical" href=".*?" \/>/i, `<link id="canonical-url" rel="canonical" href="${fullCanonical}" />`);

    // 4. Replace Open Graph
    html = html.replace(/<meta property="og:title" content=".*?" \/>/i, `<meta property="og:title" content="${escapeHtml(title)}" />`);
    html = html.replace(/<meta property="og:description" content=".*?" \/>/i, `<meta property="og:description" content="${escapeHtml(description)}" />`);
    html = html.replace(/<meta property="og:url" content=".*?" \/>/i, `<meta property="og:url" content="${fullCanonical}" />`);
    if (image && image !== 'https://promptsone.com/logo.png') {
      const ogImg = promptItem ? getBrandedPromptImageUrl(promptItem, 'jpg', 'hero') : optimizeOgImageUrl(image);
      const ogImgType = ogImg.endsWith('.png') ? 'image/png' : 'image/jpeg';
      html = html.replace(/<meta property="og:image" content=".*?" \/>/i, `<meta property="og:image" content="${escapeHtml(ogImg)}" />`);
      html = html.replace(/<meta property="og:image:secure_url" content=".*?" \/>/i, `<meta property="og:image:secure_url" content="${escapeHtml(ogImg)}" />`);
      html = html.replace(/<meta property="og:image:type" content=".*?" \/>/i, `<meta property="og:image:type" content="${ogImgType}" />`);
    }

    // 5. Replace Twitter
    html = html.replace(/<meta name="twitter:title" content=".*?" \/>/i, `<meta name="twitter:title" content="${escapeHtml(title)}" />`);
    html = html.replace(/<meta name="twitter:description" content=".*?" \/>/i, `<meta name="twitter:description" content="${escapeHtml(description)}" />`);
    html = html.replace(/<meta name="twitter:url" content=".*?" \/>/i, `<meta name="twitter:url" content="${fullCanonical}" />`);
    if (image && image !== 'https://promptsone.com/logo.png') {
      const twImg = promptItem ? getBrandedPromptImageUrl(promptItem, 'jpg', 'hero') : optimizeOgImageUrl(image);
      html = html.replace(/<meta name="twitter:card" content=".*?" \/>/i, `<meta name="twitter:card" content="summary_large_image" />`);
      html = html.replace(/<meta name="twitter:image" content=".*?" \/>/i, `<meta name="twitter:image" content="${escapeHtml(twImg)}" />`);
    }

    // 6. Inject Schema.org JSON-LD if provided
    if (structuredData) {
      const ldString = `<script type="application/ld+json">\n${JSON.stringify(structuredData, null, 2)}\n</script>\n</head>`;
      html = html.replace('</head>', ldString);
    }

    // 7. Activate matching view panel in pre-rendered DOM (for crawlers without JS)
    if (activeViewId && activeViewId !== 'view-home') {
      html = html.replace('id="view-home" class="view-panel"', 'id="view-home" class="view-panel hidden" hidden aria-hidden="true"');
      const viewPanelRegex = new RegExp(`id="${activeViewId}"\\s+class="view-panel\\s+hidden([^"]*)"(?:\\s+hidden)?(?:\\s+aria-hidden="true")?`, 'i');
      html = html.replace(viewPanelRegex, `id="${activeViewId}" class="view-panel$1"`);
      html = html.replace(new RegExp(`id="${activeViewId}" class="view-panel hidden[^"]*"`, 'i'), `id="${activeViewId}" class="view-panel"`);

      // Demote hidden homepage H1 when not on homepage without bloating heading count
      html = html.replace(/<h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">.*?<\/h1>/i, '<div class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Free AI Prompts &amp; Image Inspiration Gallery</div>');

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
      } else if (activeViewId === 'view-dashboard') {
        html = html.replace(/<h2 class="text-2xl font-bold text-slate-900">Creator Workspace<\/h2>/i, '<h1 class="text-2xl font-bold text-slate-900">Creator Workspace</h1>');
      }
    } else if (h1Text && activeViewId === 'view-home') {
      // Custom H1 & subtitle for category / tool / trending / featured / latest pages that use view-home
      html = html.replace(/<h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">.*?<\/h1>/i, `<h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">${escapeHtml(h1Text)}</h1>`);
      if (subtitleText) {
        html = html.replace(/<p class="text-xs text-slate-500 mt-0\.5 font-medium">.*?<\/p>/i, `<p class="text-xs text-slate-500 mt-0.5 font-medium">${escapeHtml(subtitleText)}</p>`);
      }
    }

    // 7b. Inject crawlable Category Pills bar on all view-home pages
    if (categoryPillsHtml) {
      html = html.replace(/<div id="categories-container"[^>]*>.*?<\/div>/is, `<div id="categories-container" class="flex items-center gap-2.5 overflow-x-auto pb-1 hide-scrollbar scroll-smooth">${categoryPillsHtml}</div>`);
    }

    // 8. Inject Cards if provided (e.g. for Category pages, /trending, /featured, /latest)
    if (cardsHtml) {
      html = html.replace(/<div id="prompts-grid"[^>]*>.*?<\/div>/is, `<div id="prompts-grid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-5 items-start">${cardsHtml}</div>`);
    }

    // 9. Inject Static Content if provided (e.g. /about, /cookies, /privacy, /terms, /disclaimer)
    if (staticContent && activeViewId) {
      const contentId = activeViewId.replace('view-', '') + '-content-area';
      html = html.replace(new RegExp(`<div id="${contentId}"[^>]*>.*?<\\/div>`, 'is'), `<div id="${contentId}" class="bg-white rounded-3xl p-6 sm:p-10 border border-slate-200/90 shadow-card space-y-4 text-xs sm:text-sm text-slate-600 leading-relaxed">${staticContent}</div>`);
    }

    // 9b. Inject Categories Directory if provided (for /categories)
    if (categoriesDirectoryHtml) {
      html = html.replace(/<div id="categories-directory-content"[^>]*>.*?<\/div>/is, `<div id="categories-directory-content" class="space-y-8">${categoriesDirectoryHtml}</div>`);
    }

    // 9c. Inject Collections Grid if provided (for /collections)
    if (collectionsGridHtml) {
      html = html.replace(/<div id="all-collections-grid"[^>]*>.*?<\/div>/is, `<div id="all-collections-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6">${collectionsGridHtml}</div>`);
    }

    // 9d. Inject Archive Intro Banner if provided (differentiates /trending, /featured, /latest, tools, categories)
    if (archiveIntroHtml) {
      html = html.replace(/<div id="festive-special-banner-section"[^>]*><\/div>/i, `<div id="festive-special-banner-section" class="mb-2">${archiveIntroHtml}</div>`);
    }

    // 10. Inject Blog Article Content & Related Posts if provided
    if (blogContent) {
      html = html.replace(/<(article|div) id="blog-detail-content"[^>]*>.*?<\/\1>/is, `<article id="blog-detail-content" class="lg:col-span-8 space-y-6 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-card">${blogContent}</article>`);
    }
    if (blogRelatedHtml) {
      html = html.replace(/<div id="blog-related-posts-container"[^>]*>.*?<\/div>/is, `<div id="blog-related-posts-container" class="space-y-3">${blogRelatedHtml}</div>`);
    }

    // 10b. Inject Blog Grid if provided (for /blog)
    if (blogListHtml) {
      html = html.replace(/<div id="blog-posts-grid"[^>]*>.*?<\/div>/is, `<div id="blog-posts-grid" class="grid grid-cols-1 md:grid-cols-3 gap-6">${blogListHtml}</div>`);
    }

    // 10c. Inject Featured Blogs & Homepage Directory if provided (for homepage)
    if (homeFeaturedBlogsHtml) {
      html = html.replace(/<div id="homepage-featured-blogs"[^>]*>.*?<\/div>/is, `<div id="homepage-featured-blogs" class="space-y-3">${homeFeaturedBlogsHtml}</div>`);
    }
    if (homeDirectoryHtml) {
      html = html.replace(/<div id="home-seo-directory"[^>]*>.*?<\/div>/is, `<div id="home-seo-directory" class="pt-6 border-t border-slate-100 space-y-4">${homeDirectoryHtml}</div>`);
    }

    // 11. If dynamic prompt details, populate pre-rendered contents
    if (activeViewId === 'view-details' && h1Text) {
      html = html.replace(/<h2 id="detail-title"[^>]*>.*?<\/h2>/i, `<h1 id="detail-title" class="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">${escapeHtml(h1Text)}</h1>`);
      if (promptContent) {
        html = html.replace(/<div id="detail-full-prompt"[^>]*>.*?<\/div>/is, `<div id="detail-full-prompt" class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap break-words line-clamp-2 transition-all duration-300">${escapeHtml(promptContent)}</div>`);
        html = html.replace(/<span id="detail-char-count"[^>]*>.*?<\/span>/i, `<span id="detail-char-count" class="text-xs font-mono text-slate-400">${promptContent.length} chars</span>`);
      }
      if (image) {
        const optImage = promptItem ? getBrandedPromptImageUrl(promptItem, 'jpg', 'hero') : optimizeImageUrl(image, 'hero');
        const pKey = promptItem ? `${promptItem.id || promptItem.slug}_var_0` : 'detail';
        html = html.replace(/(id="detail-image-frame"[^>]*class="[^"]*)\bmin-h-\[260px\]\s*/i, '$1');
        html = html.replace(/<div id="detail-image-skeleton"[^>]*>.*?<\/div>/is, `<div id="detail-image-skeleton" aria-hidden="true" class="hidden img-skeleton absolute inset-0 flex items-center justify-center z-10 pointer-events-none"></div>`);
        html = html.replace(/<img id="detail-image" src="[^"]*" alt=".*?"/i, `<img id="detail-image" data-prompt-key="${escapeHtml(pKey)}" src="${optImage}" alt="${escapeHtml(h1Text)} – Free AI Prompt Reference Image"`);
        html = html.replace(/(id="detail-image"[^>]*class="[^"]*)\bopacity-0\b/i, '$1opacity-100');
      }
      if (promptItem) {
        const catName = promptItem.category || 'Prompts';
        const toolName = promptItem.tool || 'AI';
        const pSlug = (promptItem.category || 'search').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const catUrl = pSlug ? `/${pSlug}` : '/search';
        const formattedDate = promptItem.createdAt?.seconds 
          ? new Date(promptItem.createdAt.seconds * 1000).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
          : 'Recently';

        html = html.replace(/<span id="detail-tool-text">.*?<\/span>/i, `<span id="detail-tool-text">${escapeHtml(toolName)}</span>`);
        html = html.replace(/<span id="detail-category-badge"[^>]*>.*?<\/span>/i, `<span id="detail-category-badge" class="px-3 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700">${escapeHtml(catName)}</span>`);
        html = html.replace(/<span id="detail-breadcrumb-title"[^>]*>.*?<\/span>/i, `<span id="detail-breadcrumb-title" aria-current="page" class="font-semibold text-[#1a2e1e] truncate max-w-[200px]">${escapeHtml(promptItem.title)}</span>`);
        html = html.replace(/<a id="detail-breadcrumb-category"[^>]*>.*?<\/a>/i, `<a id="detail-breadcrumb-category" href="${catUrl}" class="hover:text-[#2d8a45] hover:underline transition font-semibold text-[#1a2e1e]">${escapeHtml(catName)}</a>`);
        html = html.replace(/<span id="detail-creator-name"[^>]*>.*?<\/span>/i, `<span id="detail-creator-name" class="font-bold text-sm text-slate-900">${escapeHtml(promptItem.creator || 'PromptsOne')}</span>`);
        html = html.replace(/<span id="detail-date">.*?<\/span>/i, `<span id="detail-date">${escapeHtml(formattedDate)}</span>`);
        if (promptItem.negative) {
          html = html.replace(/<div id="detail-negative-text"[^>]*>.*?<\/div>/is, `<div id="detail-negative-text" class="p-3 sm:p-4 rounded-xl bg-slate-100/90 text-slate-700 font-mono text-xs leading-relaxed border border-slate-200 select-all">${escapeHtml(promptItem.negative)}</div>`);
        }

        // Pre-render rich prompt-specific guide content to eliminate thin content
        const toolSlug = (toolName || 'chatgpt').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const pText = (promptItem.prompt || '').trim();
        const wordCount = pText ? pText.split(/\s+/).length : 0;
        const charCount = pText.length;
        const lowerP = pText.toLowerCase();
        const cues = [];
        if (lowerP.includes('9:16') || lowerP.includes('vertical')) cues.push('Vertical 9:16 framing suited for mobile wallpapers, Instagram Reels, and YouTube Shorts');
        else if (lowerP.includes('4:5')) cues.push('4:5 portrait framing ideal for Instagram feed posts');
        else if (lowerP.includes('16:9')) cues.push('16:9 widescreen composition suited for desktop backdrops and banners');
        if (lowerP.includes('anime') || lowerP.includes('2d') || lowerP.includes('ghibli') || lowerP.includes('shinkai')) {
          cues.push('2D stylized illustration keywords with cel-shading and hand-painted aesthetics');
        } else if (lowerP.includes('watercolor') || lowerP.includes('sketch') || lowerP.includes('charcoal') || lowerP.includes('graphite')) {
          cues.push('Traditional fine-art medium textures specifying paper tooth and brushwork');
        } else if (lowerP.includes('cinematic') || lowerP.includes('85mm') || lowerP.includes('35mm') || lowerP.includes('dslr') || lowerP.includes('photorealistic')) {
          cues.push('Photographic lens and depth-of-field cues for realistic skin texture and bokeh');
        }
        if (lowerP.includes('golden') || lowerP.includes('sunset') || lowerP.includes('rim light') || lowerP.includes('neon') || lowerP.includes('moonlight')) {
          cues.push('Atmospheric directional lighting cues to create contrast, depth, and mood');
        }
        const tagsList = [...(promptItem.tags || []), ...(promptItem.seasonalTags || [])].filter(Boolean).slice(0, 6);
        const isMjTool = (toolName || '').toLowerCase().includes('midjourney');

        if (isMjTool) {
          html = html.replace(/<p id="detail-prompt-subtitle"[^>]*>.*?<\/p>/i, `<p id="detail-prompt-subtitle" class="text-xs text-slate-500">Ready-to-use prompt for ${escapeHtml(toolName)} (no forced face-lock added)</p>`);
          html = html.replace(/<div id="detail-recreate-box"[^>]*>.*?<\/div>/is, `<div id="detail-recreate-box" class="rounded-2xl p-4 bg-emerald-50/80 border border-emerald-200 shadow-sm space-y-2.5"><div class="flex items-center gap-2 text-emerald-900 font-extrabold text-xs"><i data-lucide="sparkles" class="w-4 h-4 text-emerald-600"></i><span>How to Generate with ${escapeHtml(toolName)}:</span></div><ul class="text-xs text-emerald-950 font-medium space-y-2 leading-relaxed"><li class="flex items-start gap-2"><span class="font-extrabold text-emerald-700 shrink-0">&bull; Step 1:</span><span>Click <strong class="text-emerald-900 font-bold">"Copy Full Prompt + Negative"</strong> above to copy the clean prompt.</span></li><li class="flex items-start gap-2"><span class="font-extrabold text-emerald-700 shrink-0">&bull; Step 2:</span><span>Open <strong class="text-emerald-900 font-bold">Midjourney</strong> or <strong class="text-emerald-900 font-bold">ChatGPT (GPT-4o)</strong> directly.</span></li><li class="flex items-start gap-2"><span class="font-extrabold text-emerald-700 shrink-0">&bull; Step 3:</span><span>Paste the prompt (with <code class="px-1 py-0.5 rounded bg-emerald-100 text-[11px]">--ar</code> ratio if needed) and generate!</span></li></ul><p class="text-[11px] text-emerald-800/90 pt-2 border-t border-emerald-200/60 flex items-center gap-1.5"><i data-lucide="sliders" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i><span>Works standalone without uploading a reference selfie.</span></p></div>`);
        }

        const howToSsrBlock = isMjTool ? `
            <div class="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
              <h4 class="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                <i data-lucide="sparkles" class="w-4 h-4 text-emerald-600"></i> How to Use This ${escapeHtml(toolName)} Prompt:
              </h4>
              <ol class="list-decimal list-inside space-y-1.5 text-xs text-slate-700 font-medium">
                <li>Click <strong>Copy Full Prompt + Negative</strong> or <strong>Copy Main Prompt Only</strong> above to copy the exact clean prompt text.</li>
                <li>Paste directly into <strong>Midjourney</strong> or <strong>ChatGPT (GPT-4o)</strong> &mdash; no forced facial reference clause is appended for ${escapeHtml(toolName)}.</li>
                <li>Adjust colors, props, lighting keywords, or aspect ratio flags (<code class="px-1 py-0.5 rounded bg-emerald-100">--ar 4:5</code>, <code class="px-1 py-0.5 rounded bg-emerald-100">--ar 2:3</code>, <code class="px-1 py-0.5 rounded bg-emerald-100">--ar 1:1</code>) to match your desired output size.</li>
                <li>Generate and upscale your favorite variation before downloading.</li>
              </ol>
            </div>` : `
            <div class="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
              <h4 class="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                <i data-lucide="sparkles" class="w-4 h-4 text-emerald-600"></i> How to Recreate With Your Own Face / Photo:
              </h4>
              <ol class="list-decimal list-inside space-y-1.5 text-xs text-slate-700 font-medium">
                <li>Click <strong>Copy Full Prompt + Negative</strong> or <strong>Try in ChatGPT / Gemini</strong> above to copy the prompt with facial identity preservation rules.</li>
                <li>Upload a clear, well-lit, front-facing photo of yourself inside <strong>ChatGPT (GPT-4o)</strong> or <strong>Google Gemini</strong>.</li>
                <li>Paste the prompt — the appended identity clause preserves your natural bone structure, eyes, and features while applying the <strong>${escapeHtml(promptItem.title)}</strong> style.</li>
                <li>Review the result and tweak outfit colors or aspect ratio if desired before downloading.</li>
              </ol>
            </div>`;

        const guideHtml = `
          <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
            <p>
              <strong>${escapeHtml(promptItem.title)}</strong> is a ${wordCount}-word (${charCount}-character) engineered <strong>${escapeHtml(catName)}</strong> prompt crafted for <strong>${escapeHtml(toolName)}</strong>. It combines subject styling, composition cues, and environment details so creators can reproduce consistent visual aesthetics without trial-and-error.
            </p>
            ${cues.length > 0 ? `
            <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <h4 class="font-bold text-slate-900 text-xs sm:text-sm">Prompt Architecture &amp; Style Highlights:</h4>
              <ul class="list-disc list-inside space-y-1 text-xs text-slate-600">
                ${cues.map(c => `<li>${escapeHtml(c)}</li>`).join('')}
                ${promptItem.negative ? `<li>Includes negative prompt exclusions to prevent distorted anatomy, extra fingers, and artifacts.</li>` : ''}
              </ul>
            </div>` : ''}
            ${howToSsrBlock}
            ${tagsList.length > 0 ? `<p class="text-xs text-slate-500"><strong>Key Themes:</strong> ${tagsList.map(t => escapeHtml(t)).join(', ')}</p>` : ''}
            <p class="text-xs text-slate-500">
              Explore more in <a href="${catUrl}" class="text-emerald-700 font-bold hover:underline">${escapeHtml(catName)}</a>, browse <a href="/${toolSlug}" class="text-emerald-700 font-bold hover:underline">${escapeHtml(toolName)} Prompts</a>, read our <a href="/blog/keep-exact-same-face-chatgpt-gemini-ai-images" class="text-emerald-700 font-bold hover:underline">Face Consistency Guide</a>, or view all <a href="/categories" class="text-emerald-700 font-bold hover:underline">Categories</a>.
            </p>
          </div>
        `;
        html = html.replace(/<div id="detail-guide-content"[^>]*>.*?<\/div>/is, `<div id="detail-guide-content" class="text-xs sm:text-sm text-slate-600 leading-relaxed space-y-3">${guideHtml}</div>`);

        // Pre-render tool-specific settings and engineering tips
        const tLower = (toolName || '').toLowerCase();
        if (tLower.includes('midjourney') && tLower.includes('chatgpt')) {
          html = html.replace(/<span id="detail-setting-label-ar"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-ar" class="text-[10px] text-slate-400 font-bold uppercase block">Aspect Ratio</span>');
          html = html.replace(/<span id="detail-setting-ar"[^>]*>.*?<\/span>/i, '<span id="detail-setting-ar" class="font-bold text-slate-800">Original / Custom (--ar 4:5, 2:3, 1:1, 16:9)</span>');
          html = html.replace(/<span id="detail-setting-label-cfg"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-cfg" class="text-[10px] text-slate-400 font-bold uppercase block">CFG Scale / Guidance</span>');
          html = html.replace(/<span id="detail-setting-cfg"[^>]*>.*?<\/span>/i, '<span id="detail-setting-cfg" class="font-bold text-slate-800">7.5 / Balanced</span>');
          html = html.replace(/<span id="detail-setting-label-stylize"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-stylize" class="text-[10px] text-slate-400 font-bold uppercase block">Stylize Value</span>');
          html = html.replace(/<span id="detail-setting-stylize"[^>]*>.*?<\/span>/i, '<span id="detail-setting-stylize" class="font-bold text-slate-800">250 (--s 250)</span>');
          html = html.replace(/<span id="detail-setting-label-model"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-model" class="text-[10px] text-slate-400 font-bold uppercase block">Model Version</span>');
          html = html.replace(/<span id="detail-setting-model"[^>]*>.*?<\/span>/i, '<span id="detail-setting-model" class="font-bold text-slate-800">Midjourney v6.1 + ChatGPT (GPT-4o)</span>');
          html = html.replace(/<ul id="detail-tips-list"[^>]*>.*?<\/ul>/is, `<ul id="detail-tips-list" class="space-y-2.5 text-xs text-slate-600 leading-relaxed font-medium"><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Tuned for both <strong>Midjourney v6.1</strong> and <strong>ChatGPT (GPT-4o)</strong> &mdash; copies directly without adding reference-face text.</li><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Matches your target proportions cleanly (use <code class="px-1 py-0.5 rounded bg-slate-100">--ar 4:5</code>, <code class="px-1 py-0.5 rounded bg-slate-100">--ar 2:3</code>, <code class="px-1 py-0.5 rounded bg-slate-100">--ar 1:1</code>, or <code class="px-1 py-0.5 rounded bg-slate-100">--ar 16:9</code> as needed).</li><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Customize colors, textures, lighting, and props directly in the prompt before generating.</li></ul>`);
        } else if (tLower.includes('midjourney')) {
          html = html.replace(/<span id="detail-setting-label-ar"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-ar" class="text-[10px] text-slate-400 font-bold uppercase block">Aspect Ratio</span>');
          html = html.replace(/<span id="detail-setting-ar"[^>]*>.*?<\/span>/i, '<span id="detail-setting-ar" class="font-bold text-slate-800">Original / Custom (--ar 4:5, 2:3, 1:1, 16:9)</span>');
          html = html.replace(/<span id="detail-setting-label-cfg"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-cfg" class="text-[10px] text-slate-400 font-bold uppercase block">CFG Scale / Guidance</span>');
          html = html.replace(/<span id="detail-setting-cfg"[^>]*>.*?<\/span>/i, '<span id="detail-setting-cfg" class="font-bold text-slate-800">7.5</span>');
          html = html.replace(/<span id="detail-setting-label-stylize"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-stylize" class="text-[10px] text-slate-400 font-bold uppercase block">Stylize Value</span>');
          html = html.replace(/<span id="detail-setting-stylize"[^>]*>.*?<\/span>/i, '<span id="detail-setting-stylize" class="font-bold text-slate-800">250 (--s 250)</span>');
          html = html.replace(/<span id="detail-setting-label-model"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-model" class="text-[10px] text-slate-400 font-bold uppercase block">Model Version</span>');
          html = html.replace(/<span id="detail-setting-model"[^>]*>.*?<\/span>/i, '<span id="detail-setting-model" class="font-bold text-slate-800">v6.1 / Latest</span>');
          html = html.replace(/<ul id="detail-tips-list"[^>]*>.*?<\/ul>/is, `<ul id="detail-tips-list" class="space-y-2.5 text-xs text-slate-600 leading-relaxed font-medium"><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Best optimized for <strong>Midjourney</strong> engine. High prompt adherence rate.</li><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Use aspect ratio parameter <strong>--ar 4:5</strong> or <strong>--ar 2:3</strong> for vertical posts, or <strong>--ar 16:9</strong> for wide scenes.</li><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Add descriptive lighting keywords like <em>'cinematic volumetric morning sunlight'</em> or <em>'hyper-detailed raytracing'</em> for maximal depth.</li></ul>`);
        } else if (tLower.includes('chatgpt') || tLower.includes('dall')) {
          html = html.replace(/<span id="detail-setting-label-ar"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-ar" class="text-[10px] text-slate-400 font-bold uppercase block">Aspect Ratio</span>');
          html = html.replace(/<span id="detail-setting-ar"[^>]*>.*?<\/span>/i, '<span id="detail-setting-ar" class="font-bold text-slate-800">Widescreen (16:9) or Square (1:1)</span>');
          html = html.replace(/<span id="detail-setting-label-cfg"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-cfg" class="text-[10px] text-slate-400 font-bold uppercase block">Image Style</span>');
          html = html.replace(/<span id="detail-setting-cfg"[^>]*>.*?<\/span>/i, '<span id="detail-setting-cfg" class="font-bold text-slate-800">Vivid / Natural</span>');
          html = html.replace(/<span id="detail-setting-label-stylize"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-stylize" class="text-[10px] text-slate-400 font-bold uppercase block">Output Quality</span>');
          html = html.replace(/<span id="detail-setting-stylize"[^>]*>.*?<\/span>/i, '<span id="detail-setting-stylize" class="font-bold text-slate-800">HD Resolution</span>');
          html = html.replace(/<span id="detail-setting-label-model"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-model" class="text-[10px] text-slate-400 font-bold uppercase block">AI Model</span>');
          html = html.replace(/<span id="detail-setting-model"[^>]*>.*?<\/span>/i, '<span id="detail-setting-model" class="font-bold text-slate-800">GPT-4o / DALL-E 3</span>');
          html = html.replace(/<ul id="detail-tips-list"[^>]*>.*?<\/ul>/is, `<ul id="detail-tips-list" class="space-y-2.5 text-xs text-slate-600 leading-relaxed font-medium"><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Best optimized for <strong>ChatGPT</strong> (DALL-E 3) with natural conversational prompt expansion.</li><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Specify orientation naturally in your prompt, e.g. <em>'in widescreen 16:9 format'</em> or <em>'portrait aspect ratio'</em>.</li><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Upload your reference photo along with the prompt so ChatGPT can match the subject and preserve facial features.</li></ul>`);
        } else if (tLower.includes('gemini')) {
          html = html.replace(/<span id="detail-setting-label-ar"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-ar" class="text-[10px] text-slate-400 font-bold uppercase block">Aspect Ratio</span>');
          html = html.replace(/<span id="detail-setting-ar"[^>]*>.*?<\/span>/i, '<span id="detail-setting-ar" class="font-bold text-slate-800">16:9 / 1:1 / 9:16</span>');
          html = html.replace(/<span id="detail-setting-label-cfg"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-cfg" class="text-[10px] text-slate-400 font-bold uppercase block">Image Guidance</span>');
          html = html.replace(/<span id="detail-setting-cfg"[^>]*>.*?<\/span>/i, '<span id="detail-setting-cfg" class="font-bold text-slate-800">High Fidelity</span>');
          html = html.replace(/<span id="detail-setting-label-stylize"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-stylize" class="text-[10px] text-slate-400 font-bold uppercase block">Identity Match</span>');
          html = html.replace(/<span id="detail-setting-stylize"[^>]*>.*?<\/span>/i, '<span id="detail-setting-stylize" class="font-bold text-slate-800">Face &amp; Features Transfer</span>');
          html = html.replace(/<span id="detail-setting-label-model"[^>]*>.*?<\/span>/i, '<span id="detail-setting-label-model" class="text-[10px] text-slate-400 font-bold uppercase block">AI Model</span>');
          html = html.replace(/<span id="detail-setting-model"[^>]*>.*?<\/span>/i, '<span id="detail-setting-model" class="font-bold text-slate-800">Imagen 3 / Gemini 2.0</span>');
          html = html.replace(/<ul id="detail-tips-list"[^>]*>.*?<\/ul>/is, `<ul id="detail-tips-list" class="space-y-2.5 text-xs text-slate-600 leading-relaxed font-medium"><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Best optimized for <strong>Google Gemini &amp; Imagen 3</strong> multimodal reasoning.</li><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Upload your photo and request <em>'Keep the exact facial features and identity of the person from the uploaded reference image'</em>.</li><li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Request detailed lighting, mood and atmosphere naturally using descriptive English phrases.</li></ul>`);
        }
      }
      if (relatedCardsHtml) {
        html = html.replace(/<div id="detail-related-prompts-grid"[^>]*>.*?<\/div>/is, `<div id="detail-related-prompts-grid" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 items-start">${relatedCardsHtml}</div>`);
      }
      if (recCardsHtml) {
        html = html.replace(/<div id="rec-trending-today"[^>]*>.*?<\/div>/is, `<div id="rec-trending-today" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 items-start">${recCardsHtml}</div>`);
        html = html.replace(/<div id="rec-people-viewed"[^>]*>.*?<\/div>/is, `<div id="rec-people-viewed" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 items-start">${recCardsHtml}</div>`);
        html = html.replace(/<div id="rec-recently-added"[^>]*>.*?<\/div>/is, `<div id="rec-recently-added" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 items-start">${recCardsHtml}</div>`);
        html = html.replace(/<div id="rec-recommended-for-you"[^>]*>.*?<\/div>/is, `<div id="rec-recommended-for-you" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 items-start">${recCardsHtml}</div>`);
      }
    }

    if (is404 || path === '/404') {
      html = html.replace(/<meta name="robots" content=".*?" \/>/i, '<meta name="robots" content="noindex, nofollow" />');
    } else if (robotsContent) {
      html = html.replace(/<meta name="robots" content=".*?" \/>/i, `<meta name="robots" content="${escapeHtml(robotsContent)}" />`);
    }

    const cleanRel = path.replace(/^\/+|\/+$/g, '');
    const outPath = (is404 || path === '/404')
      ? join(process.cwd(), 'dist', '404.html')
      : (!cleanRel
          ? join(process.cwd(), 'dist', 'index.html')
          : join(process.cwd(), 'dist', `${cleanRel}.html`));
    ensureDir(outPath);
    writeFileSync(outPath, html, 'utf8');
    prerenderCount++;
  }

  console.log('Starting SEO pre-rendering pipeline...');

  // --- Fetch Global Static Pages Content from Firestore ---
  const staticContentMap = {};
  try {
    const staticSnap = await getDocs(collection(db, 'staticPages'));
    staticSnap.forEach(d => {
      const data = d.data();
      const content = data.content || '';
      const formattedHtml = `
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-4">${escapeHtml(data.title || 'Page')}</h1>
        <div class="space-y-4">${content.split('\n\n').map(p => `<p>${escapeHtml(p)}</p>`).join('')}</div>
      `;
      staticContentMap[d.id] = formattedHtml;
    });
    console.log(`Loaded ${Object.keys(staticContentMap).length} static page contents`);
  } catch (err) {
    console.warn('Notice loading staticPages from Firestore:', err.message);
  }

  // --- Fetch All Approved Prompts from Firestore ---
  let allApprovedPrompts = [];
  try {
    const promptSnap = await getDocs(query(collection(db, 'prompts'), where('status', '==', 'approved'), limit(2000)));
    promptSnap.forEach(docSnap => {
      allApprovedPrompts.push({ id: docSnap.id, ...docSnap.data() });
    });
    console.log(`Loaded ${allApprovedPrompts.length} approved prompts for cards`);
  } catch (err) {
    console.warn('Notice loading prompts:', err.message);
  }

  // Comprehensive, Google AdSense-Compliant Legal Content & Trust Signals
  const comprehensiveLegalContent = {
    privacy: `
      <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Privacy Policy &amp; Cookie Disclosures</h1>
      <p class="text-xs text-slate-500 font-semibold mb-6">Last Updated: November 30, 2026 | Effective Date: November 30, 2026</p>

      <div class="space-y-6">
        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">1. Introduction &amp; Scope</h2>
          <p>Welcome to PromptsOne (<a href="https://promptsone.com/" class="text-emerald-700 font-bold hover:underline">https://promptsone.com/</a>, "we", "our", or "us"). PromptsOne is a free artificial intelligence prompt discovery, reference image, and creative engineering platform. We are deeply committed to protecting your privacy and transparently handling your digital data. This Privacy Policy details our information practices, data protections, and third-party advertising disclosures.</p>
        </section>

        <section class="space-y-2 bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100">
          <h2 class="text-base sm:text-lg font-bold text-emerald-950">2. Google AdSense &amp; Third-Party Advertising Disclosures (Mandatory Notice)</h2>
          <p>PromptsOne is monetized using <strong>Google AdSense</strong> to ensure all prompts and assets remain 100% free for community use. In compliance with Google AdSense Policies, we disclose the following:</p>
          <ul class="list-disc pl-5 space-y-1.5 text-slate-700 text-xs sm:text-sm">
            <li><strong>Third-party vendors, including Google</strong>, use cookies and web beacons to serve ads based on a user's prior visits to this website (https://promptsone.com/) or other websites on the Internet.</li>
            <li><strong>Google's use of advertising cookies</strong> enables it and its partners to serve ads to our users based on their visits to our site and/or other sites across the World Wide Web.</li>
            <li>Users may opt out of personalized advertising at any time by visiting <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" class="text-emerald-700 font-bold hover:underline">Google Ads Settings (https://www.google.com/settings/ads)</a>.</li>
            <li>Alternatively, users can opt out of third-party vendor cookies for personalized advertising by visiting the <a href="http://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" class="text-emerald-700 font-bold hover:underline">Network Advertising Initiative Consumer Choice Page (http://www.aboutads.info/choices/)</a>.</li>
          </ul>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">3. Information We Collect</h2>
          <p>We collect minimal information necessary to deliver, protect, and optimize our platform:</p>
          <ul class="list-disc pl-5 space-y-1.5">
            <li><strong>Account Data:</strong> If you voluntarily sign in via Firebase Authentication (Google Sign-In or Email/Password), we store your name, email address, profile avatar, and Firebase UID.</li>
            <li><strong>Creative Submissions:</strong> Custom prompts, categories, negative parameters, tags, and reference photos submitted or saved to bookmarks in your Creator Workspace.</li>
            <li><strong>Technical &amp; Log Data:</strong> Anonymized server logs, browser user-agent, device resolution, approximate geographic region, and aggregate prompt copy/view events to maintain service stability and prevent abuse.</li>
          </ul>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">4. Cookies and Web Storage</h2>
          <p>We use cookies and browser local storage strictly for the following operational purposes:</p>
          <ul class="list-disc pl-5 space-y-1.5">
            <li><strong>Essential &amp; Security Cookies:</strong> Required to authenticate sessions, prevent cross-site request forgery, and maintain logged-in state across Firebase Cloud services.</li>
            <li><strong>Advertising &amp; AdSense Cookies:</strong> Deployed by Google AdSense to prevent ad fraud, limit frequency of duplicate ad impressions, and display relevant commercial notices.</li>
            <li><strong>HTML5 Local Storage:</strong> Used to preserve your client-side saved bookmarks, search history, and clipboard settings locally on your device without transmitting unnecessary data to our servers.</li>
          </ul>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">5. Data Sharing &amp; Cloud Infrastructure</h2>
          <p>We never sell, rent, or trade your personally identifiable data. Data is processed exclusively by trusted cloud infrastructure partners necessary for our platform: Google Cloud / Firebase (Authentication, Firestore, Hosting), Google AdSense (Advertising), and Cloudinary (Reference Image CDN).</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">6. Children's Online Privacy (COPPA Compliance)</h2>
          <p>PromptsOne is intended for general audiences aged 13 and older. We do not knowingly solicit or collect personal information from children under the age of 13. If you believe a child has provided us with personal information, please contact us immediately, and we will purge the record promptly.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">7. Your Data Rights (GDPR &amp; CCPA)</h2>
          <p>Regardless of your geographic location, you retain full rights over your data. You may request access to, correction of, or permanent deletion of your account and submitted prompts at any time by contacting our support desk.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">8. Contact Information</h2>
          <p>If you have any questions or inquiries regarding this Privacy Policy or our advertising practices, reach out to our team:</p>
          <p><strong>Support Email:</strong> <!--email_off--><a href="mailto:promptsone@gmail.com" class="text-emerald-700 font-bold hover:underline">promptsone@gmail.com</a><!--/email_off--><br>
          <strong>Official Portal:</strong> <a href="https://promptsone.com/" class="text-emerald-700 font-bold hover:underline">https://promptsone.com/</a><br>
          <strong>Support Desk:</strong> Available via our <a href="/contact" class="text-emerald-700 font-bold hover:underline">Contact Desk</a></p>
        </section>
      </div>
    `,
    about: `
      <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">About PromptsOne</h1>
      <p class="text-xs text-slate-500 font-semibold mb-6">Free AI Prompt Discovery, Reference Images &amp; Creative Engineering Platform</p>

      <div class="space-y-6">
        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">Our Mission</h2>
          <p>PromptsOne (<a href="https://promptsone.com/" class="text-emerald-700 font-bold hover:underline">https://promptsone.com/</a>) was established to make high-quality, production-ready artificial intelligence prompt engineering 100% free, transparent, and accessible to creators, designers, marketers, and researchers worldwide.</p>
          <p>While many platforms lock quality prompts behind subscriptions and paywalls, PromptsOne guarantees an open, non-gated creative library where anyone can explore, learn, copy, and create without paying any fees.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">What We Do &amp; The Problem We Solve</h2>
          <p>Generative AI image models — including ChatGPT (GPT-4o / DALL-E 3), Google Gemini (Imagen 3), Midjourney (v6.1), Black Forest Labs Flux.1, and Stable Diffusion — are powerful, but achieving consistent, photorealistic results requires precise prompt syntax, negative exclusions, aspect ratios, lighting descriptors, and facial preservation instructions.</p>
          <p>PromptsOne solves this by curating thoroughly tested prompt blueprints complete with:</p>
          <ul class="list-disc pl-5 space-y-1.5 text-slate-700 text-xs sm:text-sm">
            <li><strong>Tested Reference Images:</strong> High-resolution visual examples showing exact output fidelity.</li>
            <li><strong>1-Click Facial Identity Preservation:</strong> Proprietary appended instructions allowing users to upload their own selfie or portrait to ChatGPT/Gemini and transfer facial identity onto the prompt's aesthetic.</li>
            <li><strong>Negative Prompt Exclusions:</strong> Pre-engineered negative parameters to eliminate anatomical distortions, unnatural textures, and blur.</li>
            <li><strong>Engine-Specific Parameters:</strong> Aspect ratio flags (--ar 16:9), stylize values (--s 250), CFG guidance scales, and recommended model versions.</li>
          </ul>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">Our Editorial &amp; Verification Standards</h2>
          <p>Every prompt published in our public library undergoes quality review. Community submissions are audited for prompt adherence, safety, aesthetic fidelity, and copyright compliance before receiving approval. We strictly prohibit deceptive, hateful, or harmful prompt strings.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">Commercial &amp; Personal Use Policy</h2>
          <p>All prompts, modifiers, and blueprints hosted on PromptsOne are completely free to use for both personal and commercial creative projects. We claim no ownership over images generated using these prompts; creators own their respective AI-assisted outputs according to each AI generator's terms.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">Get in Touch with Our Team</h2>
          <p>We love hearing from our community of creators, AI researchers, and prompt engineers. If you have questions, partnership ideas, feature suggestions, or feedback, reach out to us:</p>
          <p><strong>Primary Support Email:</strong> <!--email_off--><a href="mailto:promptsone@gmail.com" class="text-emerald-700 font-bold hover:underline">promptsone@gmail.com</a><!--/email_off--><br>
          <strong>Help Center:</strong> <a href="/docs" class="text-emerald-700 font-bold hover:underline">PromptsOne FAQ &amp; Knowledge Base</a><br>
          <strong>Official Portal:</strong> <a href="https://promptsone.com/" class="text-emerald-700 font-bold hover:underline">https://promptsone.com/</a></p>
        </section>
      </div>
    `,
    terms: `
      <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Terms of Service</h1>
      <p class="text-xs text-slate-500 font-semibold mb-6">Last Updated: November 30, 2026 | Effective Date: November 30, 2026</p>

      <div class="space-y-6">
        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">1. Acceptance of Terms</h2>
          <p>By accessing, browsing, or using PromptsOne (<a href="https://promptsone.com/" class="text-emerald-700 font-bold hover:underline">https://promptsone.com/</a>), you acknowledge that you have read, understood, and agree to be bound by these Terms of Service and our Privacy Policy. If you do not agree to these terms, please discontinue use of the platform immediately.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">2. Free Creative License</h2>
          <p>All prompts, text instructions, and engineering parameters published on PromptsOne are licensed under open, permissive creative principles. You are granted a worldwide, royalty-free license to copy, adapt, customize, and execute these prompts for personal, educational, artistic, and commercial generative creation.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">3. User Submissions &amp; Conduct</h2>
          <p>When submitting prompts or uploading reference media to PromptsOne, you warrant that:</p>
          <ul class="list-disc pl-5 space-y-1.5 text-slate-700 text-xs sm:text-sm">
            <li>Your submission does not infringe upon any third party's intellectual property, patent, trademark, or privacy rights.</li>
            <li>Your content does not contain unlawful, defamatory, harassing, sexually explicit, or malicious instructions.</li>
            <li>You grant PromptsOne a non-exclusive, perpetual, royalty-free license to host, display, index, and distribute your submission across our platform.</li>
          </ul>
          <p>We reserve the right to moderate, unpublish, or permanently delete any submission that violates our platform standards without prior notice.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">4. Third-Party AI Services Disclaimer</h2>
          <p>PromptsOne is an independent prompt engineering resource. We are not affiliated with, endorsed by, or sponsored by OpenAI (ChatGPT/DALL-E), Google (Gemini/Imagen), Midjourney Inc., Black Forest Labs (Flux), Anthropic (Claude), or Adobe. When you copy prompts and open third-party tools, your usage is subject to the respective terms and acceptable use policies of those external services.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">5. Limitation of Liability</h2>
          <p>All prompts, code, and guides are provided "AS IS" and "AS AVAILABLE" without warranties of any kind. AI models are non-deterministic, and output results may vary across model versions, seeds, and updates. In no event shall PromptsOne or its operators be liable for any direct, indirect, incidental, or consequential damages resulting from your use of the platform.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">6. Contact Information</h2>
          <p>For questions or legal inquiries regarding these Terms of Service, contact our administrative team at <!--email_off--><a href="mailto:promptsone@gmail.com" class="text-emerald-700 font-bold hover:underline">promptsone@gmail.com</a><!--/email_off-->.</p>
        </section>
      </div>
    `,
    cookies: `
      <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Cookie Policy</h1>
      <p class="text-xs text-slate-500 font-semibold mb-6">Last Updated: November 30, 2026 | Effective Date: November 30, 2026</p>

      <div class="space-y-6">
        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">1. What are Cookies?</h2>
          <p>Cookies are small text files placed on your computer or mobile device when you browse websites. They are widely used to make websites work efficiently, remember your preferences, and provide reporting information to analytics and advertising providers.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">2. How PromptsOne Uses Cookies</h2>
          <p>We classify our cookies and local storage tokens into three clear categories:</p>
          <ul class="list-disc pl-5 space-y-1.5 text-slate-700 text-xs sm:text-sm">
            <li><strong>Strictly Necessary Cookies:</strong> Essential for platform operations, Firebase Authentication session validation, security checks, and keeping you signed into your Creator Workspace.</li>
            <li><strong>Advertising &amp; AdSense Cookies:</strong> Set by our advertising partner (Google AdSense) to serve relevant commercial messages, prevent repetitive ads, and detect fraudulent invalid traffic.</li>
            <li><strong>Performance &amp; Analytics Cookies:</strong> Used by Google Analytics to help us understand how visitors discover prompts, which categories are most popular, and how users navigate the site so we can improve usability.</li>
          </ul>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">3. Managing and Opting Out of Cookies</h2>
          <p>You can control and manage cookies in various ways:</p>
          <ul class="list-disc pl-5 space-y-1.5 text-slate-700 text-xs sm:text-sm">
            <li><strong>Browser Controls:</strong> You can configure your browser (Chrome, Safari, Firefox, Edge) to reject or delete cookies. Note that rejecting essential cookies may affect sign-in functionality.</li>
            <li><strong>Google Advertising Opt-Out:</strong> To opt out of Google personalized advertising cookies, visit <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" class="text-emerald-700 font-bold hover:underline">Google Ads Settings</a>.</li>
            <li><strong>Industry Opt-Out Platforms:</strong> Opt out of participating advertising network cookies via <a href="http://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" class="text-emerald-700 font-bold hover:underline">AboutAds.info</a> or <a href="https://youronlinechoices.eu/" target="_blank" rel="noopener noreferrer" class="text-emerald-700 font-bold hover:underline">Your Online Choices (EU)</a>.</li>
          </ul>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">4. Contact Us</h2>
          <p>If you have any questions regarding our use of cookies or tracking technologies, please email us at <!--email_off--><a href="mailto:promptsone@gmail.com" class="text-emerald-700 font-bold hover:underline">promptsone@gmail.com</a><!--/email_off-->.</p>
        </section>
      </div>
    `,
    disclaimer: `
      <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">Disclaimer &amp; AI Usage Notice</h1>
      <p class="text-xs text-slate-500 font-semibold mb-6">Last Updated: December 7, 2026 | Effective Date: December 7, 2026</p>

      <div class="space-y-6">
        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">1. General Information &amp; Educational Purpose</h2>
          <p>All content, AI prompt templates, creative guides, and reference images published on PromptsOne (<a href="https://promptsone.com/" class="text-emerald-700 font-bold hover:underline">https://promptsone.com/</a>) are provided strictly for general informational, educational, and creative inspiration purposes. While we test and curate prompts carefully, AI image and text models are probabilistic systems whose outputs vary across model versions, seeds, and user inputs.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">2. No Guarantee of Specific Output</h2>
          <p>PromptsOne makes no warranties regarding the exact visual or textual results produced when executing our prompts on third-party AI tools. We are not liable for any variations, inaccuracies, or unexpected outputs generated by external artificial intelligence platforms.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">3. Third-Party Trademarks &amp; Non-Affiliation</h2>
          <p>PromptsOne is an independent prompt engineering and inspiration platform. All third-party product names, logos, and brands — including ChatGPT / OpenAI, Google Gemini / Imagen, Midjourney, Flux, Claude / Anthropic, Ideogram, and Leonardo AI — are the property of their respective owners. Reference to these tools does not imply endorsement, sponsorship, or affiliation.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">4. External Links &amp; Advertising Disclosure</h2>
          <p>PromptsOne contains outbound links to external AI tools and displays advertisements served by Google AdSense and partner networks. We do not control or assume responsibility for the content, privacy policies, or practices of external websites or advertisers. Please review our <a href="/privacy" class="text-emerald-700 font-bold hover:underline">Privacy Policy</a> and <a href="/terms" class="text-emerald-700 font-bold hover:underline">Terms &amp; Conditions</a> for complete details.</p>
        </section>

        <section class="space-y-2">
          <h2 class="text-base sm:text-lg font-bold text-slate-800">5. Contact Information</h2>
          <p>If you have any questions, copyright concerns, or policy inquiries, please email us at <!--email_off--><a href="mailto:promptsone@gmail.com" class="text-emerald-700 font-bold hover:underline">promptsone@gmail.com</a><!--/email_off-->.</p>
        </section>
      </div>
    `
  };

  // --- Fetch Published Blog Posts Early for Linking & Grids ---
  let publishedBlogs = [];
  try {
    const blogSnap = await getDocs(query(collection(db, 'blogs'), where('status', '==', 'published')));
    blogSnap.forEach(docSnap => {
      const b = docSnap.data();
      publishedBlogs.push({
        id: docSnap.id,
        ...b,
        slug: b.slug || docSnap.id
      });
    });
    // Sort descending by timestamp or publishDate
    publishedBlogs.sort((a, b) => {
      const timeA = a.publishDate?.seconds || a.timestamp?.seconds || 0;
      const timeB = b.publishDate?.seconds || b.timestamp?.seconds || 0;
      return timeB - timeA;
    });
  } catch (e) {
    console.warn('Notice querying blogs early for prerender:', e.message);
  }

  // --- Fetch Active Categories & AI Tools Early for Crawlable Navigation & Directory ---
  let activeCategories = [];
  try {
    const catSnap = await getDocs(collection(db, 'categories'));
    catSnap.forEach(d => {
      const c = d.data();
      if (c.isActive !== false && c.status !== 'inactive') {
        const slug = c.slug && c.slug !== d.id ? c.slug : c.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        activeCategories.push({ id: d.id, ...c, slug });
      }
    });
  } catch (e) {
    console.warn('Notice querying categories early for prerender:', e.message);
  }

  let activeTools = [];
  try {
    const toolSnap = await getDocs(collection(db, 'aiTools'));
    toolSnap.forEach(d => {
      const t = d.data();
      if (t.isActive !== false && t.status !== 'inactive') {
        const slug = t.slug ? t.slug.toLowerCase().trim() : t.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (slug) activeTools.push({ id: d.id, ...t, slug });
      }
    });
  } catch (e) {
    console.warn('Notice querying aiTools early for prerender:', e.message);
  }

  const categoryPillsHtml = `
    <a href="/" class="shrink-0 px-4 py-2 rounded-2xl bg-blue-600 text-white border-blue-600 shadow-md font-bold text-xs flex items-center gap-2 transition duration-200 shadow-xs">
      <span>All Categories</span>
    </a>
    ${activeCategories.map(c => `
      <a href="/${escapeHtml(c.slug)}" class="shrink-0 px-4 py-2 rounded-2xl bg-slate-50 hover:bg-blue-50 hover:border-blue-200 border border-slate-200/80 text-slate-700 hover:text-blue-600 font-semibold text-xs flex items-center gap-2 transition duration-200 shadow-xs">
        <span>${escapeHtml(c.name)}</span>
      </a>
    `).join('')}
  `;

  const categoriesDirectoryHtml = `
    <div class="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-card space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">PromptsOne Directory</span>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">Browse All AI Prompt Categories &amp; Tools</h1>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">Explore ${allApprovedPrompts.length}+ curated prompt blueprints organized by category, AI generator, and theme.</p>
        </div>
        <a href="/" class="btn by text-xs flex items-center gap-1.5 self-start sm:self-auto">Back to Gallery</a>
      </div>
    </div>

    <div class="space-y-4">
      <h2 class="text-lg font-bold text-slate-900">Prompt Categories</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        ${activeCategories.map(c => {
          const count = allApprovedPrompts.filter(p => (p.category || '').toLowerCase() === (c.name || '').toLowerCase()).length;
          return `
            <a href="/${escapeHtml(c.slug)}" class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-card hover:shadow-card-hover hover:border-emerald-300 transition flex flex-col justify-between gap-3 group">
              <div>
                <h3 class="font-bold text-sm text-slate-900 group-hover:text-emerald-700 transition">${escapeHtml(c.name)}</h3>
                <p class="text-[11px] text-slate-500 mt-1">${count} verified prompts</p>
              </div>
              <span class="text-xs font-bold text-emerald-700">Browse ${escapeHtml(c.name)} &rarr;</span>
            </a>
          `;
        }).join('')}
      </div>
    </div>

    <div class="space-y-4">
      <h2 class="text-lg font-bold text-slate-900">AI Image Generators</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        ${activeTools.map(t => `
          <a href="/${escapeHtml(t.slug)}" class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-card hover:shadow-card-hover hover:border-blue-300 transition flex items-center justify-between gap-3 group">
            <div>
              <h3 class="font-bold text-sm text-slate-900 group-hover:text-blue-700 transition">${escapeHtml(t.name)} Prompts</h3>
              <p class="text-[11px] text-slate-500">Optimized prompt templates</p>
            </div>
            <span class="text-xs font-bold text-blue-600">&rarr;</span>
          </a>
        `).join('')}
      </div>
    </div>

    <div class="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-card space-y-4">
      <h2 class="text-lg font-bold text-slate-900">Complete Prompt Index (${allApprovedPrompts.length} Prompts)</h2>
      <p class="text-xs text-slate-500">Direct links to every verified prompt blueprint in the PromptsOne library.</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
        ${allApprovedPrompts.map(p => {
          const pSlug = p.slug || p.id;
          return `<a href="/prompt/${escapeHtml(pSlug)}" class="px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 text-xs font-semibold text-slate-700 hover:text-emerald-800 transition truncate" title="${escapeHtml(p.title)}">${escapeHtml(p.title)}</a>`;
        }).join('')}
      </div>
    </div>
  `;

  // Sort distinct pools so /, /trending, /featured, /latest are genuinely unique pages (prevents duplicate canonical conflicts)
  const trendingPromptsPool = [...allApprovedPrompts]
    .sort((a, b) => ((b.trending ? 1 : 0) - (a.trending ? 1 : 0)) || ((b.views || 0) - (a.views || 0)))
    .slice(0, 48);
  const featuredPromptsPool = [...allApprovedPrompts]
    .sort((a, b) => ((b.featured ? 1 : 0) - (a.featured ? 1 : 0)) || ((b.likes || 0) - (a.likes || 0)))
    .slice(0, 48);
  const latestPromptsPool = [...allApprovedPrompts]
    .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
    .slice(0, 48);

  const curatedBundles = [
    {
      title: 'Romantic Couple AI Portraits',
      slug: '/couple-prompts',
      categoryMatch: 'Couple Prompts',
      badge: 'Couple Prompts',
      desc: 'Street style hoodies, sunset silhouettes, charcoal forehead kisses, and monsoon romance anime couple prompts with dual-face preservation.',
      guideLink: '/blog/trending-couple-ai-image-prompts-chatgpt-gemini',
      guideLabel: 'Couple Prompt Guide'
    },
    {
      title: '2D Japanese Anime & Ghibli Aesthetics',
      slug: '/anime',
      categoryMatch: 'Anime',
      badge: 'Anime',
      desc: 'Hand-drawn cel-shading, rainy city nights, Makoto Shinkai twilight clouds, and sakura breeze scenes formatted in 9:16 vertical resolution.',
      guideLink: '/blog/2d-anime-vs-watercolor-vs-charcoal-ai-art-styles',
      guideLabel: '2D Anime Masterclass'
    },
    {
      title: 'Boys Streetwear & Cinematic Studio Portraits',
      slug: '/boys-prompts',
      categoryMatch: 'Boys Prompts',
      badge: 'Boys Prompts',
      desc: 'Golden-shadow chiaroscuro rim lighting, university campus watercolors, oversized streetwear, and high-fashion editorial portraits.',
      guideLink: '/blog/best-boys-ai-portrait-streetwear-prompts-chatgpt-gemini',
      guideLabel: 'Boys Portrait Guide'
    },
    {
      title: 'South Indian Bridal & Girls Portraits',
      slug: '/girls-prompts',
      categoryMatch: 'Girls Prompts',
      badge: 'Girls Prompts',
      desc: 'Kanjivaram silk sarees, antique 22k temple gold ornaments, jasmine gajra braids, and soft golden-hour bridal close-ups.',
      guideLink: '/blog/south-indian-bridal-traditional-saree-ai-prompts',
      guideLabel: 'Bridal Saree Prompts'
    },
    {
      title: 'Diwali, Holi & Indian Festival Celebrations',
      slug: '/festivals',
      categoryMatch: 'Festivals',
      badge: 'Festivals',
      desc: 'Traditional kurtas, glowing brass diyas, colorful Holi gulal powder freeze-frames, and warm heritage courtyard lighting.',
      guideLink: '/blog/indian-festival-ai-photo-prompts-diwali-holi-ganesh',
      guideLabel: 'Festival Photo Ideas'
    },
    {
      title: 'ChatGPT & Gemini Face Consistency Blueprints',
      slug: '/chatgpt',
      categoryMatch: '',
      badge: 'GPT-4o & Imagen 3',
      desc: 'Universal identity-locked blueprints engineered to preserve exact eye shape, jawline, and natural skin texture from uploaded selfies.',
      guideLink: '/blog/keep-exact-same-face-chatgpt-gemini-ai-images',
      guideLabel: 'Same Face Formula'
    }
  ];

  const collectionsGridHtml = curatedBundles.map(b => {
    const matching = b.categoryMatch
      ? allApprovedPrompts.filter(p => (p.category || '').toLowerCase() === b.categoryMatch.toLowerCase())
      : allApprovedPrompts;
    const thumbs = matching.slice(0, 3).map(p => optimizeImageUrl(p.image, 'thumb'));
    const countText = matching.length > 0 ? `${matching.length} Verified Prompts` : 'Curated Collection';
    return `
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition overflow-hidden flex flex-col justify-between">
        <div>
          <div class="grid grid-cols-3 gap-1 h-40 bg-slate-100 p-1">
            ${thumbs.map((img, i) => `<img src="${img}" alt="${escapeHtml(b.title)} sample ${i + 1}" width="160" height="160" loading="lazy" decoding="async" class="w-full h-full object-cover rounded-xl" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />`).join('')}
          </div>
          <div class="p-5 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[10px] font-extrabold uppercase tracking-wider">${escapeHtml(b.badge)}</span>
              <span class="text-[11px] font-bold text-slate-400">${escapeHtml(countText)}</span>
            </div>
            <h2 class="font-extrabold text-base text-slate-900 leading-snug"><a href="${b.slug}" class="hover:text-emerald-700 transition">${escapeHtml(b.title)}</a></h2>
            <p class="text-xs text-slate-600 leading-relaxed">${escapeHtml(b.desc)}</p>
          </div>
        </div>
        <div class="px-5 py-4 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-bold">
          <a href="${b.slug}" class="text-emerald-700 hover:underline">Open Collection &rarr;</a>
          <a href="${b.guideLink}" class="text-slate-500 hover:text-slate-900 hover:underline">${escapeHtml(b.guideLabel)}</a>
        </div>
      </div>
    `;
  }).join('');

  const makeArchiveIntro = (badge, heading, body, links) => `
    <div class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-card space-y-2">
      <span class="inline-block px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[10px] font-extrabold uppercase tracking-wider">${escapeHtml(badge)}</span>
      <h2 class="text-base sm:text-lg font-extrabold text-slate-900">${escapeHtml(heading)}</h2>
      <p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${body}</p>
      <div class="flex flex-wrap gap-3 pt-1 text-xs font-bold text-emerald-700">${links.map(l => `<a href="${l.href}" class="hover:underline">${escapeHtml(l.label)} &rarr;</a>`).join('')}</div>
    </div>
  `;

  const blogListCardsHtml = publishedBlogs.map(createPrerenderBlogCard).join('');
  const homeFeaturedBlogsHtml = publishedBlogs.slice(0, 3).map(createPrerenderFeaturedBlog).join('');
  const homeDirectoryHtml = `
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <h3 class="text-sm sm:text-base font-extrabold text-slate-900">Explore AI Prompt Categories, Tools &amp; Guides</h3>
        <p class="text-xs text-slate-500">Navigate straight to curated prompt hubs, generator blueprints, and the full ${allApprovedPrompts.length}-prompt directory.</p>
      </div>
      <div class="flex flex-wrap gap-2 text-xs font-bold">
        <a href="/categories" class="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:underline">Full ${allApprovedPrompts.length}-Prompt Directory</a>
        <a href="/trending" class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:underline">Trending Prompts</a>
        <a href="/featured" class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:underline">Featured Picks</a>
        <a href="/latest" class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:underline">Latest Prompts</a>
        <a href="/collections" class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:underline">Collections</a>
        <a href="/blog" class="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:underline">All Blog Guides</a>
      </div>
    </div>
    <div class="flex flex-wrap gap-1.5">
      ${activeTools.map(t => `<a href="/${escapeHtml(t.slug)}" class="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 text-[11px] font-semibold text-slate-700 hover:text-emerald-800 transition">${escapeHtml(t.name)} Prompts</a>`).join('')}
      ${allApprovedPrompts.slice(0, 12).map(p => {
        const pSlug = p.slug || p.id;
        return `<a href="/prompt/${escapeHtml(pSlug)}" class="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 text-[11px] font-medium text-slate-700 hover:text-emerald-800 transition">${escapeHtml(p.title)}</a>`;
      }).join('')}
      ${publishedBlogs.slice(0, 6).map(b => `<a href="/blog/${escapeHtml(b.slug || b.id)}" class="px-2.5 py-1 rounded-lg bg-blue-50/70 hover:bg-blue-100 border border-blue-200/80 text-[11px] font-semibold text-blue-800 transition">${escapeHtml(b.title)}</a>`).join('')}
    </div>
  `;

  const homeFeaturedGallerySchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${BASE_URL}/#featured-list`,
    "name": "Featured AI Prompts & Image Gallery",
    "numberOfItems": allApprovedPrompts.slice(0, 18).length,
    "itemListElement": allApprovedPrompts.slice(0, 18).map((p, idx) => ({
      "@type": "ListItem",
      "position": idx + 1,
      "url": `${BASE_URL}/prompt/${p.slug || p.id}`,
      "name": p.title,
      "image": getBrandedPromptImageUrl(p, 'jpg', 1200)
    }))
  };

  // --- Static Pages ---
  const staticRoutes = [
    {
      path: '/',
      title: 'Free AI Prompts & Image Inspiration Gallery | PromptsOne',
      description: 'Explore free AI prompts and image ideas for ChatGPT, Gemini and more. Discover styles, copy prompts and create.',
      activeViewId: 'view-home',
      categoryPillsHtml,
      cardsHtml: allApprovedPrompts.slice(0, 18).map(createPrerenderPromptCard).join(''),
      homeFeaturedBlogsHtml: homeFeaturedBlogsHtml,
      homeDirectoryHtml,
      structuredData: homeFeaturedGallerySchema
    },
    {
      path: '/search',
      title: 'Search Free AI Prompts | PromptsOne',
      description: 'Search thousands of free AI prompts for ChatGPT, Gemini, Midjourney, and Flux. Filter by category, tool, and style.',
      activeViewId: 'view-search',
      robotsContent: 'noindex, follow'
    },
    {
      path: '/dashboard',
      title: 'Creator Workspace | PromptsOne',
      description: 'Manage your submitted prompts and bookmarks in your PromptsOne Creator Workspace.',
      activeViewId: 'view-dashboard',
      robotsContent: 'noindex, follow'
    },
    {
      path: '/categories',
      title: 'Browse All AI Prompt Categories & Tools | PromptsOne',
      description: 'Browse all AI prompt categories, supported generators, and curated prompt blueprints on PromptsOne.',
      activeViewId: 'view-categories',
      categoriesDirectoryHtml
    },
    {
      path: '/trending',
      title: 'Trending AI Prompts & Viral Ideas | PromptsOne',
      description: 'Discover trending and viral AI prompts for ChatGPT and Gemini. Copy verified prompts updated daily.',
      activeViewId: 'view-home',
      h1Text: 'Trending AI Prompts & Viral Ideas',
      subtitleText: 'Most viewed and viral AI photo editing & portrait prompts right now on PromptsOne',
      archiveIntroHtml: makeArchiveIntro(
        'Trending Now',
        'Viral AI Photo Editing & Portrait Prompts of 2026',
        'Explore the top-performing AI image prompts shared across Instagram Reels, YouTube Shorts, and creator feeds. Sorted by live community views and viral shares, each blueprint includes full prompt text, negative exclusions, and facial identity rules for ChatGPT and Google Gemini.',
        [
          { href: '/blog/viral-9-16-vertical-ai-prompts-instagram-reels-shorts', label: '9:16 Reels Prompt Guide' },
          { href: '/couple-prompts', label: 'Couple Prompts' },
          { href: '/anime', label: 'Anime Prompts' }
        ]
      ),
      categoryPillsHtml,
      cardsHtml: trendingPromptsPool.map(createPrerenderPromptCard).join('')
    },
    {
      path: '/featured',
      title: 'Featured AI Prompts & Staff Selections | PromptsOne',
      description: 'Explore featured AI prompts hand-picked for maximum image quality and creative fidelity on ChatGPT and Gemini.',
      activeViewId: 'view-home',
      h1Text: 'Featured AI Prompts & Staff Picks',
      subtitleText: 'Top-rated and community-loved AI prompts selected by PromptsOne editors',
      archiveIntroHtml: makeArchiveIntro(
        'Editor Picks',
        'Hand-Picked Blueprints Tested for Photorealism & Identity Match',
        'Our Featured collection highlights prompts that consistently preserve natural facial landmarks, studio-grade lighting physics, and rich cloth textures without uncanny artifacts. Ideal for portrait photography, bridal concepts, and stylized 2D illustrations.',
        [
          { href: '/blog/keep-exact-same-face-chatgpt-gemini-ai-images', label: 'How to Keep Same Face' },
          { href: '/girls-prompts', label: 'Girls Prompts' },
          { href: '/boys-prompts', label: 'Boys Prompts' }
        ]
      ),
      categoryPillsHtml,
      cardsHtml: featuredPromptsPool.map(createPrerenderPromptCard).join('')
    },
    {
      path: '/latest',
      title: 'Latest AI Prompts & Newly Released Creations | PromptsOne',
      description: 'Discover the latest AI prompts and reference images newly added to PromptsOne. Fresh prompts updated daily.',
      activeViewId: 'view-home',
      h1Text: 'Latest AI Prompts & New Releases',
      subtitleText: 'Freshly published and verified ChatGPT & Gemini prompts added to the PromptsOne gallery',
      archiveIntroHtml: makeArchiveIntro(
        'Fresh Releases',
        'Newly Published Prompts Added by the PromptsOne Editorial Team',
        'Stay ahead of emerging visual styles with our chronological feed of newly verified prompts. Test fresh color grading, seasonal festival outfits, anime rain scenes, and analog film presets immediately with one-click ChatGPT and Gemini launch buttons.',
        [
          { href: '/blog/vintage-polaroid-retro-film-ai-photo-prompts', label: 'Vintage Film Prompts' },
          { href: '/collections', label: 'Browse Collections' },
          { href: '/categories', label: 'All Categories' }
        ]
      ),
      categoryPillsHtml,
      cardsHtml: latestPromptsPool.map(createPrerenderPromptCard).join('')
    },
    {
      path: '/collections',
      title: 'Curated Prompt Collections | PromptsOne',
      description: 'Hand-crafted prompt bundles and collections for designers, marketers, and developers on PromptsOne.',
      activeViewId: 'view-collections',
      collectionsGridHtml
    },
    {
      path: '/blog',
      title: 'Blog & Prompting Guides | PromptsOne',
      description: 'Master prompt engineering with comprehensive tutorials, tips, and guides for ChatGPT, Midjourney, and Gemini.',
      activeViewId: 'view-blog',
      blogListHtml: blogListCardsHtml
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
            "name": "What is PromptsOne?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "PromptsOne is a free AI prompt discovery and creative engineering platform. We curate verified, production-ready prompts, negative exclusions, and generation parameters for ChatGPT, Google Gemini, Midjourney, Flux, Claude, and more."
            }
          },
          {
            "@type": "Question",
            "name": "How do I recreate an AI image with my own face or photo?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Click 'Copy Main + Negative Prompt' on any prompt page, open Google Gemini or ChatGPT, upload your clear front-facing photo, and paste the prompt. The appended instruction ensures the AI preserves your facial identity and features."
            }
          },
          {
            "@type": "Question",
            "name": "Are prompts on PromptsOne free for commercial and personal use?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes. All curated and community prompts on PromptsOne are 100% free to copy, modify, and use for commercial, personal, and artistic projects with no hidden fees or royalties."
            }
          },
          {
            "@type": "Question",
            "name": "How do negative prompts work and when should I use them?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Negative prompts tell AI engines what to avoid, such as blurry textures, distorted limbs, watermarks, or poor anatomy. For ChatGPT and Gemini, PromptsOne automatically optimizes instructions, and provides combined buttons for engines that support negative exclusions."
            }
          },
          {
            "@type": "Question",
            "name": "Which AI image generators are supported on PromptsOne?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "PromptsOne supports ChatGPT (DALL-E 3 / GPT-4o), Google Gemini (Imagen 3), Midjourney v6, Flux.1, Stable Diffusion XL, Leonardo AI, Ideogram, and Adobe Firefly."
            }
          },
          {
            "@type": "Question",
            "name": "How can I bookmark and organize my favorite prompts?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Click the bookmark icon on any prompt card or detail page. Your saved prompts are stored locally and synced to your profile when signed in, allowing easy 1-click access anytime."
            }
          },
          {
            "@type": "Question",
            "name": "Can I submit my own AI prompts to the community?",
            "acceptedAnswer": {
              "@type": "Answer",
              "text": "Yes! Sign in with your Google or email account, visit your Creator Workspace Dashboard, enter your prompt, negative parameters, tags, and reference image, and submit it for community review."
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
      staticContent: comprehensiveLegalContent.about,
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
      activeViewId: 'view-privacy',
      staticContent: comprehensiveLegalContent.privacy
    },
    {
      path: '/terms',
      title: 'Terms of Service | PromptsOne',
      description: 'Review the Terms of Service for using the PromptsOne platform and community services.',
      activeViewId: 'view-terms',
      staticContent: comprehensiveLegalContent.terms
    },
    {
      path: '/cookies',
      title: 'Cookie Policy | PromptsOne',
      description: 'Learn how PromptsOne uses cookies and session tracking to provide platform functionality.',
      activeViewId: 'view-cookies',
      staticContent: comprehensiveLegalContent.cookies
    },
    {
      path: '/disclaimer',
      title: 'Disclaimer & AI Usage Notice | PromptsOne',
      description: 'Read the PromptsOne Disclaimer regarding AI-generated outputs, third-party trademarks, and informational use.',
      activeViewId: 'view-disclaimer',
      staticContent: comprehensiveLegalContent.disclaimer
    },
    {
      path: '/404',
      title: '404 - Page Not Found | PromptsOne',
      description: 'The requested page was not found on PromptsOne. Discover 100+ free AI prompts.',
      activeViewId: 'view-404',
      is404: true
    }
  ];

  for (const page of staticRoutes) {
    renderPage(page);
  }
  console.log(`Pre-rendered ${staticRoutes.length} static routes`);

  // --- Published Blog Posts ---
  for (const b of publishedBlogs) {
    const slug = b.slug;
    const blogUrl = `${BASE_URL}/blog/${slug}`;
    const title = `${b.title} | PromptsOne Blog`;
    const description = b.summary || `Read ${b.title} on PromptsOne. Master AI prompt engineering and creative prompting.`;
    const blogStructuredData = {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BlogPosting",
          "@id": `${blogUrl}#article`,
          "headline": b.title,
          "description": description,
          "image": b.featuredImage || b.image || "https://promptsone.com/logo.png",
          "datePublished": b.publishDate?.seconds ? new Date(b.publishDate.seconds * 1000).toISOString() : new Date().toISOString(),
          "dateModified": b.updatedAt?.seconds ? new Date(b.updatedAt.seconds * 1000).toISOString() : (b.publishDate?.seconds ? new Date(b.publishDate.seconds * 1000).toISOString() : new Date().toISOString()),
          "author": {
            "@type": "Person",
            "name": b.author || "PromptsOne Team"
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
          "url": blogUrl
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${blogUrl}#breadcrumb`,
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://promptsone.com/" },
            { "@type": "ListItem", "position": 2, "name": "Blog", "item": `${BASE_URL}/blog` },
            { "@type": "ListItem", "position": 3, "name": b.title, "item": blogUrl }
          ]
        }
      ]
    };

    const pubDateFormatted = b.publishDate?.seconds 
      ? new Date(b.publishDate.seconds * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : (b.timestamp?.seconds ? new Date(b.timestamp.seconds * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently');

    const blogHtmlContent = `
      <div class="space-y-6">
        <div>
          <span class="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[11px] font-extrabold uppercase tracking-wider mb-3">${escapeHtml(b.category || 'AI Guide')}</span>
          <h1 class="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 leading-tight tracking-tight">${escapeHtml(b.title)}</h1>
        </div>
        <div class="flex items-center gap-3 text-xs sm:text-sm text-slate-500 font-medium flex-wrap border-b border-slate-100 pb-4">
          <span class="flex items-center gap-1.5"><strong class="text-slate-700">By ${escapeHtml(b.author || 'PromptsOne Team')}</strong></span>
          <span>&middot;</span>
          <span>${escapeHtml(b.readingTime || '5 min read')}</span>
          <span>&middot;</span>
          <span>${escapeHtml(pubDateFormatted)}</span>
        </div>
        ${b.featuredImage ? `<div class="rounded-2xl overflow-hidden border border-slate-200 shadow-sm"><img src="${escapeHtml(optimizeImageUrl(b.featuredImage, 'hero'))}" alt="${escapeHtml(b.title)}" width="800" height="460" loading="eager" fetchpriority="high" decoding="async" class="w-full max-h-[460px] object-cover" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" /></div>` : ''}
        <div class="prose blog-content max-w-none text-slate-700 leading-relaxed pt-2">
          ${b.contentHTML || b.content || ''}
        </div>
      </div>
    `;

    const relatedBlogsHtml = publishedBlogs
      .filter(other => other.slug !== slug)
      .slice(0, 4)
      .map(createPrerenderFeaturedBlog)
      .join('');

    renderPage({
      path: `/blog/${slug}`,
      title,
      description,
      image: b.featuredImage || b.image,
      canonical: blogUrl,
      structuredData: blogStructuredData,
      activeViewId: 'view-blog-detail',
      h1Text: b.title,
      blogContent: blogHtmlContent,
      blogRelatedHtml: relatedBlogsHtml
    });
  }
  console.log(`Pre-rendered ${publishedBlogs.length} published blog posts`);

  // --- Categories ---
  for (const c of activeCategories) {
    const slug = c.slug;
    const title = `${c.name} AI Prompts & Image Ideas | PromptsOne`;
    const description = `Discover and copy free ${c.name} AI prompts for ChatGPT, Gemini, Midjourney and Flux on PromptsOne. High-quality image prompts and ideas.`;
    const path = `/${slug}`;
    const matchingCards = allApprovedPrompts.filter(p => p.category === c.name);
    const cardsHtml = (matchingCards.length > 0 ? matchingCards : allApprovedPrompts).map(createPrerenderPromptCard).join('');
    renderPage({
      path,
      title,
      description,
      h1Text: `${c.name} AI Prompts & Image Ideas`,
      subtitleText: `Browse ${matchingCards.length} curated ${c.name} prompts with copy-ready text and facial identity preservation`,
      activeViewId: 'view-home',
      categoryPillsHtml,
      cardsHtml,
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

  // --- AI Tools ---
  for (const t of activeTools) {
    const slug = t.slug;
    const title = `${t.name} AI Prompts & Image Ideas | PromptsOne`;
    const description = `Explore and copy free ${t.name} AI prompts and image ideas on PromptsOne. High-quality engineered prompts for creative AI generation.`;
    const path = `/${slug}`;
    const matchingCards = allApprovedPrompts.filter(p => (p.tool || '').toLowerCase() === t.name.toLowerCase());
    const cardsHtml = (matchingCards.length > 0 ? matchingCards : allApprovedPrompts).map(createPrerenderPromptCard).join('');
    renderPage({
      path,
      title,
      description,
      h1Text: `${t.name} AI Prompts & Image Ideas`,
      subtitleText: `Copy ${matchingCards.length} ready-to-use ${t.name} prompt blueprints for portraits, anime, and creative photography`,
      archiveIntroHtml: makeArchiveIntro(
        `${t.name} Engine`,
        `Engineered Prompts Optimized Specifically for ${t.name}`,
        `Browse ${matchingCards.length} tested prompt recipes tailored for ${t.name}'s multimodal image reasoning. Each blueprint includes lighting, lens framing, negative exclusions, and our facial identity instruction so your reference photos stay sharp and accurate.`,
        [
          { href: '/blog/chatgpt-gpt4o-vs-google-gemini-ai-image-generation-comparison', label: 'ChatGPT vs Gemini Comparison' },
          { href: '/blog/keep-exact-same-face-chatgpt-gemini-ai-images', label: 'Face Preservation Guide' },
          { href: '/categories', label: 'All Categories' }
        ]
      ),
      activeViewId: 'view-home',
      categoryPillsHtml,
      cardsHtml,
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

  // --- Approved Prompts ---
  try {
    allApprovedPrompts.forEach((p, idx) => {
      const slug = p.slug || p.id;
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
            "image": getBrandedPromptImageUrl(p, 'jpg', 'hero'),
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

      // Generate 4 or 8 related prompts to fill clean 4-column responsive grid
      const sameCategory = allApprovedPrompts.filter(o => o.category === p.category && o.id !== p.id);
      const sameTool = allApprovedPrompts.filter(o => o.tool === p.tool && o.id !== p.id && !sameCategory.some(sc => sc.id === o.id));
      const fallbackList = allApprovedPrompts.filter(o => o.id !== p.id && !sameCategory.some(sc => sc.id === o.id) && !sameTool.some(st => st.id === o.id));
      const relatedPool = [...sameCategory, ...sameTool, ...fallbackList];
      const relatedCount = relatedPool.length >= 8 ? 8 : (relatedPool.length >= 4 ? 4 : relatedPool.length);
      const relatedCardsHtml = relatedPool.slice(0, relatedCount).map(createPrerenderPromptCard).join('');

      // Generate 4 rotating recommendation cards across the catalog so every prompt gets crawled evenly
      const recPool = allApprovedPrompts.filter(o => o.id !== p.id);
      const recCount = recPool.length >= 4 ? 4 : recPool.length;
      const recStart = recPool.length > 0 ? (idx * 3) % recPool.length : 0;
      const recRotated = [];
      for (let r = 0; r < recCount; r++) {
        recRotated.push(recPool[(recStart + r) % recPool.length]);
      }
      const recCardsHtml = recRotated.map(createPrerenderPromptCard).join('');

      // Ensure unique <title> across variant prompts (e.g., -2, -3) so GSC never flags duplicate titles
      const variantMatch = String(slug).match(/-(\d+)$/);
      const uniqueTitle = variantMatch
        ? `${p.title} (${toolName} Edition #${variantMatch[1]}) – Free AI Prompt | PromptsOne`
        : `${p.title} – Free AI Prompt | PromptsOne`;

      // Render primary slug URL: /prompt/:slug
      renderPage({
        path: `/prompt/${slug}`,
        title: uniqueTitle,
        description: metaDescription,
        image: p.image,
        canonical: promptUrl,
        structuredData: promptStructuredData,
        activeViewId: 'view-details',
        h1Text: p.title,
        promptContent: p.prompt,
        relatedCardsHtml,
        recCardsHtml,
        promptItem: p
      });
    });
    console.log(`Pre-rendered ${allApprovedPrompts.length} approved prompt pages`);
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
