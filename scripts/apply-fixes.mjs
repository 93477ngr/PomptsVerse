import fs from 'fs';

// =============================================================================
// 1. UPDATE index.html
// =============================================================================
let indexHtml = fs.readFileSync('index.html', 'utf8').replace(/\r\n/g, '\n');

// A. Move festive-special-banner-section to view-home above the gallery controls
const festiveOld = '<div id="festive-special-banner-section"></div>';
if (indexHtml.includes(festiveOld)) {
  indexHtml = indexHtml.replace(festiveOld, '<!-- festive-special-banner-section moved to main feed -->');
}

const galleryFeedStart = '<!-- FULL-WIDTH PROMPTS FEED (Covers 100% of the page width) -->\n      <section class="py-8 max-w-[1536px] w-full mx-auto px-4 sm:px-6 lg:px-8">\n        <div class="space-y-6">';
const galleryFeedWithBanner = `<!-- FULL-WIDTH PROMPTS FEED (Covers 100% of the page width) -->
      <section class="py-8 max-w-[1536px] w-full mx-auto px-4 sm:px-6 lg:px-8">
        <div class="space-y-6">
          <!-- FESTIVE SPECIAL CAMPAIGN BANNER (Visible on Homepage when active) -->
          <div id="festive-special-banner-section" class="empty:hidden"></div>`;

if (indexHtml.includes(galleryFeedStart)) {
  indexHtml = indexHtml.replace(galleryFeedStart, galleryFeedWithBanner);
  console.log('Moved festive-special-banner-section into view-home feed in index.html');
}

// B. Expand static pages (about, privacy, terms, cookies) to full width cards
indexHtml = indexHtml.replace(
  '<div id="view-about" class="view-panel hidden py-8 max-w-3xl mx-auto px-4">',
  '<div id="view-about" class="view-panel hidden py-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">'
);
indexHtml = indexHtml.replace(
  '<div id="view-privacy" class="view-panel hidden py-8 max-w-3xl mx-auto px-4">',
  '<div id="view-privacy" class="view-panel hidden py-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">'
);
indexHtml = indexHtml.replace(
  '<div id="view-terms" class="view-panel hidden py-8 max-w-3xl mx-auto px-4">',
  '<div id="view-terms" class="view-panel hidden py-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">'
);
indexHtml = indexHtml.replace(
  '<div id="view-cookies" class="view-panel hidden py-8 max-w-3xl mx-auto px-4">',
  '<div id="view-cookies" class="view-panel hidden py-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">'
);
indexHtml = indexHtml.replace(
  '<div id="view-docs" class="view-panel hidden py-8 max-w-4xl mx-auto px-4 space-y-6">',
  '<div id="view-docs" class="view-panel hidden py-8 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">'
);

// C. Move CTA section banner so it appears in view-home only (not cluttering static pages)
const ctaSection = `    <!-- CTA SECTION BANNER (Rich Green Gradient & Yellow Action) -->
    <section class="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 mt-12 mb-6">
      <div class="rounded-3xl p-8 sm:p-12 text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6" style="background: linear-gradient(135deg, #1a5c2a, #2d8a45);">
        <div class="space-y-2 text-center md:text-left z-10 max-w-xl">
          <span class="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 text-[#fff9e6] backdrop-blur-md inline-flex items-center gap-1.5">
            <i data-lucide="sparkles" class="w-3.5 h-3.5 text-[#f5c518]"></i> Prompt Engineering Network
          </span>
          <h2 class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Ready to Share Your Engineered AI Prompts?</h2>
          <p class="text-xs sm:text-sm text-[#e8f5ec] leading-relaxed">
            Join creators and AI researchers sharing optimized prompts for ChatGPT, Midjourney, Flux, Gemini and Claude. One-click submissions with instantaneous cloud publishing.
          </p>
        </div>
        <div class="flex items-center gap-3 shrink-0 z-10">
          <button onclick="navigateTo('dashboard')" class="btn byy text-xs sm:text-sm px-6 py-3 font-extrabold shadow-lg transition transform hover:scale-105">
            Submit a Prompt
          </button>
          <button onclick="navigateTo('search')" class="px-5 py-3 rounded-xl border border-white/30 text-white font-bold text-xs sm:text-sm hover:bg-white/10 transition">
            Explore Library
          </button>
        </div>
      </div>
    </section>`;

if (indexHtml.includes(ctaSection)) {
  indexHtml = indexHtml.replace(ctaSection, '');
  // Insert CTA banner inside view-home right before its closing </div>
  const bottomStatsClosing = `      <!-- BOTTOM STATS BANNER -->
      <section class="py-10 bg-white border-t border-slate-200/80">
        <div class="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div id="bottom-stats-banner-container" class="grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
            <!-- Dynamically populated by app.ts -->
          </div>
        </div>
      </section>

    </div>`;

  const withCtaInHome = `      <!-- BOTTOM STATS BANNER -->
      <section class="py-10 bg-white border-t border-slate-200/80">
        <div class="max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8">
          <div id="bottom-stats-banner-container" class="grid grid-cols-2 md:grid-cols-4 gap-6 text-center md:text-left">
            <!-- Dynamically populated by app.ts -->
          </div>
        </div>
      </section>

${ctaSection}
    </div>`;

  indexHtml = indexHtml.replace(bottomStatsClosing, withCtaInHome);
  console.log('Moved CTA Section banner inside view-home in index.html');
}

fs.writeFileSync('index.html', indexHtml, 'utf8');

// =============================================================================
// 2. UPDATE src/app.ts (Images jumping fix, PromptMitra sanitization, static pages)
// =============================================================================
let appContent = fs.readFileSync('src/app.ts', 'utf8').replace(/\r\n/g, '\n');

// Image card aspect ratio and remove opacity-0 to stop jumping/disappearing
const oldCardImgSnippet = `<div class="relative w-full h-56 sm:h-64 overflow-hidden bg-[#f4f7f5] border-b border-[#dde8df] group/img">
          <img src="\${imgUrl}" alt="\${p.title}" 
               class="w-full h-full object-cover object-center block group-hover/img:scale-105 transition-transform duration-500 opacity-0" 
               loading="lazy" 
               onload="this.classList.remove('opacity-0');"
               onerror="this.src='https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80'; this.classList.remove('opacity-0');" />`;

const newCardImgSnippet = `<div class="relative w-full aspect-[4/3] sm:h-64 overflow-hidden bg-[#eef3f0] border-b border-[#dde8df] group/img">
          <img src="\${imgUrl}" alt="\${p.title}" 
               class="w-full h-full object-cover object-center block group-hover/img:scale-105 transition-transform duration-500" 
               loading="lazy" 
               onerror="if(this.src!=='https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80') this.src='https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80';" />`;

if (appContent.includes(oldCardImgSnippet)) {
  appContent = appContent.replace(oldCardImgSnippet, newCardImgSnippet);
  console.log('Fixed card image jumping and opacity-0 in src/app.ts');
}

// In loadDocs / static pages: sanitize PromptMitra, PromptVerse, and ensure rich fallback
const oldStaticPageLogic = `    // Inject fetched page content or use default values if pages are not found or empty
    const pageKeys: Array<'about' | 'privacy' | 'terms' | 'cookies'> = ['about', 'privacy', 'terms', 'cookies'];
    pageKeys.forEach(key => {
      const el = document.getElementById(\`\${key}-content-area\`);
      if (el) {
        const found = pages.find(p => p.id === key);
        const title = found ? found.title : legalDefaults[key].title;
        const html = found ? sanitizeHtml(found.contentHTML) : legalDefaults[key].contentHTML;
        el.innerHTML = \`<h1 class="text-2xl font-bold text-slate-900 mb-2">\${title}</h1><div class="prose max-w-none text-slate-600">\${html}</div>\`;
      }
    });`;

const newStaticPageLogic = `    // Inject fetched page content or use default values if pages are not found, empty, or outdated
    const pageKeys: Array<'about' | 'privacy' | 'terms' | 'cookies'> = ['about', 'privacy', 'terms', 'cookies'];
    pageKeys.forEach(key => {
      const el = document.getElementById(\`\${key}-content-area\`);
      if (el) {
        const found = pages.find(p => p.id === key);
        let rawHtml = found?.contentHTML ? found.contentHTML : '';
        // Automatically sanitize and replace any legacy brand names like PromptMitra or PromptVerse
        rawHtml = rawHtml
          .replace(/PromptMitra/gi, 'PromptsOne')
          .replace(/Prompt\\s+Mitra/gi, 'PromptsOne')
          .replace(/PromptVerse/gi, 'PromptsOne')
          .replace(/Prompt\\s+Verse/gi, 'PromptsOne');

        // If the database document is a tiny placeholder (e.g. "<p>About PromptVerse details go here...</p>"), use our rich legal default
        const isPlaceholder = !rawHtml || rawHtml.length < 80 || rawHtml.includes('details go here') || rawHtml.includes('go here...');
        const finalTitle = (found && !found.title.includes('Mitra')) ? found.title : legalDefaults[key].title;
        const finalHtml = isPlaceholder ? legalDefaults[key].contentHTML : sanitizeHtml(rawHtml);

        el.innerHTML = \`
          <div class="space-y-4">
            <div class="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">PromptsOne Legal & Resources</span>
                <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">\${finalTitle}</h1>
              </div>
              <button onclick="navigateTo('home')" class="btn by text-xs flex items-center gap-1.5">
                <i data-lucide="home" class="w-3.5 h-3.5"></i> Back to Home
              </button>
            </div>
            <div class="prose blog-content max-w-none text-slate-700 leading-relaxed pt-2">
              \${finalHtml}
            </div>
          </div>
        \`;
      }
    });`;

if (appContent.includes(oldStaticPageLogic)) {
  appContent = appContent.replace(oldStaticPageLogic, newStaticPageLogic);
  console.log('Updated static page loading and PromptMitra sanitization in src/app.ts');
}

fs.writeFileSync('src/app.ts', appContent, 'utf8');

// =============================================================================
// 3. UPDATE src/admin.ts (Advertisements and Seasonal Campaigns resilient queries)
// =============================================================================
let adminContent = fs.readFileSync('src/admin.ts', 'utf8').replace(/\r\n/g, '\n');

// A. Advertisements table query without requiring composite index
const oldAdminAdsQuery = `    const snap = await getDocs(query(collection(db, 'sponsoredAds'), orderBy('createdAt', 'desc')));`;
const newAdminAdsQuery = `    // Query without requiring compound composite index
    const snap = await getDocs(collection(db, 'sponsoredAds'));`;

if (adminContent.includes(oldAdminAdsQuery)) {
  adminContent = adminContent.replace(oldAdminAdsQuery, newAdminAdsQuery);
  console.log('Updated admin sponsoredAds query in src/admin.ts');
}

// B. Sort ads list in memory by createdAt
const oldAdsListMap = `    const adsList = snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as any));
    const now = new Date();`;

const newAdsListMap = `    const adsList = snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as any));
    adsList.sort((a, b) => {
      const at = a.createdAt?.seconds || 0;
      const bt = b.createdAt?.seconds || 0;
      return bt - at;
    });
    const now = new Date();`;

if (adminContent.includes(oldAdsListMap)) {
  adminContent = adminContent.replace(oldAdsListMap, newAdsListMap);
  console.log('Added in-memory sort for admin ads list in src/admin.ts');
}

// C. Seasonal campaigns query resilient in-memory sort
const oldAdminSeasonalQuery = `    const snap = await getDocs(query(collection(db, 'seasonalCampaigns'), orderBy('order', 'asc')));`;
const newAdminSeasonalQuery = `    // Query without requiring orderBy index
    const snap = await getDocs(collection(db, 'seasonalCampaigns'));`;

if (adminContent.includes(oldAdminSeasonalQuery)) {
  adminContent = adminContent.replace(oldAdminSeasonalQuery, newAdminSeasonalQuery);
  console.log('Updated admin seasonalCampaigns query in src/admin.ts');
}

// D. Sort seasonal campaigns in memory
const oldScListMap = `    const campaigns = snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as any));
    const now = new Date();`;

const newScListMap = `    const campaigns = snap.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as any));
    campaigns.sort((a, b) => (a.order ?? 10) - (b.order ?? 10));
    const now = new Date();`;

if (adminContent.includes(oldScListMap)) {
  adminContent = adminContent.replace(oldScListMap, newScListMap);
  console.log('Added in-memory sort for admin seasonal campaigns in src/admin.ts');
}

fs.writeFileSync('src/admin.ts', adminContent, 'utf8');
console.log('All updates written successfully!');
