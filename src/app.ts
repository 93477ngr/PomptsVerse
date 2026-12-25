import { 
  auth, 
  db, 
  googleProvider, 
  handleFirestoreError, 
  OperationType, 
  syncUserDoc, 
  getUserRole, 
  uploadToCloudinary,
  optimizeCloudinaryUrl,
  testConnection,
  type CloudinaryPreset
} from './firebase';
import { buildCloudinaryUrl, resolveCloudinaryPreset } from '../shared/cloudinaryUrl.mjs';
import { 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  updateProfile,
  signOut as firebaseSignOut, 
  onAuthStateChanged,
  User 
} from 'firebase/auth';
import { 
  collection, 
  doc, 
  getDoc,
  getDocs, 
  getCountFromServer,
  addDoc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  serverTimestamp, 
  increment, 
  writeBatch,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  QueryDocumentSnapshot,
  DocumentData
} from 'firebase/firestore';
import {
  initAdsSystem,
  injectFeedAds,
  renderDetailPageAds,
  renderSearchAds,
  setupAdObservers
} from './ads';
import { sanitizeHtml, escapeHtml } from './utils/dom';
import { initInAppBrowserHandler } from './utils/inAppBrowser';
import {
  CONFIG_CACHE_TTL_MS,
  PROMPTS_CACHE_TTL_MS,
  USER_CACHE_TTL_MS,
  getCachedData,
  setCachedData,
  removeCachedData,
  invalidateAllFeedCaches
} from './utils/firestoreCache';

// Lucide type helper
declare const lucide: { createIcons: () => void };

// =============================================================================
// DATA INTERFACES
// =============================================================================
export interface PromptItem {
  id: string;
  slug?: string;
  title: string;
  tool: string;
  category: string;
  image: string;
  images?: string[];         // Support for multiple example images/variations
  prompt: string;
  negative?: string;
  views: number;
  likes: number;
  downloads: number;
  copyCount?: number;        // Track copy events separately from downloads
  chatgptClicks?: number;    // Track Try in ChatGPT button clicks
  geminiClicks?: number;     // Track Try in Gemini button clicks
  creator: string;
  creatorId?: string;
  featured: boolean;
  trending: boolean;
  status: 'approved' | 'pending' | 'rejected';
  subcategory?: string;
  rankScore?: number;        // Precomputed server-side score (written on save)
  baseScore?: number;        // Precomputed base popularity score
  seasonalTags?: string[];   // e.g. ['ganesh','festival','diwali']
  tags?: string[];           // General hashtags
  createdAt?: any;
  updatedAt?: any;
  _score?: number;           // Runtime computed score (never persisted to Firestore)
}

export interface CategoryItem {
  id: string;
  name: string;
  icon: string;
  count: number;
  promptCount?: number;
  slug?: string;
  order?: number;
  isActive?: boolean;
  status?: string;
  image?: string;
  description?: string;
}


// =============================================================================
// APP STATE
// =============================================================================

// Instant cached startup data from localStorage (Zero-flash cold load)
let cachedInitialPrompts: PromptItem[] = [];
try {
  const rawP = localStorage.getItem('promptsone_cached_prompts');
  if (rawP) {
    const parsed = JSON.parse(rawP);
    if (Array.isArray(parsed) && parsed.length > 0) cachedInitialPrompts = parsed;
  }
} catch (_) {}

let cachedInitialCategories: CategoryItem[] = [];
try {
  const rawC = localStorage.getItem('promptsone_cached_categories');
  if (rawC) {
    const parsed = JSON.parse(rawC);
    if (Array.isArray(parsed) && parsed.length > 0) cachedInitialCategories = parsed;
  }
} catch (_) {}

let cachedInitialSubcategories: any[] = [];
try {
  const rawS = localStorage.getItem('promptsone_cached_subcategories');
  if (rawS) {
    const parsed = JSON.parse(rawS);
    if (Array.isArray(parsed) && parsed.length > 0) cachedInitialSubcategories = parsed;
  }
} catch (_) {}

// Home page cache — approved prompts only, paginated from Firestore
let prompts: PromptItem[] = cachedInitialPrompts;
let adminAllPrompts: PromptItem[] = [];

const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'cat-couple-prompts', name: 'Couple Prompts', slug: 'couple-prompts', icon: 'Heart', count: 67, order: 1, isActive: true },
  { id: 'cat-boys-prompts', name: 'Boys Prompts', slug: 'boys-prompts', icon: 'user', count: 26, order: 2, isActive: true },
  { id: 'cat-girls-prompts', name: 'Girls Prompts', slug: 'girls-prompts', icon: 'user-round', count: 41, order: 3, isActive: true },
  { id: 'cat-anime', name: 'Anime', slug: 'anime', icon: 'Sparkles', count: 51, order: 4, isActive: true },
  { id: 'cat-festivals', name: 'Festivals', slug: 'festivals', icon: 'flame', count: 14, order: 5, isActive: true },
  { id: 'cat-kids', name: 'Kids', slug: 'kids', icon: 'baby', count: 1, order: 6, isActive: true }
];

const DEFAULT_SUBCATEGORIES: any[] = [
  { id: 'subcat-couple-romantic', name: 'Romantic Poses', slug: 'romantic-poses', parentCategory: 'Couple Prompts', parentName: 'Couple Prompts', icon: 'sparkles', order: 1, isActive: true },
  { id: 'subcat-boys-solo', name: 'Solo Portrait', slug: 'solo-portrait', parentCategory: 'Boys Prompts', parentName: 'Boys Prompts', icon: 'user', order: 1, isActive: true },
  { id: 'subcat-boys-street', name: 'Street Style', slug: 'street-style', parentCategory: 'Boys Prompts', parentName: 'Boys Prompts', icon: 'camera', order: 2, isActive: true },
  { id: 'subcat-anime-boy', name: 'Anime Boy', slug: 'anime-boy', parentCategory: 'Anime', parentName: 'Anime', icon: 'smile', order: 1, isActive: true },
  { id: 'subcat-anime-girl', name: 'Anime Girl', slug: 'anime-girl', parentCategory: 'Anime', parentName: 'Anime', icon: 'sparkles', order: 2, isActive: true },
  { id: 'subcat-fest-diwali', name: 'Diwali', slug: 'diwali', parentCategory: 'Festivals', parentName: 'Festivals', icon: 'flame', order: 1, isActive: true },
  { id: 'subcat-fest-holi', name: 'Holi', slug: 'holi', parentCategory: 'Festivals', parentName: 'Festivals', icon: 'palette', order: 2, isActive: true },
  { id: 'subcat-photo-cinematic', name: 'Cinematic', slug: 'cinematic', parentCategory: 'Photography', parentName: 'Photography', icon: 'clapperboard', order: 1, isActive: true }
];

let categories: CategoryItem[] = cachedInitialCategories.length > 0 ? cachedInitialCategories : [...DEFAULT_CATEGORIES];
let subcategories: any[] = cachedInitialSubcategories.length > 0 ? cachedInitialSubcategories : [...DEFAULT_SUBCATEGORIES];
let liveAITools: any[] = [];
let currentCategoryFilter: string | null = null;
let currentSubcategoryFilter: string | null = null;
let bookmarks: string[] = [];
let userLikes: string[] = [];
let currentSelectedPrompt: PromptItem | null = null;
let isHeroPromptExpanded = false;
let isDetailPromptExpanded = false;
let activeView = 'home';
let currentUser: User | null = null;
let currentUserRole: 'admin' | 'user' = 'user';
const ADMIN_EMAILS = [
  'gangareddynaredla24925@gmail.com',
  'localride369@gmail.com'
];
let isAuthLoading = true;
let unsubscribeBookmarks: (() => void) | null = null;
let unsubscribeLikes: (() => void) | null = null;
let unsubscribeInitialPrompts: (() => void) | null = null;
let unsubscribeTrendingPrompts: (() => void) | null = null;

let homeFeedLoaded = false;
let currentFeedScopeKey = '';
let cachedSiteSettingsData: any = null;
let siteConfigsLoaded = false;
let categoriesLoadedFromCloud = false;
let subcategoriesLoadedFromCloud = false;
let aiToolsLoadedFromCloud = false;
let initialPromptsLoadInFlight: Promise<void> | null = null;

function isVisibleContainer(id: string): boolean {
  if (typeof document === 'undefined') return false;
  const el = document.getElementById(id);
  if (!el) return false;
  return !el.closest('[aria-hidden="true"], .hidden');
}

function serializePromptForCache(p: PromptItem): PromptItem {
  const { _score, createdAt, updatedAt, ...rest } = p as any;
  return {
    ...rest,
    createdAt: createdAt?.seconds ? { seconds: createdAt.seconds } : (createdAt ?? null),
    updatedAt: updatedAt?.seconds ? { seconds: updatedAt.seconds } : (updatedAt ?? null)
  };
}

function mergePromptsIntoPool(newItems: PromptItem[]): void {
  if (!newItems.length) return;
  const map = new Map<string, PromptItem>();
  prompts.forEach(p => map.set(p.id, p));
  newItems.forEach(p => map.set(p.id, p));
  prompts = Array.from(map.values());
  try {
    setCachedData('promptsone_cached_prompts', prompts.slice(0, 60).map(serializePromptForCache));
  } catch (_) {}
}

// Pagination state
let lastVisibleDoc: QueryDocumentSnapshot<DocumentData> | null = null;
let isLoadingMore = false;
let hasMorePrompts = true;
let isInitialLoading = cachedInitialPrompts.length === 0;
let currentSortType = 'popular'; // 'popular' | 'newest' | 'likes' | 'trending'
let activeTrendingHashtags: string[] = [
  '#AIPrompts', '#ChatGPT', '#PromptEngineering', '#MidjourneyPrompt',
  '#GenerativeAI', '#FluxAI', '#AICreators', '#PromptOfTheDay'
];
let currentToolFilter = 'all';   // 'all' | tool name
let currentEventTheme = 'ai_core';
let cachedStatsConfig: any = {};
let liveJitterInterval: any = null;
let currentLiveBase = 128;

async function incrementCopiedTodayCounter() {
  // #stats-counter-bar is disabled on public UI; skip redundant Spark write.
  return;
}

function renderRealtimeStatsBar(_statsConfig: any = cachedStatsConfig) {
  if (liveJitterInterval) {
    clearInterval(liveJitterInterval);
    liveJitterInterval = null;
  }
  const bar = document.getElementById('stats-counter-bar');
  if (bar) {
    bar.style.display = 'none';
    bar.innerHTML = '';
  }
}

const EVENT_THEMES: Record<string, { bgClass: string; badge: string; chips: Array<{ text: string; query: string }> }> = {
  ai_core: {
    bgClass: 'bg-[#f8fafc] text-slate-800',
    badge: '⚡ AI Core',
    chips: [
      { text: 'ChatGPT', query: 'chatgpt' },
      { text: 'Midjourney', query: 'midjourney' },
      { text: 'Claude', query: 'claude' }
    ]
  },
  ganesh: {
    bgClass: 'bg-amber-50/50',
    badge: '🌸 Ganesh Chaturthi Special',
    chips: [
      { text: 'Ganesha', query: 'ganesha' },
      { text: 'Festival', query: 'festival' },
      { text: 'Indian', query: 'indian' }
    ]
  },
  diwali: {
    bgClass: 'bg-orange-50/50',
    badge: '🪔 Diwali Festival of Lights',
    chips: [
      { text: 'Diya', query: 'diya' },
      { text: 'Diwali', query: 'diwali' },
      { text: 'Festival', query: 'festival' }
    ]
  },
  christmas: {
    bgClass: 'bg-red-50/50',
    badge: '🎄 Merry Christmas',
    chips: [
      { text: 'Christmas', query: 'christmas' },
      { text: 'Santa', query: 'santa' },
      { text: 'Winter', query: 'winter' }
    ]
  },
  newyear: {
    bgClass: 'bg-indigo-950 text-white',
    badge: '✨ Happy New Year',
    chips: [
      { text: 'New Year', query: 'new year' },
      { text: 'Resolution', query: 'resolution' }
    ]
  },
  valentine: {
    bgClass: 'bg-rose-50/50',
    badge: "💖 Valentine's Day Special",
    chips: [
      { text: 'Love', query: 'love' },
      { text: 'Valentine', query: 'valentine' },
      { text: 'Gift', query: 'gift' }
    ]
  },
  holi: {
    bgClass: 'bg-yellow-50/50',
    badge: '🎨 Holi Festival of Colors',
    chips: [
      { text: 'Colors', query: 'colors' },
      { text: 'Holi', query: 'holi' }
    ]
  },
  eid: {
    bgClass: 'bg-emerald-50/50',
    badge: '🌙 Eid Mubarak',
    chips: [
      { text: 'Eid', query: 'eid' },
      { text: 'Festival', query: 'festival' }
    ]
  },
  raksha: {
    bgClass: 'bg-pink-50/50',
    badge: '🎀 Raksha Bandhan',
    chips: [
      { text: 'Rakhi', query: 'rakhi' },
      { text: 'Sibling', query: 'sibling' }
    ]
  },
  halloween: {
    bgClass: 'bg-orange-950 text-white',
    badge: '🎃 Spooky Halloween',
    chips: [
      { text: 'Spooky', query: 'spooky' },
      { text: 'Halloween', query: 'halloween' }
    ]
  }
};

const HOME_PAGE_LIMIT = 20;
const LOAD_MORE_LIMIT = 16;


// =============================================================================
// RANKING ENGINE — Deterministic, Canonical, No Random
// =============================================================================

// Compute Instagram-style popularity score (written to Firestore as rankScore on interactions/saves)
function computeBaseScore(p: Partial<PromptItem>): number {
  let score = 0;
  score += (p.views || 0) * 0.25;
  score += (p.likes || 0) * 4.0;
  score += (p.downloads || 0) * 3.5;
  score += (p.copyCount || 0) * 3.0;
  score += ((p.chatgptClicks || 0) + (p.geminiClicks || 0)) * 2.5;
  if (p.featured) score += 250;
  if (p.trending) score += 120;
  return Math.round(score);
}

/**
 * Full deterministic Instagram-style engagement + velocity ranking score.
 * Combines:
 *   1. High-intent engagement signals (likes, copies, downloads, AI clicks, views)
 *   2. Engagement-rate velocity boost (high likes/copies per view push rising posts up fast)
 *   3. Freshness launch boost (72h organic discovery + gradual decay)
 *   4. Editorial boosts: featured (+250), trending (+120 / +150 in trending mode)
 *   5. Search relevance (8 tiers)
 */
function computeRankScore(p: PromptItem, queryStr = '', trendingMode = false): number {
  let score = 0;

  // 1. Engagement score (likes + copies + downloads + AI clicks + views)
  const views = p.views || 0;
  const likes = p.likes || 0;
  const downloads = p.downloads || 0;
  const copies = p.copyCount || 0;
  const aiClicks = (p.chatgptClicks || 0) + (p.geminiClicks || 0);

  const rawEngagement =
    views * 0.25
    + likes * 4.0
    + downloads * 3.5
    + copies * 3.0
    + aiClicks * 2.5;

  // Blend precomputed server score lightly if present
  if (p.rankScore && p.rankScore > 0) {
    score += Math.max(rawEngagement, p.rankScore) * 0.45 + rawEngagement * 0.55;
  } else {
    score += rawEngagement;
  }

  // 2. Engagement-rate velocity bonus (surfaces viral prompts with high interaction ratio)
  const weightedActions = likes * 3 + copies * 2 + downloads * 2 + aiClicks * 1.5;
  if (views >= 5 && weightedActions > 0) {
    const engagementRate = Math.min(1.5, weightedActions / Math.max(views, 15));
    score += engagementRate * (trendingMode ? 180 : 120);
  }

  // 3. Recency decay + fresh launch window (Instagram-style organic momentum)
  let recencyMultiplier = 1.0;
  if (p.createdAt?.seconds) {
    const nowSeconds = Date.now() / 1000;
    const daysOld = Math.max(0, (nowSeconds - p.createdAt.seconds) / 86400);
    recencyMultiplier = trendingMode
      ? 0.45 + 0.55 * Math.exp(-0.07 * daysOld)
      : 0.60 + 0.40 * Math.exp(-0.03 * daysOld);
    if (daysOld <= 3) {
      score += trendingMode ? 65 : 40;
    }
  }
  score *= recencyMultiplier;

  // 4. Editorial boosts (admin-curated picks still stand out)
  if (p.featured) score += trendingMode ? 120 : 250;
  if (p.trending) score += trendingMode ? 150 : 120;

  // 5. Seasonal theme alignment — no hardcoded themes; Firestore-driven only (ranking boost removed)

  // 6. Search relevance — tiered priority scoring
  if (queryStr) {
    const q = queryStr.toLowerCase().trim();
    const titleLow   = p.title.toLowerCase();
    const catLow     = p.category.toLowerCase();
    const toolLow    = p.tool.toLowerCase();
    const textLow    = p.prompt.toLowerCase();
    const tagsLow    = [...(p.tags || []), ...(p.seasonalTags || [])].join(' ').toLowerCase();

    if (titleLow === q)              score += 500; // Exact title match (highest priority)
    else if (titleLow.startsWith(q)) score += 350; // Title starts with query
    else if (titleLow.includes(q))   score += 200; // Title contains query

    if (catLow.includes(q))   score += 150; // Category match
    if (toolLow.includes(q))  score += 100; // AI tool match
    if (tagsLow.includes(q))  score += 75;  // Tag / seasonal tag match
    if (textLow.includes(q))  score += 50;  // Prompt body match (lowest priority)
  }

  return score;
}

// =============================================================================
// HELPERS
// =============================================================================

function formatNumber(n: number): string {
  if (!n || n === 0) return '0';
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

export function generateSlug(text: string): string {
  if (!text) return '';
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function findPromptById(idOrSlug: string): PromptItem | undefined {
  if (!idOrSlug) return undefined;
  const target = idOrSlug.toLowerCase().trim();
  return prompts.find(p => p.id === idOrSlug || (p.slug && p.slug.toLowerCase() === target)) ||
         adminAllPrompts.find(p => p.id === idOrSlug || (p.slug && p.slug.toLowerCase() === target));
}

// Deduplicate an array of prompts by id
function dedupePrompts(arr: PromptItem[]): PromptItem[] {
  const seen = new Set<string>();
  return arr.filter(p => {
    if (seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
}

function renderHeroVisualPanels(_items: PromptItem[]) {
  const leftPanel = document.getElementById('hero-left-panel');
  const rightPanel = document.getElementById('hero-right-panel');
  if (leftPanel) leftPanel.innerHTML = '';
  if (rightPanel) rightPanel.innerHTML = '';
}

function renderLiveAITrendsTicker(items: PromptItem[]) {
  const container = document.getElementById('live-ai-trends-ticker');
  if (!container) return;
  const approved = items.filter(p => p.status === 'approved' && p.trending).slice(0, 6);
  const displayItems = approved.length > 0 ? approved : items.filter(p => p.status === 'approved').slice(0, 6);

  if (displayItems.length === 0) {
    container.innerHTML = `
      <span class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-extrabold uppercase tracking-wider text-[10px] flex items-center gap-1 shrink-0">
        🔥 Live AI Trends
      </span>
      <span class="text-slate-400 text-[10px] font-medium ml-2">No active trends</span>
    `;
    return;
  }

  container.innerHTML = `
    <span class="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-extrabold uppercase tracking-wider text-[10px] flex items-center gap-1 shrink-0">
      🔥 Live AI Trends
    </span>
    ${displayItems.map((p, idx) => `
      ${idx > 0 ? '<span class="text-slate-700 font-medium">•</span>' : ''}
      <button onclick="quickSearch('${p.title.replace(/'/g, "\\'")}')" class="hover:text-amber-300 transition flex items-center gap-1 font-semibold text-slate-200 text-xs">${p.title}</button>
    `).join('')}
  `;
}

// =============================================================================
// LOADING SKELETONS
// =============================================================================

function renderLoadingSkeleton(container: HTMLElement | null, count: number) {
  if (!container) return;
  container.innerHTML = Array(count).fill(0).map(() => `
    <div class="bg-white rounded-2xl border border-slate-200/90 shadow-card overflow-hidden animate-pulse flex flex-col">
      <div class="h-48 bg-gradient-to-br from-slate-100 to-slate-200"></div>
      <div class="p-3.5 space-y-2 flex-1">
        <div class="h-3 bg-slate-200 rounded-lg w-3/4"></div>
        <div class="h-2 bg-slate-100 rounded w-full"></div>
        <div class="h-2 bg-slate-100 rounded w-5/6"></div>
      </div>
      <div class="px-3.5 pb-3.5 pt-2 flex items-center justify-between border-t border-slate-100">
        <div class="h-2 bg-slate-100 rounded w-1/4"></div>
        <div class="h-6 bg-blue-50 rounded-lg w-14"></div>
      </div>
    </div>
  `).join('');
}

function renderTrendingSkeletons(container: HTMLElement | null, count: number) {
  if (!container) return;
  container.innerHTML = Array(count).fill(0).map(() => `
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-card overflow-hidden animate-pulse">
      <div class="h-40 bg-gradient-to-br from-slate-100 to-slate-200"></div>
      <div class="p-3.5 space-y-2">
        <div class="h-3 bg-slate-200 rounded w-3/4"></div>
        <div class="flex items-center justify-between pt-1 border-t border-slate-100 mt-1">
          <div class="h-2 bg-slate-100 rounded w-12"></div>
          <div class="h-2 bg-slate-100 rounded w-12"></div>
        </div>
      </div>
    </div>
  `).join('');
}

// =============================================================================
// EMPTY STATE
// =============================================================================

function renderEmptyState(
  container: HTMLElement | null,
  message: string,
  subtext = 'Try different keywords or browse all categories'
) {
  if (!container) return;
  container.innerHTML = `
    <div class="col-span-full text-center py-16 space-y-4">
      <div class="w-16 h-16 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center">
        <i data-lucide="search-x" class="w-8 h-8 text-slate-300"></i>
      </div>
      <div>
        <h3 class="font-bold text-slate-700 text-sm">${message}</h3>
        <p class="text-xs text-slate-400 mt-1">${subtext}</p>
      </div>
      <button onclick="resetSearchFilters(); navigateTo('home');"
        class="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition">
        <i data-lucide="home" class="w-3.5 h-3.5"></i> Browse All Prompts
      </button>
    </div>
  `;
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// CENTRALIZED SEO / HEAD MANAGEMENT
// =============================================================================

export interface PageSEOMeta {
  title: string;
  description: string;
  canonicalUrl: string;
  image?: string;
  ogType?: string;
  keywords?: string;
}

export function updatePageSEO(meta: PageSEOMeta) {
  if (typeof document === 'undefined') return;

  // 1. Dynamic Unique <title>
  if (meta.title) {
    document.title = meta.title;
  }

  // 2. Strict Self-Referencing Canonical URL
  if (meta.canonicalUrl) {
    let canonicalEl = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
    if (!canonicalEl) {
      canonicalEl = document.createElement('link');
      canonicalEl.rel = 'canonical';
      canonicalEl.id = 'canonical-url';
      document.head.appendChild(canonicalEl);
    }
    canonicalEl.href = meta.canonicalUrl;
  }

  // 3. Unique <meta name="description">
  if (meta.description) {
    let descEl = document.querySelector("meta[name='description']");
    if (!descEl) {
      descEl = document.createElement('meta');
      descEl.setAttribute('name', 'description');
      document.head.appendChild(descEl);
    }
    descEl.setAttribute('content', meta.description);
  }

  // 4. Meta Keywords
  if (meta.keywords) {
    let keyEl = document.querySelector("meta[name='keywords']");
    if (!keyEl) {
      keyEl = document.createElement('meta');
      keyEl.setAttribute('name', 'keywords');
      document.head.appendChild(keyEl);
    }
    keyEl.setAttribute('content', meta.keywords);
  }

  // 5. Open Graph Meta Tags
  const setProp = (prop: string, val: string) => {
    let el = document.querySelector(`meta[property='${prop}']`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('property', prop);
      document.head.appendChild(el);
    }
    el.setAttribute('content', val);
  };

  setProp('og:title', meta.title);
  setProp('og:description', meta.description);
  setProp('og:url', meta.canonicalUrl);
  setProp('og:type', meta.ogType || 'website');
  if (meta.image) {
    setProp('og:image', meta.image);
  }

  // 6. Twitter Card Meta Tags
  const setMeta = (name: string, val: string) => {
    let el = document.querySelector(`meta[name='${name}']`);
    if (!el) {
      el = document.createElement('meta');
      el.setAttribute('name', name);
      document.head.appendChild(el);
    }
    el.setAttribute('content', val);
  };

  setMeta('twitter:title', meta.title);
  setMeta('twitter:description', meta.description);
  setMeta('twitter:url', meta.canonicalUrl);
  if (meta.image) {
    setMeta('twitter:image', meta.image);
    setMeta('twitter:card', 'summary_large_image');
  }
}

// Dynamic site configuration from Firestore (cached 30 min in localStorage; zero onSnapshot listeners)
function applySiteSettingsData(data: any) {
  if (!data) return;
  cachedSiteSettingsData = data;

  const brandNameEl = document.getElementById('site-brand-name');
  if (brandNameEl && data.brandName) {
    brandNameEl.textContent = data.brandName;
  }
  const footerBrandNameEl = document.getElementById('footer-brand-name');
  if (footerBrandNameEl && data.brandName) {
    footerBrandNameEl.textContent = data.brandName;
  }

  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const isHomePage = cleanPath === '/' || cleanPath === '/index.html';

  if (isHomePage) {
    const homeTitle = data.seoTitle || (data.brandName ? (data.brandName + ' — Free AI Prompts & Reference Images') : 'Free AI Prompts & Reference Images for ChatGPT, Gemini & More – PromptsOne');
    const homeDesc = data.metaDescription || 'Explore free AI prompts and reference images on PromptsOne. Upload your photo to recreate trending AI styles, or copy ready-to-use prompts for ChatGPT, Gemini & more.';
    const canonicalVal = data.canonicalUrl || 'https://promptsone.com/';
    const absoluteLogo = 'https://promptsone.com/logo.png';
    const finalOgImg = data.ogImage || (data.logoUrl && data.logoUrl.startsWith('http') ? data.logoUrl : absoluteLogo);

    updatePageSEO({
      title: homeTitle,
      description: homeDesc,
      canonicalUrl: canonicalVal,
      image: finalOgImg
    });

    const helpers = {
      setProperty: (prop: string, val: string) => {
        let el = document.querySelector(`meta[property='${prop}']`);
        if (!el && val) {
          el = document.createElement('meta');
          el.setAttribute('property', prop);
          document.head.appendChild(el);
        }
        if (el) { if (val) el.setAttribute('content', val); else el.remove(); }
      }
    };
    const cleanBrand = (data.ogSiteName || data.brandName || 'PromptsOne').replace(/PromptVerse/gi, 'PromptsOne');
    helpers.setProperty('og:site_name', cleanBrand);
  }

  const setGlobalMeta = (name: string, val: string) => {
    let el = document.querySelector(`meta[name='${name}']`);
    if (!el && val) {
      el = document.createElement('meta');
      el.setAttribute('name', name);
      document.head.appendChild(el);
    }
    if (el) { if (val) el.setAttribute('content', val); else el.remove(); }
  };

  if (data.googleVerification) setGlobalMeta('google-site-verification', data.googleVerification);
  if (data.bingVerification) setGlobalMeta('msvalidate.01', data.bingVerification);
  if (data.robotsDirective && !['404', 'search', 'dashboard'].includes(activeView)) {
    setGlobalMeta('robots', data.robotsDirective);
  }
  if (data.author) setGlobalMeta('author', data.author);
  if (data.twitterCreator) {
    setGlobalMeta('twitter:creator', data.twitterCreator);
    setGlobalMeta('twitter:site', data.twitterCreator);
  }

  if (Array.isArray(data.trendingHashtags) && data.trendingHashtags.length > 0) {
    activeTrendingHashtags = [...data.trendingHashtags];
    renderGalleryTagPills();
  }

  if (isHomePage) {
    let script = document.querySelector("script[type='application/ld+json']") as HTMLScriptElement | null;
    if (data.structuredDataOrg) {
      if (!script) {
        script = document.createElement('script');
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = data.structuredDataOrg;
    } else if (script) {
      script.remove();
    }
  }

  let rawLogo = typeof data.logoUrl === 'string' ? data.logoUrl.trim() : '';
  if (rawLogo.startsWith('http://')) rawLogo = rawLogo.replace('http://', 'https://');
  if (rawLogo === 'https://promptsone.com/logo.png') rawLogo = '/logo.png';
  const activeLogoUrl = rawLogo || '/logo.png';
  try {
    localStorage.setItem('promptsone_cached_logo', activeLogoUrl);
  } catch (_) {}

  const siteLogoImg = document.getElementById('site-logo-img') as HTMLImageElement | null;
  const safeLogoSrc = optimizeImageUrl(activeLogoUrl, 'thumb');
  if (siteLogoImg) {
    if (siteLogoImg.getAttribute('src') !== safeLogoSrc) siteLogoImg.src = safeLogoSrc;
  } else {
    const logoContainer = document.getElementById('site-logo-container');
    if (logoContainer) {
      logoContainer.innerHTML = `<img id="site-logo-img" src="${safeLogoSrc}" class="w-10 h-10 object-contain rounded-xl shadow-xs" alt="PromptsOne Logo" width="40" height="40" fetchpriority="high" decoding="async" onerror="this.onerror=null;if(this.getAttribute('src')!=='/logo.png')this.src='/logo.png';" />`;
      logoContainer.className = "w-10 h-10 flex items-center justify-center transition duration-300 group-hover:scale-105";
    }
  }

  const footerLogoImg = document.getElementById('footer-logo-img') as HTMLImageElement | null;
  if (footerLogoImg) {
    if (footerLogoImg.getAttribute('src') !== safeLogoSrc) footerLogoImg.src = safeLogoSrc;
  } else {
    const footerLogoContainer = document.getElementById('footer-logo-container');
    if (footerLogoContainer) {
      footerLogoContainer.innerHTML = `<img id="footer-logo-img" src="${safeLogoSrc}" class="w-9 h-9 object-contain rounded-xl" alt="PromptsOne Logo" width="36" height="36" loading="lazy" decoding="async" onerror="this.onerror=null;if(this.getAttribute('src')!=='/logo.png')this.src='/logo.png';" />`;
      footerLogoContainer.className = "w-9 h-9 flex items-center justify-center transition duration-300 group-hover:scale-105";
    }
  }

  if (data.faviconUrl) {
    let safeFavicon = String(data.faviconUrl).trim();
    if (safeFavicon.startsWith('http://')) safeFavicon = safeFavicon.replace('http://', 'https://');
    let link = document.querySelector("link[rel~='icon']") as HTMLLinkElement;
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }
    link.href = safeFavicon;
  }
}

function applySeoSettingsData(seo: any) {
  if (!seo) return;
  const setMetaHelper = (name: string, val: string) => {
    if (!val) return;
    let el = document.querySelector(`meta[name='${name}']`);
    if (!el) { el = document.createElement('meta'); el.setAttribute('name', name); document.head.appendChild(el); }
    el.setAttribute('content', val);
  };
  const setPropHelper = (prop: string, val: string) => {
    if (!val) return;
    let el = document.querySelector(`meta[property='${prop}']`);
    if (!el) { el = document.createElement('meta'); el.setAttribute('property', prop); document.head.appendChild(el); }
    el.setAttribute('content', val);
  };

  const cleanPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const isHomePage = cleanPath === '/' || cleanPath === '/index.html';
  if (isHomePage) {
    if (seo.seoTitle) document.title = seo.seoTitle;
    if (seo.metaDescription) setMetaHelper('description', seo.metaDescription);
    if (seo.ogTitle) setPropHelper('og:title', seo.ogTitle);
    if (seo.ogDescription) setPropHelper('og:description', seo.ogDescription);
    if (seo.ogImage) setPropHelper('og:image', seo.ogImage);
    if (seo.canonicalUrl) {
      const canonicalEl = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
      if (canonicalEl) canonicalEl.href = seo.canonicalUrl;
    }
    if (seo.structuredDataOrg) {
      let s = document.querySelector("script[type='application/ld+json']") as HTMLScriptElement | null;
      if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; document.head.appendChild(s); }
      s.textContent = seo.structuredDataOrg;
    }
  }

  if (seo.searchKeywords) setMetaHelper('keywords', seo.searchKeywords);
  if (seo.googleVerification) setMetaHelper('google-site-verification', seo.googleVerification);
  if (seo.bingVerification) setMetaHelper('msvalidate.01', seo.bingVerification);
  if (seo.robotsDirective && !['404', 'search', 'dashboard'].includes(activeView)) {
    setMetaHelper('robots', seo.robotsDirective);
  }
  if (seo.author) setMetaHelper('author', seo.author);
  if (Array.isArray(seo.trendingHashtags) && seo.trendingHashtags.length > 0) {
    activeTrendingHashtags = [...seo.trendingHashtags];
    renderGalleryTagPills();
  }
}

function applySeasonalCampaignsData(campaignsList: any[]) {
  const bannerSec = document.getElementById('festive-special-banner-section');
  const chipsEl = document.getElementById('hero-popular-chips');
  const chipsWrapper = document.getElementById('hero-popular-chips-wrapper');
  const now = new Date();

  let activeCampaign: any = null;
  for (const data of campaignsList || []) {
    if (!data?.active) continue;
    if (data.scheduledStart) {
      const start = data.scheduledStart.seconds ? new Date(data.scheduledStart.seconds * 1000) : new Date(data.scheduledStart);
      if (now < start) continue;
    }
    if (data.scheduledEnd) {
      const end = data.scheduledEnd.seconds ? new Date(data.scheduledEnd.seconds * 1000) : new Date(data.scheduledEnd);
      if (now > end) continue;
    }
    activeCampaign = data;
    break;
  }

  if (bannerSec) {
    if (activeCampaign) {
      bannerSec.innerHTML = `
        <div class="${activeCampaign.bgClass || 'bg-gradient-to-br from-slate-900 to-indigo-950'} rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div class="space-y-2 max-w-2xl relative z-10">
            <span class="px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold uppercase tracking-wider backdrop-blur-md">
              ${activeCampaign.tag || '🎉 Special Campaign'}
            </span>
            <h3 class="text-xl sm:text-2xl font-extrabold leading-snug">
              ${activeCampaign.title || ''}
            </h3>
            <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">
              ${activeCampaign.subtitle || ''}
            </p>
          </div>
          <div class="flex items-center gap-3 shrink-0 relative z-10">
            <button onclick="quickSearch('${(activeCampaign.searchQuery || '').replace(/'/g, "\\'")}')"
              class="px-6 py-3 bg-white hover:bg-slate-50 text-slate-900 font-extrabold text-xs sm:text-sm rounded-xl shadow-lg transition transform hover:scale-105 flex items-center gap-2">
              Explore Collection <i data-lucide="arrow-right" class="w-4 h-4"></i>
            </button>
          </div>
        </div>
      `;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    } else {
      bannerSec.innerHTML = '';
    }
  }

  if (chipsEl && chipsWrapper) {
    if (activeCampaign && Array.isArray(activeCampaign.chips) && activeCampaign.chips.length > 0) {
      chipsWrapper.classList.remove('hidden');
      chipsEl.innerHTML = activeCampaign.chips.map((chip: any) => `
        <button onclick="quickSearch('${(chip.query || chip.text || '').replace(/'/g, "\\'")}')"
          class="px-3 py-1.5 rounded-full bg-white hover:bg-slate-50 text-slate-800 font-medium border border-slate-200/60 transition flex items-center gap-1.5 shadow-sm transform hover:scale-105">
          ${chip.text || chip.query}
        </button>
      `).join('');
    } else {
      chipsEl.innerHTML = '';
      chipsWrapper.classList.add('hidden');
    }
  }
}

function applyContactSettingsData(contactData: any) {
  const defaultSiteEmail = 'promptsone@gmail.com';
  const setEl = (id: string, text: string) => { const el = document.getElementById(id); if (el) el.textContent = text; };
  const iframe = document.getElementById('contact-page-map') as HTMLIFrameElement;
  const mapContainer = document.getElementById('contact-page-map-container');
  const submitBtn = document.getElementById('contact-submit-btn') as HTMLButtonElement;

  let contactEmail = defaultSiteEmail;
  if (contactData) {
    if (contactData.email && contactData.email.trim()) {
      contactEmail = contactData.email.trim();
    }
    if (iframe && mapContainer) {
      if (contactData.googleMapsEmbed && contactData.googleMapsEmbed !== 'about:blank' && contactData.googleMapsEmbed.startsWith('http')) {
        iframe.src = contactData.googleMapsEmbed;
        mapContainer.classList.remove('hidden');
      } else {
        mapContainer.classList.add('hidden');
      }
    }
    if (submitBtn) {
      if (contactData.contactFormEnabled === false) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<i data-lucide="lock" class="w-4 h-4"></i> Form Disabled by Admin`;
        submitBtn.className = 'w-full sm:w-auto px-6 py-3 bg-slate-400 text-white font-extrabold rounded-xl cursor-not-allowed flex items-center justify-center gap-2';
      } else {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `<i data-lucide="send" class="w-4 h-4"></i> Submit Inquiry`;
        submitBtn.className = 'w-full sm:w-auto px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl transition shadow-md shadow-blue-500/25 flex items-center justify-center gap-2';
      }
    }
  }

  setEl('footer-email', contactEmail);
  const footerEmailEl = document.getElementById('footer-email') as HTMLAnchorElement | null;
  if (footerEmailEl && footerEmailEl.tagName === 'A') footerEmailEl.href = `mailto:${contactEmail}`;

  setEl('contact-page-email', contactEmail);
  const contactPageEmailEl = document.getElementById('contact-page-email') as HTMLAnchorElement | null;
  if (contactPageEmailEl && contactPageEmailEl.tagName === 'A') contactPageEmailEl.href = `mailto:${contactEmail}`;

  renderFooterSocialLinks(contactData || {});
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

async function loadSiteConfigs(forceRefresh = false) {
  const CACHE_KEY = 'promptsone_cache_v1_site_configs';
  try {
    if (!forceRefresh) {
      const cached = getCachedData<any>(CACHE_KEY, CONFIG_CACHE_TTL_MS);
      if (cached) {
        siteConfigsLoaded = true;
        if (cached.site) applySiteSettingsData(cached.site);
        if (cached.seo) applySeoSettingsData(cached.seo);
        if (Array.isArray(cached.campaigns)) applySeasonalCampaignsData(cached.campaigns);
        applyContactSettingsData(cached.contact || {});
        return;
      }
    }

    const [siteSnap, seoSnap, contactSnap, campaignsSnap] = await Promise.all([
      getDoc(doc(db, 'settings', 'site')).catch(() => null),
      getDoc(doc(db, 'settings', 'seo')).catch(() => null),
      getDoc(doc(db, 'settings', 'contact')).catch(() => null),
      isVisibleContainer('festive-special-banner-section')
        ? getDocs(query(collection(db, 'seasonalCampaigns'), orderBy('order', 'asc'), limit(6))).catch(() => null)
        : Promise.resolve(null)
    ]);

    const siteData = siteSnap && siteSnap.exists() ? siteSnap.data() : null;
    const seoData = seoSnap && seoSnap.exists() ? seoSnap.data() : null;
    const contactData = contactSnap && contactSnap.exists() ? contactSnap.data() : {};
    const campaignsData = campaignsSnap
      ? campaignsSnap.docs.map(d => {
          const raw = d.data() as any;
          return {
            id: d.id,
            ...raw,
            scheduledStart: raw.scheduledStart?.seconds ? { seconds: raw.scheduledStart.seconds } : (raw.scheduledStart ?? null),
            scheduledEnd: raw.scheduledEnd?.seconds ? { seconds: raw.scheduledEnd.seconds } : (raw.scheduledEnd ?? null)
          };
        })
      : [];

    setCachedData(CACHE_KEY, {
      site: siteData,
      seo: seoData,
      contact: contactData,
      campaigns: campaignsData
    });
    siteConfigsLoaded = true;

    if (siteData) applySiteSettingsData(siteData);
    if (seoData) applySeoSettingsData(seoData);
    if (campaignsSnap) applySeasonalCampaignsData(campaignsData);
    applyContactSettingsData(contactData);
    renderRealtimeStatsBar(cachedStatsConfig);
  } catch (err) {
    console.warn('Error loading site configs:', err);
  }
}

function isValidSocialLink(rawUrl: any): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const url = rawUrl.trim();
  if (!url) return false;

  const lower = url.toLowerCase();
  const dummyPlaceholders = [
    'yourhandle',
    'yourpage',
    'yourchannel',
    '@yourchannel',
    '/username',
    'yourprofile',
    'yourorg',
    'invitecode',
    'example.com'
  ];
  for (const placeholder of dummyPlaceholders) {
    if (lower === placeholder || lower.includes('example.com') || lower.includes('yourhandle')) return false;
  }

  // Accept WhatsApp phone numbers (e.g. +91 9182648101 or 919182648101)
  if (/^\+?[0-9\s-]{7,20}$/.test(url)) return true;
  // Accept standard web URLs
  if (lower.startsWith('http://') || lower.startsWith('https://') || lower.startsWith('wa.me/')) return true;
  // Accept handles / domains if at least 2 chars
  if (url.length >= 2) return true;

  return false;
}

function formatSocialUrl(key: string, rawVal: string): string {
  let val = (rawVal || '').trim();
  if (!val) return '';

  if (key === 'whatsapp') {
    if (val.startsWith('http://') || val.startsWith('https://')) return val;
    const digits = val.replace(/[^0-9]/g, '');
    if (digits) return `https://wa.me/${digits}`;
    return '';
  }

  if (val.startsWith('http://') || val.startsWith('https://')) {
    return val;
  }

  // Remove leading @ if present
  val = val.replace(/^@/, '');

  switch (key) {
    case 'instagram': return `https://instagram.com/${val}`;
    case 'youtube': return `https://youtube.com/@${val}`;
    case 'twitter': return `https://x.com/${val}`;
    case 'facebook': return `https://facebook.com/${val}`;
    case 'telegram': return `https://t.me/${val}`;
    case 'discord': return val.includes('discord.gg') ? `https://${val}` : `https://discord.gg/${val}`;
    case 'linkedin': return val.includes('linkedin.com') ? `https://${val}` : `https://linkedin.com/company/${val}`;
    case 'github': return `https://github.com/${val}`;
    case 'pinterest': return `https://pinterest.com/${val}`;
    default: return `https://${val}`;
  }
}

function renderFooterSocialLinks(data: any) {
  const container = document.getElementById('footer-social-links-container');
  const contactContainer = document.getElementById('contact-page-social-links');

  const platforms = [
    {
      key: 'instagram',
      label: 'Instagram',
      color: 'hover:bg-[#E1306C]',
      svg: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>`
    },
    {
      key: 'facebook',
      label: 'Facebook',
      color: 'hover:bg-[#1877F2]',
      svg: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>`
    },
    {
      key: 'youtube',
      label: 'YouTube',
      color: 'hover:bg-[#FF0000]',
      svg: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>`
    },
    {
      key: 'twitter',
      label: 'Twitter / X',
      color: 'hover:bg-slate-950',
      svg: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>`
    },
    {
      key: 'linkedin',
      label: 'LinkedIn',
      color: 'hover:bg-[#0A66C2]',
      svg: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/></svg>`
    },
    {
      key: 'whatsapp',
      label: 'WhatsApp',
      color: 'hover:bg-[#25D366]',
      svg: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.572-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>`
    },
    {
      key: 'telegram',
      label: 'Telegram',
      color: 'hover:bg-[#229ED9]',
      svg: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.831-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>`
    },
    {
      key: 'discord',
      label: 'Discord',
      color: 'hover:bg-[#5865F2]',
      svg: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/></svg>`
    },
    {
      key: 'github',
      label: 'GitHub',
      color: 'hover:bg-[#333333]',
      svg: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>`
    },
    {
      key: 'pinterest',
      label: 'Pinterest',
      color: 'hover:bg-[#E60023]',
      svg: `<svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 0C5.373 0 0 5.372 0 12c0 5.084 3.163 9.426 7.627 11.174-.105-.949-.2-2.405.042-3.441.218-.937 1.407-5.965 1.407-5.965s-.359-.719-.359-1.782c0-1.668.967-2.914 2.171-2.914 1.023 0 1.518.769 1.518 1.69 0 1.029-.655 2.568-.994 3.995-.283 1.194.599 2.169 1.777 2.169 2.133 0 3.772-2.249 3.772-5.495 0-2.873-2.064-4.882-5.012-4.882-3.414 0-5.418 2.561-5.418 5.207 0 1.031.397 2.138.893 2.738.098.119.112.224.083.345l-.333 1.36c-.053.22-.174.267-.402.161-1.499-.698-2.436-2.889-2.436-4.649 0-3.785 2.75-7.262 7.929-7.262 4.163 0 7.398 2.967 7.398 6.931 0 4.136-2.607 7.464-6.227 7.464-1.216 0-2.359-.631-2.75-1.378l-.748 2.853c-.271 1.043-1.002 2.35-1.492 3.146C9.57 23.812 10.763 24 12 24c6.627 0 12-5.373 12-12 0-6.628-5.373-12-12-12z"/></svg>`
    }
  ];

  let html = '';
  platforms.forEach(p => {
    const rawVal = data ? data[p.key] : null;
    // Strictly show ONLY the platforms configured by admin with a valid value
    if (isValidSocialLink(rawVal)) {
      const url = formatSocialUrl(p.key, rawVal);
      if (url) {
        html += `
          <a href="${url}" target="_blank" rel="noopener noreferrer" 
             class="p-2 bg-slate-800 ${p.color} hover:text-white rounded-xl text-slate-400 transition flex items-center justify-center shadow-xs" 
             aria-label="${p.label}" title="${p.label}">
            ${p.svg}
            <span class="sr-only">${p.label}</span>
          </a>
        `;
      }
    }
  });

  if (container) container.innerHTML = html;
  if (contactContainer) contactContainer.innerHTML = html;

  const socialWrapper = document.getElementById('contact-social-wrapper');
  if (socialWrapper) {
    if (html.trim()) {
      socialWrapper.classList.remove('hidden');
    } else {
      socialWrapper.classList.add('hidden');
    }
  }
}

const DEFAULT_AI_TOOLS = [
  { id: 'tool-chatgpt', name: 'ChatGPT', slug: 'chatgpt', icon: 'bot', color: 'text-emerald-600', websiteUrl: 'https://chatgpt.com', count: '100+ Prompts', order: 1, isActive: true, isFeatured: true, logoUrl: 'https://cdn.worldvectorlogo.com/logos/chatgpt-6.svg' },
  { id: 'tool-midjourney', name: 'Midjourney', slug: 'midjourney', icon: 'compass', color: 'text-indigo-600', websiteUrl: 'https://www.midjourney.com', count: '80+ Prompts', order: 2, isActive: true, isFeatured: true, logoUrl: 'https://cdn.worldvectorlogo.com/logos/midjourney.svg' },
  { id: 'tool-flux', name: 'Flux', slug: 'flux', icon: 'zap', color: 'text-amber-500', websiteUrl: 'https://flux.ai', count: '60+ Prompts', order: 3, isActive: true, isFeatured: true, logoUrl: '' },
  { id: 'tool-gemini', name: 'Gemini', slug: 'gemini', icon: 'sparkles', color: 'text-blue-600', websiteUrl: 'https://gemini.google.com', count: '50+ Prompts', order: 4, isActive: true, isFeatured: true, logoUrl: 'https://www.gstatic.com/lamda/images/gemini_sparkle_v002_d4735304ff6292a690345.svg' },
  { id: 'tool-claude', name: 'Claude', slug: 'claude', icon: 'star', color: 'text-purple-600', websiteUrl: 'https://claude.ai', count: '45+ Prompts', order: 5, isActive: true, isFeatured: true, logoUrl: 'https://cdn.worldvectorlogo.com/logos/claude-ai-icon.svg' },
  { id: 'tool-ideogram', name: 'Ideogram', slug: 'ideogram', icon: 'type', color: 'text-rose-500', websiteUrl: 'https://ideogram.ai', count: '30+ Prompts', order: 6, isActive: true, isFeatured: false, logoUrl: '' },
  { id: 'tool-leonardo', name: 'Leonardo AI', slug: 'leonardo-ai', icon: 'palette', color: 'text-violet-600', websiteUrl: 'https://leonardo.ai', count: '25+ Prompts', order: 7, isActive: true, isFeatured: false, logoUrl: '' }
];

function applyAIToolsList(toolsList: any[]) {
  liveAITools = toolsList;

  const exploreGrid = document.getElementById('explore-tools-grid');
  const formToolSelect = document.getElementById('form-tool') as HTMLSelectElement;
  const searchToolSelect = document.getElementById('search-tool-select') as HTMLSelectElement;
  const toolFilterSelect = document.getElementById('tool-filter-select') as HTMLSelectElement;
  const pfToolSelect = document.getElementById('pf-tool') as HTMLSelectElement;

  if (exploreGrid) {
    exploreGrid.innerHTML = toolsList.map(t => {
      const tSlug = (t.slug || t.name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      return `
      <a href="/${tSlug}" aria-label="Filter prompts by ${t.name}" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); filterByTool('${t.name}');}" class="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition cursor-pointer text-center group block">
        <div class="w-10 h-10 rounded-xl bg-slate-50 ${t.color || 'text-blue-600'} font-extrabold flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition">
          ${t.logoUrl ? `<img src="${optimizeImageUrl(t.logoUrl, 'thumb')}" class="w-6 h-6 object-contain mx-auto" alt="${t.name} logo" width="24" height="24" loading="lazy" decoding="async" onerror="this.onerror=null;this.style.display='none';" />` : `<i data-lucide="${t.icon || 'cpu'}" class="w-5 h-5 mx-auto"></i>`}
        </div>
        <div class="font-bold text-xs text-slate-900">${t.name}</div>
        <div class="text-[10px] text-slate-500 font-medium">${t.count || '0 Prompts'}</div>
      </a>
    `; }).join('');
  }

  const toolOptionsHtml = toolsList.map(t => `<option value="${t.name}">${t.name}</option>`).join('');
  if (formToolSelect && toolsList.length > 0) formToolSelect.innerHTML = toolOptionsHtml;
  if (pfToolSelect && toolsList.length > 0) pfToolSelect.innerHTML = toolOptionsHtml;
  if (searchToolSelect && toolsList.length > 0) searchToolSelect.innerHTML = `<option value="all">All AI Tools</option>` + toolOptionsHtml;
  if (toolFilterSelect && toolsList.length > 0) toolFilterSelect.innerHTML = `<option value="all">All AI Tools</option>` + toolOptionsHtml;

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// One-time cached loader for AI Tools collection (30-min TTL)
async function loadAITools(forceRefresh = false): Promise<void> {
  const CACHE_KEY = 'promptsone_cache_v1_ai_tools';
  if (!forceRefresh) {
    const cached = getCachedData<any[]>(CACHE_KEY, CONFIG_CACHE_TTL_MS);
    if (cached && cached.length > 0) {
      aiToolsLoadedFromCloud = true;
      applyAIToolsList(cached);
      return;
    }
  }

  try {
    const snap = await getDocs(collection(db, 'aiTools'));
    let toolsList: any[] = [];
    if (snap.empty) {
      toolsList = [...DEFAULT_AI_TOOLS];
    } else {
      toolsList = snap.docs
        .map(d => ({ id: d.id, ...(d.data() as any) }))
        .filter(t => t.isActive !== false && t.status !== 'inactive')
        .sort((a: any, b: any) => (a.order || 99) - (b.order || 99));
      if (toolsList.length === 0) toolsList = [...DEFAULT_AI_TOOLS];
    }

    aiToolsLoadedFromCloud = true;
    setCachedData(CACHE_KEY, toolsList);
    applyAIToolsList(toolsList);

    if (activeView === '404' && window.location.pathname !== '/' && window.location.pathname !== '/404') {
      handleAppRouting(false);
    }
  } catch (err) {
    if (liveAITools.length === 0) applyAIToolsList([...DEFAULT_AI_TOOLS]);
    handleFirestoreError(err, OperationType.LIST, 'aiTools');
  }
}

// =============================================================================
// INITIALIZATION
// =============================================================================

function isGalleryRoutePath(rawPathname: string): boolean {
  const clean = (rawPathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
  if (
    clean.startsWith('/prompt/') ||
    clean.startsWith('/prompts/') ||
    clean.startsWith('/blog/') ||
    clean === '/blog' ||
    clean === '/about' ||
    clean === '/privacy' ||
    clean === '/terms' ||
    clean === '/cookies' ||
    clean === '/disclaimer' ||
    clean === '/contact' ||
    clean === '/docs' ||
    clean === '/dashboard' ||
    clean === '/admin' ||
    clean === '/admin.html'
  ) {
    return false;
  }
  return true;
}

window.addEventListener('DOMContentLoaded', () => {
  // 0. Host canonicalization BEFORE In-App Browser redirect or router handling
  if (typeof window !== 'undefined' && window.location.hostname === 'www.promptsone.com') {
    window.location.replace(`https://promptsone.com${window.location.pathname}${window.location.search}${window.location.hash}`);
    return;
  }

  attachWindowGlobalFunctions();

  const initialIsGallery = isGalleryRoutePath(window.location.pathname);

  // Preserve pre-rendered SSR cards/links on initial paint; only show skeletons on gallery routes when empty
  const initPromptsGrid = document.getElementById('prompts-grid');
  if (initialIsGallery && initPromptsGrid && !initPromptsGrid.querySelector('a[href^="/prompt/"]')) {
    renderLoadingSkeleton(initPromptsGrid, 12);
  }

  testConnection();
  setupAuthListener();

  // Load configs & taxonomies using TTL-cached one-time queries (0 Firestore reads on cache hit)
  const siteConfigsPromise = loadSiteConfigs();
  const toolsPromise = loadAITools();
  const categoriesPromise = loadCategories();
  const subcategoriesPromise = loadSubcategories();

  // Execute routing BEFORE starting gallery fetch so sort/category/tool filters are known
  // and deep-linked routes (/prompt/:slug, /blog/:slug) never trigger unnecessary home gallery reads.
  handleAppRouting(true);

  // If unknown slug hit 404 before remote taxonomies loaded, re-check once after taxonomies resolve
  if (activeView === '404' && (!categoriesLoadedFromCloud || !subcategoriesLoadedFromCloud || !aiToolsLoadedFromCloud)) {
    Promise.all([toolsPromise, categoriesPromise, subcategoriesPromise]).then(() => {
      if (activeView === '404' && window.location.pathname !== '/' && window.location.pathname !== '/404') {
        handleAppRouting(false);
      }
    });
  }

  if (initialIsGallery) {
    ensureHomePromptsLoaded();
    loadTrendingPrompts();
  }

  initTypewriter();
  siteConfigsPromise.then(() => injectThirdPartyScripts());

  // Initialize In-App Browser helper AFTER route/view & canonical URL have settled
  initInAppBrowserHandler();

  // Initialize production-grade monetization system (AdSense + Sponsored Ads)
  initAdsSystem().catch(err => console.warn('Monetization init notice:', err));

  // Ambient cursor glow
  document.addEventListener('mousemove', (e) => {
    const glow = document.getElementById('cursor-glow');
    if (glow) {
      glow.style.transform = `translate(${e.clientX - 120}px, ${e.clientY - 120}px)`;
    }
  });

  // Immediate pre-rendered prompt char count sync
  const initialPromptEl = document.getElementById('detail-full-prompt');
  if (initialPromptEl && initialPromptEl.textContent) {
    const trimmedLen = initialPromptEl.textContent.trim().length;
    if (trimmedLen > 0) {
      const charCountEl = document.getElementById('detail-char-count');
      if (charCountEl) charCountEl.textContent = `${trimmedLen} chars`;
    }
  }

  if (typeof lucide !== 'undefined') lucide.createIcons();
});

// =============================================================================
// AUTH LISTENER
// =============================================================================

function setupAuthListener() {
  onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    isAuthLoading = false;

    if (user) {
      try {
        currentUserRole = await syncUserDoc(user);
        await Promise.all([
          loadUserBookmarks(user.uid),
          loadUserLikes(user.uid)
        ]);
      } catch (e) {
        console.warn('Auth sync notice:', e);
      }
    } else {
      currentUserRole = 'user';
      bookmarks = [];
      userLikes = [];
      if (unsubscribeBookmarks) {
        unsubscribeBookmarks();
        unsubscribeBookmarks = null;
      }
      if (unsubscribeLikes) {
        unsubscribeLikes();
        unsubscribeLikes = null;
      }
    }

    renderAuthUI();
    if (user) {
      renderCategoryPills();
      renderAIToolsList();
      populateFormCategoryOptions();
      syncBookmarkIconsInDOM();
    } else if (activeView !== 'home' || !document.querySelector('#prompts-grid [data-prompt-id]')) {
      renderAll();
    } else {
      // Avoid rebuilding #prompts-grid DOM right after boot for signed-out guests
      syncBookmarkIconsInDOM();
    }

    // If user landed directly on /dashboard while auth was initializing, load now
    if (activeView === 'dashboard') {
      loadUserPrompts();
    }
  });
}

// =============================================================================
// FIRESTORE DATA LOADING — CACHED + PAGINATED (NO UNBOUNDED ONSNAPSHOT)
// =============================================================================

function getActiveFeedScopeKey(): string {
  const catKey = (currentCategoryFilter || 'all').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const subKey = (currentSubcategoryFilter || 'all').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const toolKey = (currentToolFilter || 'all').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `promptsone_feed_v2_${catKey}_${subKey}_${toolKey}_${currentSortType}`;
}

function buildPromptsFeedQuery(cursorDoc: QueryDocumentSnapshot<DocumentData> | null, pageLimit: number, withOrderBy = true) {
  const constraints: any[] = [where('status', '==', 'approved')];
  if (currentCategoryFilter) {
    constraints.push(where('category', '==', currentCategoryFilter));
  } else if (currentToolFilter !== 'all') {
    constraints.push(where('tool', '==', currentToolFilter));
  }

  if (withOrderBy) {
    if (currentSortType === 'newest') {
      constraints.push(orderBy('createdAt', 'desc'));
    } else if (currentSortType === 'likes' || currentSortType === 'trending') {
      constraints.push(orderBy('likes', 'desc'));
    } else {
      constraints.push(orderBy('views', 'desc'));
    }
  }

  if (cursorDoc) {
    constraints.push(startAfter(cursorDoc));
  }
  constraints.push(limit(pageLimit));
  return query(collection(db, 'prompts'), ...constraints);
}

function applyLoadedFeedPrompts(loadedItems: PromptItem[], hasMore: boolean) {
  prompts = loadedItems;
  hasMorePrompts = hasMore;
  homeFeedLoaded = true;
  isInitialLoading = false;

  if (prompts.length === 0) {
    renderEmptyState(document.getElementById('prompts-grid'), 'No prompts found in the database', 'Be the first to share a free AI prompt!');
  } else {
    renderGalleryFromCache();
  }

  updateLoadMoreButton();
  renderTrendingPromptsFromCache();
  renderHeroVisualPanels(prompts);
  renderLiveAITrendsTicker(prompts);
  if (activeView === 'search') triggerSearchFilter();
  if (activeView === 'categories') renderCategoriesDirectory();
  if (activeView === 'collections') renderCollectionsPage();
}

function ensureHomePromptsLoaded(): Promise<void> {
  const targetScope = getActiveFeedScopeKey();
  if (homeFeedLoaded && currentFeedScopeKey === targetScope && prompts.length > 0) {
    return Promise.resolve();
  }
  return loadInitialPrompts(false);
}

/**
 * Load the first page (20 docs) of approved prompts using TTL cache + one-time getDocs.
 * Falls back gracefully without orderBy if composite index is absent.
 */
async function loadInitialPrompts(forceRefresh = false): Promise<void> {
  const scopeKey = getActiveFeedScopeKey();
  currentFeedScopeKey = scopeKey;

  if (!forceRefresh && initialPromptsLoadInFlight) {
    return initialPromptsLoadInFlight;
  }

  isInitialLoading = true;
  lastVisibleDoc = null;
  galleryDisplayLimit = HOME_PAGE_LIMIT;

  const sortSelect = (document.getElementById('sort-select') || document.getElementById('gallery-sort-select')) as HTMLSelectElement | null;
  if (sortSelect && sortSelect.value !== currentSortType) {
    sortSelect.value = currentSortType;
  }

    // 1. Check client-side TTL cache first (0 Firestore reads)
  if (!forceRefresh) {
    const cachedFeed = getCachedData<{ items: PromptItem[]; hasMore: boolean }>(scopeKey, PROMPTS_CACHE_TTL_MS);
    if (cachedFeed && Array.isArray(cachedFeed.items) && cachedFeed.items.length > 0) {
      applyLoadedFeedPrompts(cachedFeed.items, cachedFeed.hasMore !== false);
      mergePromptsIntoPool(cachedFeed.items);
      fetchScopeTotalCount(false);
      return;
    }
  }

  const gridEl = document.getElementById('prompts-grid');
  if (gridEl && !gridEl.querySelector('a[href^="/prompt/"]') && prompts.length === 0) {
    renderLoadingSkeleton(gridEl, 12);
  }

  const runFetch = async () => {
    try {
      let snapshot;
      try {
        snapshot = await getDocs(buildPromptsFeedQuery(null, HOME_PAGE_LIMIT, true));
        // If trending filter returned empty, fall back to top liked approved prompts
        if (snapshot.empty && currentSortType === 'trending') {
          snapshot = await getDocs(query(collection(db, 'prompts'), where('status', '==', 'approved'), orderBy('likes', 'desc'), limit(HOME_PAGE_LIMIT)));
        }
      } catch (indexErr) {
        console.warn('Composite index unavailable for ordered query, using bounded fallback:', indexErr);
        snapshot = await getDocs(buildPromptsFeedQuery(null, HOME_PAGE_LIMIT, false));
      }

      const loaded = snapshot.docs.map(d => ({ id: d.id, ...(d.data() as any) } as PromptItem));
      lastVisibleDoc = snapshot.docs[snapshot.docs.length - 1] ?? null;
      const moreAvailable = snapshot.docs.length === HOME_PAGE_LIMIT;

      setCachedData(scopeKey, {
        items: loaded.map(serializePromptForCache),
        hasMore: moreAvailable
      });
      mergePromptsIntoPool(loaded);
      applyLoadedFeedPrompts(loaded, moreAvailable);
      fetchScopeTotalCount(forceRefresh);
    } catch (err) {
      console.warn('Initial prompts query failed, using cached fallback if available:', err);
      isInitialLoading = false;
      if (prompts.length > 0) {
        renderGalleryFromCache();
      } else {
        renderEmptyState(document.getElementById('prompts-grid'), 'Could not load prompts right now', 'Please tap Refresh to try again.');
      }
    } finally {
      initialPromptsLoadInFlight = null;
    }
  };

  initialPromptsLoadInFlight = runFetch();
  return initialPromptsLoadInFlight;
}

async function refreshPromptsFeed(): Promise<void> {
  const btn = document.getElementById('refresh-feed-btn');
  const icon = btn?.querySelector('svg, i');
  if (icon) icon.classList.add('animate-spin');
  invalidateAllFeedCaches();
  removeCachedData('promptsone_cache_v1_search_pool');
  Object.keys(scopeTotalCountCache).forEach(k => {
    delete scopeTotalCountCache[k];
    removeCachedData(k);
  });
  searchCatalogLoaded = false;
  searchCacheMissRefreshed = false;
  lastVisibleDoc = null;
  homeFeedLoaded = false;
  await loadInitialPrompts(true);
  if (icon) icon.classList.remove('animate-spin');
  showToast('Prompts refreshed!');
}

// Categories: TTL-cached one-time query (30-min cache; zero ongoing snapshot listener)
async function loadCategories(forceRefresh = false): Promise<void> {
  const CACHE_KEY = 'promptsone_cache_v1_categories';
  if (!forceRefresh) {
    const cached = getCachedData<CategoryItem[]>(CACHE_KEY, CONFIG_CACHE_TTL_MS);
    if (cached && cached.length > 0) {
      categories = cached;
      categoriesLoadedFromCloud = true;
      renderCategoryPills();
      populateFormCategoryOptions();
      return;
    }
  }

  try {
    const snapshot = await getDocs(collection(db, 'categories'));
    categoriesLoadedFromCloud = true;
    if (snapshot.empty) {
      categories = [];
      renderCategoryPills();
      populateFormCategoryOptions();
      return;
    }

    const loaded = snapshot.docs
      .map(d => ({ id: d.id, ...(d.data() as any) }))
      .filter((c: any) => c.isActive !== false && c.status !== 'inactive')
      .sort((a: any, b: any) => (a.order || 99) - (b.order || 99)) as CategoryItem[];

    categories = loaded;
    setCachedData(CACHE_KEY, categories);
    try {
      localStorage.setItem('promptsone_cached_categories', JSON.stringify(categories));
    } catch (_) {}

    if (currentCategoryFilter && !categories.some(c => c.name.toLowerCase() === currentCategoryFilter?.toLowerCase())) {
      currentCategoryFilter = null;
      currentSubcategoryFilter = null;
      renderSubcategoryPills();
      renderGalleryFromCache();
    }

    renderCategoryPills();
    populateFormCategoryOptions();
  } catch (err) {
    console.warn('Categories fetch notice:', err);
  }
}

// Subcategories: TTL-cached one-time query (30-min cache; zero ongoing snapshot listener)
async function loadSubcategories(forceRefresh = false): Promise<void> {
  const CACHE_KEY = 'promptsone_cache_v1_subcategories';
  if (!forceRefresh) {
    const cached = getCachedData<any[]>(CACHE_KEY, CONFIG_CACHE_TTL_MS);
    if (cached && cached.length > 0) {
      subcategories = cached;
      subcategoriesLoadedFromCloud = true;
      renderSubcategoryPills();
      return;
    }
  }

  try {
    const snapshot = await getDocs(collection(db, 'subcategories'));
    subcategoriesLoadedFromCloud = true;
    if (snapshot.empty) {
      subcategories = [];
      renderSubcategoryPills();
      return;
    }

    const loaded = snapshot.docs
      .map(d => ({ id: d.id, ...(d.data() as any) }))
      .filter((s: any) => s.isActive !== false && s.status !== 'inactive')
      .map((s: any) => ({ ...s, parentCategory: s.parentCategory || s.parentName || s.parentId }))
      .sort((a: any, b: any) => (a.order || 99) - (b.order || 99));

    subcategories = loaded;
    setCachedData(CACHE_KEY, subcategories);
    try {
      localStorage.setItem('promptsone_cached_subcategories', JSON.stringify(subcategories));
    } catch (_) {}

    if (currentSubcategoryFilter && !subcategories.some(s => s.name.toLowerCase() === currentSubcategoryFilter?.toLowerCase())) {
      currentSubcategoryFilter = null;
      renderGalleryFromCache();
    }

    renderSubcategoryPills();
  } catch (err) {
    console.warn('Subcategories fetch notice:', err);
  }
}

// Trending section: skips hidden placeholder containers; reuses cache / bounded getDocs (max 12 -> top 5 ranked)
async function loadTrendingPrompts(forceRefresh = false): Promise<void> {
  if (!isVisibleContainer('trending-prompts-container')) return;

  const CACHE_KEY = 'promptsone_cache_v1_trending';
  if (!forceRefresh) {
    const cached = getCachedData<PromptItem[]>(CACHE_KEY, PROMPTS_CACHE_TTL_MS);
    if (cached && cached.length > 0) {
      renderTrendingPromptsUI(cached);
      return;
    }
  }

  if (prompts.filter(p => p.status === 'approved').length >= 10) {
    renderTrendingPromptsFromCache();
    return;
  }

  try {
    let snapshot;
    try {
      snapshot = await getDocs(query(
        collection(db, 'prompts'),
        where('status', '==', 'approved'),
        orderBy('likes', 'desc'),
        limit(12)
      ));
    } catch {
      snapshot = await getDocs(query(
        collection(db, 'prompts'),
        where('status', '==', 'approved'),
        limit(12)
      ));
    }

    if (snapshot.empty) {
      renderTrendingPromptsFromCache();
      return;
    }

    const trendingList = snapshot.docs
      .map(d => ({ id: d.id, ...(d.data() as any) } as PromptItem))
      .map(p => ({ ...p, _score: computeRankScore(p, '', true) }))
      .sort((a, b) => (b._score ?? 0) - (a._score ?? 0))
      .slice(0, 5);

    setCachedData(CACHE_KEY, trendingList.map(serializePromptForCache));
    renderTrendingPromptsUI(trendingList);
  } catch (err) {
    console.warn('Trending fetch error, falling back to cache:', err);
    renderTrendingPromptsFromCache();
  }
}

function renderTrendingPromptsFromCache() {
  // Rank approved prompts by Instagram-style engagement + trending velocity so both flagged & organically hot prompts appear
  const trendingList = [...prompts]
    .filter(p => p.status === 'approved' || currentUserRole === 'admin')
    .map(p => ({ ...p, _score: computeRankScore(p, '', true) }))
    .sort((a, b) => (b._score ?? 0) - (a._score ?? 0))
    .slice(0, 5);

  renderTrendingPromptsUI(trendingList);
}

function renderTrendingPromptsUI(trendingList: PromptItem[]) {
  const container = document.getElementById('trending-prompts-container');
  if (!container) return;

  if (trendingList.length === 0) {
    container.innerHTML = `
      <div class="col-span-full text-center py-8 text-slate-400 text-xs font-medium">
        No trending prompts yet — check back soon!
      </div>`;
    return;
  }

  container.innerHTML = trendingList.map(p => `
    <div role="button" tabindex="0" aria-label="View prompt details for ${p.title}" onkeydown="if(event.key==='Enter'||event.key===' ')openPromptDetail('${p.id}')" class="bg-white rounded-2xl border border-slate-200/80 shadow-card hover:shadow-card-hover transition duration-300 overflow-hidden group cursor-pointer flex flex-col justify-between" onclick="openPromptDetail('${p.id}')">
      <div>
        <div class="relative w-full aspect-[4/5] overflow-hidden bg-[#f4f7f5] border-b border-[#dde8df] flex items-center justify-center group/img">
          <img src="${optimizeImageUrl(p.image, 'card')}" alt="${p.title}" 
               width="600" height="750" decoding="async"
               class="w-full h-full object-contain object-center block group-hover/img:scale-[1.03] transition-transform duration-500 opacity-0" 
               loading="lazy" 
               onload="this.classList.remove('opacity-0');"
               onerror="this.onerror=null; this.src='${FALLBACK_PROMPT_IMAGE}'; this.classList.remove('opacity-0');" />
          <span class="absolute top-2 left-2 z-20 px-2.5 py-0.5 rounded-md bg-white/90 backdrop-blur-md text-slate-900 font-bold text-[10px] shadow-sm">
            ${p.tool}
          </span>
          ${p.trending ? `<span class="absolute top-2 right-2 z-20 px-2.5 py-0.5 rounded-md bg-orange-500/90 text-white font-bold text-[10px] backdrop-blur-sm">🔥 Hot</span>` : ''}
        </div>
        <div class="p-3 space-y-1">
          <h3 class="font-bold text-xs text-slate-900 line-clamp-1 group-hover:text-blue-600 transition">${p.title}</h3>
        </div>
      </div>
      <div class="p-3 pt-0">
        <div class="flex items-center justify-between text-[11px] text-slate-500 font-medium pt-1.5 border-t border-slate-100">
          <span class="flex items-center gap-1"><i data-lucide="eye" class="w-3 h-3 text-blue-400"></i> ${formatNumber(p.views)}</span>
          <span class="flex items-center gap-1 text-rose-500"><i data-lucide="heart" class="w-3 h-3"></i> ${formatNumber(p.likes)}</span>
        </div>
      </div>
    </div>
  `).join('');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// GALLERY RENDERING — CACHE-BASED, RANKED
// =============================================================================

let galleryDisplayLimit = 20;
let renderedFeedIds = new Set<string>();
const scopeTotalCountCache: Record<string, number> = {};

function getCountScopeKey(): string {
  const catKey = (currentCategoryFilter || 'all').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const toolKey = (currentToolFilter || 'all').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  return `promptsone_count_v1_${catKey}_${toolKey}`;
}

async function fetchScopeTotalCount(forceRefresh = false): Promise<void> {
  const countKey = getCountScopeKey();
  if (!forceRefresh) {
    if (typeof scopeTotalCountCache[countKey] === 'number') {
      updateLoadMoreButton();
      return;
    }
    const cached = getCachedData<number>(countKey, PROMPTS_CACHE_TTL_MS);
    if (typeof cached === 'number' && cached >= 0) {
      scopeTotalCountCache[countKey] = cached;
      updateLoadMoreButton();
      return;
    }
  }

  try {
    const constraints: any[] = [where('status', '==', 'approved')];
    if (currentCategoryFilter) {
      constraints.push(where('category', '==', currentCategoryFilter));
    } else if (currentToolFilter !== 'all') {
      constraints.push(where('tool', '==', currentToolFilter));
    }
    const snap = await getCountFromServer(query(collection(db, 'prompts'), ...constraints));
    const total = snap.data().count;
    scopeTotalCountCache[countKey] = total;
    setCachedData(countKey, total);
    updateLoadMoreButton();
  } catch (err) {
    console.warn('Prompt count fetch notice:', err);
  }
}

function filterGalleryPool(source: PromptItem[]): PromptItem[] {
  let pool = [...source];

  if (currentCategoryFilter && currentSubcategoryFilter) {
    const scf = currentSubcategoryFilter.toLowerCase().trim();
    pool = pool.filter(p => {
      const pSub = (((p as any).subcategory) || '').toLowerCase().trim();
      const pCat = (p.category || '').toLowerCase().trim();
      const pTitle = (p.title || '').toLowerCase();
      const pTags = Array.isArray(p.tags) ? p.tags.map((t: string) => t.toLowerCase()) : [];
      return pSub === scf || pCat === scf || pTags.includes(scf) || pTitle.includes(scf);
    });
  } else if (currentSubcategoryFilter) {
    const scf = currentSubcategoryFilter.toLowerCase().trim();
    pool = pool.filter(p => {
      const pSub = (((p as any).subcategory) || '').toLowerCase().trim();
      const pCat = (p.category || '').toLowerCase().trim();
      const pTitle = (p.title || '').toLowerCase();
      const pTags = Array.isArray(p.tags) ? p.tags.map((t: string) => t.toLowerCase()) : [];
      return pSub === scf || pCat === scf || pTags.includes(scf) || pTitle.includes(scf);
    });
  } else if (currentCategoryFilter) {
    const cf = currentCategoryFilter.toLowerCase().trim();
    const childSubs = subcategories
      .filter(s => {
        const pCat = (s.parentCategory || '').toLowerCase().trim();
        const pName = (s.parentName || '').toLowerCase().trim();
        return pCat === cf || pName === cf || (cf.includes('couple') && (pCat.includes('couple') || pName.includes('couple')));
      })
      .map(s => s.name.toLowerCase().trim());

    pool = pool.filter(p => {
      const pCat = (p.category || '').toLowerCase().trim();
      const pSub = (((p as any).subcategory) || '').toLowerCase().trim();
      const pTitle = (p.title || '').toLowerCase();
      return pCat === cf || childSubs.includes(pCat) || childSubs.includes(pSub) || (cf.includes('couple') && (pCat.includes('couple') || pTitle.includes('couple')));
    });
  }

  if (currentToolFilter !== 'all') {
    const tf = currentToolFilter.toLowerCase().trim();
    pool = pool.filter(p => {
      if (!p.tool) return false;
      const pt = p.tool.toLowerCase().trim();
      return pt === tf || pt.includes(tf) || tf.includes(pt);
    });
  }

  return pool;
}

function sortFeedPool(pool: PromptItem[], sortType: string): PromptItem[] {
  if (sortType === 'newest') {
    return [...pool].sort((a, b) => {
      const diff = (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      return diff !== 0 ? diff : computeRankScore(b, '') - computeRankScore(a, '');
    });
  }
  if (sortType === 'likes') {
    return [...pool].sort((a, b) => {
      const diff = (b.likes || 0) - (a.likes || 0);
      return diff !== 0 ? diff : computeRankScore(b, '') - computeRankScore(a, '');
    });
  }
  const trendingMode = sortType === 'trending';
  return pool
    .map(p => ({ ...p, _score: computeRankScore(p, '', trendingMode) }))
    .sort((a, b) => (b._score ?? 0) - (a._score ?? 0));
}

function syncBookmarkIconsInDOM() {
  document.querySelectorAll('[data-bookmark-btn]').forEach(btn => {
    const id = btn.getAttribute('data-bookmark-btn');
    if (!id) return;
    const isBookmarked = bookmarks.includes(id);
    const icon = btn.querySelector('svg, i');
    if (icon) {
      icon.classList.toggle('text-[#f5c518]', isBookmarked);
      icon.classList.toggle('fill-[#f5c518]', isBookmarked);
      icon.classList.toggle('text-slate-400', !isBookmarked);
    }
  });
}

function renderGalleryFromCache() {
  const grid = document.getElementById('prompts-grid');
  if (!grid) return;

  const pool = filterGalleryPool(prompts);
  const scored = sortFeedPool(pool, currentSortType);

  if (scored.length === 0) {
    renderedFeedIds.clear();
    if (prompts.length === 0) {
      renderLoadingSkeleton(grid, 12);
      return;
    }
    const filterDesc = currentSubcategoryFilter || currentCategoryFilter || (currentToolFilter !== 'all' ? currentToolFilter : '');
    renderEmptyState(
      grid,
      filterDesc ? `No ${filterDesc} prompts found in this collection` : 'No prompts found yet',
      filterDesc ? 'Try clearing the filter or exploring other categories and AI tools!' : 'Be the first to submit a prompt!'
    );
    updateLoadMoreButton(0);
    return;
  }

  const visiblePrompts = scored.slice(0, galleryDisplayLimit);
  renderedFeedIds = new Set(visiblePrompts.map(p => p.id));
  grid.innerHTML = visiblePrompts.map(p => createPromptCardHTML(p)).join('');

  // Inject sponsored ads & AdSense feed units
  injectFeedAds('prompts-grid', 8, false);
  setupAdObservers();

  if (typeof lucide !== 'undefined') lucide.createIcons();
  updateLoadMoreButton(scored.length);
}

/**
 * Append new Page 2 / Page 3 cards smoothly to the bottom of #prompts-grid
 * WITHOUT re-sorting or destroying already-rendered cards above (prevents jump/flicker).
 */
function appendCardsToGallery(batch: PromptItem[], totalKnownCount: number) {
  const grid = document.getElementById('prompts-grid');
  if (!grid || renderedFeedIds.size === 0) {
    renderGalleryFromCache();
    return;
  }

  const filteredBatch = filterGalleryPool(batch).filter(p => !renderedFeedIds.has(p.id));
  if (filteredBatch.length === 0) {
    updateLoadMoreButton(totalKnownCount);
    return;
  }

  const sortedBatch = sortFeedPool(filteredBatch, currentSortType);
  sortedBatch.forEach(p => renderedFeedIds.add(p.id));
  grid.insertAdjacentHTML('beforeend', sortedBatch.map(p => createPromptCardHTML(p)).join(''));

  injectFeedAds('prompts-grid', 8, true);
  setupAdObservers();

  if (typeof lucide !== 'undefined') lucide.createIcons();
  updateLoadMoreButton(totalKnownCount);
}

function updateLoadMoreButton(totalScored?: number) {
  const btn = document.getElementById('load-more-btn');
  const topBadge = document.getElementById('gallery-total-count-badge');
  const bottomText = document.getElementById('gallery-bottom-count-text');

  const poolCount = typeof totalScored === 'number' ? totalScored : filterGalleryPool(prompts).length;
  const shownCount = renderedFeedIds.size > 0 ? renderedFeedIds.size : Math.min(galleryDisplayLimit, poolCount);

  const countKey = getCountScopeKey();
  const cachedServerTotal = !currentSubcategoryFilter ? scopeTotalCountCache[countKey] : undefined;
  const knownTotal = typeof cachedServerTotal === 'number'
    ? Math.max(cachedServerTotal, poolCount, shownCount)
    : (!hasMorePrompts ? Math.max(poolCount, shownCount) : Math.max(poolCount, shownCount));

  const hasExactTotal = typeof cachedServerTotal === 'number' || !hasMorePrompts;
  const remainingFromTotal = hasExactTotal ? Math.max(0, knownTotal - shownCount) : Math.max(0, poolCount - shownCount);

  // Update top gallery header badge
  if (topBadge) {
    if (shownCount === 0 && isInitialLoading) {
      topBadge.textContent = 'Loading prompts...';
    } else if (hasExactTotal) {
      topBadge.textContent = knownTotal === shownCount
        ? `${knownTotal} Prompts`
        : `Showing ${shownCount} of ${knownTotal} Prompts`;
    } else {
      topBadge.textContent = `${shownCount}+ Prompts`;
    }
  }

  // Update bottom counter text
  if (bottomText) {
    if (shownCount === 0) {
      bottomText.textContent = '';
    } else if (remainingFromTotal > 0) {
      bottomText.textContent = hasExactTotal
        ? `Showing ${shownCount} of ${knownTotal} prompts • ${remainingFromTotal} more available`
        : `Showing ${shownCount} prompts • ${remainingFromTotal}+ more available`;
    } else if (!hasMorePrompts) {
      bottomText.textContent = `Showing all ${shownCount} prompts`;
    } else {
      bottomText.textContent = hasExactTotal
        ? `Showing ${shownCount} of ${knownTotal} prompts`
        : `Showing ${shownCount} prompts`;
    }
  }

  if (!btn) return;
  if (shownCount < poolCount) {
    btn.classList.remove('hidden');
    btn.innerHTML = remainingFromTotal > 0
      ? `Load More Prompts (${remainingFromTotal} remaining)`
      : 'Load More Prompts';
  } else if (!hasMorePrompts || (hasExactTotal && remainingFromTotal === 0 && shownCount > 0)) {
    btn.classList.add('hidden');
  } else {
    btn.classList.remove('hidden');
    btn.innerHTML = remainingFromTotal > 0
      ? `Load More Prompts (${remainingFromTotal} remaining)`
      : 'Load More Prompts';
  }
}

// =============================================================================
// LOAD MORE — PROGRESSIVE CLIENT + FIRESTORE CURSOR PAGINATION
// =============================================================================

async function loadMorePrompts() {
  if (isLoadingMore) return;

  // Progressive rendering from in-memory pool first (0 Firestore reads)
  const filteredPool = filterGalleryPool(prompts);
  if (renderedFeedIds.size < filteredPool.length) {
    const unrendered = filteredPool.filter(p => !renderedFeedIds.has(p.id));
    const nextBatch = sortFeedPool(unrendered, currentSortType).slice(0, LOAD_MORE_LIMIT);
    galleryDisplayLimit += nextBatch.length;
    appendCardsToGallery(nextBatch, filteredPool.length);
    return;
  }

  if (!hasMorePrompts || prompts.length === 0) {
    showToast('All prompts already loaded');
    return;
  }

  isLoadingMore = true;
  const btn = document.getElementById('load-more-btn');
  if (btn) {
    btn.innerHTML = `<span class="flex items-center gap-2 justify-center">
    <i data-lucide="loader-2" class="w-4 h-4 animate-spin"></i> Loading...</span>`;
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }

  try {
    // Re-acquire Firestore DocumentSnapshot cursor cleanly if page 1 came from localStorage cache
    let cursorDoc = lastVisibleDoc;
    if (!cursorDoc) {
      const tailItem = prompts[prompts.length - 1];
      if (tailItem?.id) {
        const tailSnap = await getDoc(doc(db, 'prompts', tailItem.id));
        if (tailSnap.exists()) {
          cursorDoc = tailSnap as QueryDocumentSnapshot<DocumentData>;
        }
      }
    }

    if (!cursorDoc) {
      hasMorePrompts = false;
      updateLoadMoreButton();
      showToast('All prompts loaded!');
      return;
    }

    let snapshot;
    try {
      snapshot = await getDocs(buildPromptsFeedQuery(cursorDoc, LOAD_MORE_LIMIT, true));
    } catch {
      snapshot = await getDocs(buildPromptsFeedQuery(cursorDoc, LOAD_MORE_LIMIT, false));
    }

    const newPrompts = snapshot.docs.map(d => ({ id: d.id, ...(d.data() as any) } as PromptItem));

    let addedItems: PromptItem[] = [];
    if (newPrompts.length > 0) {
      const existingIds = new Set(prompts.map(p => p.id));
      addedItems = newPrompts.filter(p => !existingIds.has(p.id));
      prompts = [...prompts, ...addedItems];
      lastVisibleDoc = snapshot.docs[snapshot.docs.length - 1] ?? cursorDoc;
      galleryDisplayLimit += LOAD_MORE_LIMIT;
    }

    hasMorePrompts = snapshot.docs.length === LOAD_MORE_LIMIT;
    const scopeKey = getActiveFeedScopeKey();
    setCachedData(scopeKey, {
      items: prompts.map(serializePromptForCache),
      hasMore: hasMorePrompts
    });
    mergePromptsIntoPool(newPrompts);
    appendCardsToGallery(addedItems, filterGalleryPool(prompts).length);

    showToast(addedItems.length > 0 ? `Loaded ${addedItems.length} more prompts!` : 'All prompts loaded!');

  } catch (err: any) {
    console.warn('Load more failed:', err.message);
    showToast('Could not load more. Please try again.');
    updateLoadMoreButton();
  } finally {
    isLoadingMore = false;
  }
}

// =============================================================================
// BOOKMARKS & LIKES (SESSION-CACHED ONE-TIME READS — NO REAL-TIME SNAPSHOTS)
// =============================================================================

async function loadUserBookmarks(userId: string, forceRefresh = false) {
  const cacheKey = `promptsone_user_bookmarks_v1_${userId}`;
  if (!forceRefresh) {
    const cached = getCachedData<string[]>(cacheKey, USER_CACHE_TTL_MS, true);
    if (cached) {
      bookmarks = cached;
      return;
    }
  }
  try {
    const snapshot = await getDocs(collection(db, 'users', userId, 'bookmarks'));
    bookmarks = snapshot.docs.map(d => d.id);
    setCachedData(cacheKey, bookmarks, true);
  } catch (err) {
    console.warn(`Bookmarks load notice for user ${userId}:`, err);
  }
}

async function loadUserLikes(userId: string, forceRefresh = false) {
  const cacheKey = `promptsone_user_likes_v1_${userId}`;
  if (!forceRefresh) {
    const cached = getCachedData<string[]>(cacheKey, USER_CACHE_TTL_MS, true);
    if (cached) {
      userLikes = cached;
      return;
    }
  }
  try {
    const snapshot = await getDocs(collection(db, 'users', userId, 'likes'));
    userLikes = snapshot.docs.map(d => d.id);
    setCachedData(cacheKey, userLikes, true);
  } catch (err) {
    console.warn(`Likes load notice for user ${userId}:`, err);
  }
}

// =============================================================================
// AUTH UI
// =============================================================================

function formatUserDisplayName(user: { displayName?: string | null; email?: string | null }): string {
  if (user.displayName && user.displayName.trim() && !user.displayName.includes('@')) {
    return user.displayName.trim();
  }
  const prefix = user.email ? user.email.split('@')[0] : 'Creator';
  const withoutDigits = prefix.replace(/\d+$/, '');
  const base = withoutDigits.length >= 3 ? withoutDigits : prefix;
  return base.replace(/[._-]+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function toggleUserDropdownMenu() {
  const dd = document.getElementById('user-nav-dropdown');
  if (dd) dd.classList.toggle('hidden');
}

function closeUserDropdownMenu() {
  const dd = document.getElementById('user-nav-dropdown');
  if (dd) dd.classList.add('hidden');
}

// Close user dropdown when clicking outside
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => {
    const parent = document.getElementById('user-menu-dropdown-parent');
    if (parent && !parent.contains(e.target as Node)) {
      closeUserDropdownMenu();
    }
  });
}

function renderAuthUI() {
  const authContainer = document.getElementById('navbar-auth-section');
  const mobileAuth = document.getElementById('mobile-auth-section');

  if (currentUser) {
    const name = formatUserDisplayName(currentUser);
    const avatarLetter = name.charAt(0).toUpperCase();
    const photoURL = currentUser.photoURL;

    if (authContainer) {
      authContainer.innerHTML = `
        <div class="relative flex items-center gap-2">
          <button onclick="openAddPromptModal()" class="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-sm transition">
            <i data-lucide="plus" class="w-3.5 h-3.5"></i> Submit Prompt
          </button>

          <div class="relative" id="user-menu-dropdown-parent">
            <button onclick="toggleUserDropdownMenu()" id="user-menu-toggle-btn" class="flex items-center gap-2 px-2.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200/90 rounded-xl shadow-sm text-xs font-bold text-slate-800 transition">
              ${photoURL 
                ? `<img src="${photoURL}" class="w-6 h-6 rounded-full object-cover border border-slate-200 shrink-0" alt="${name}" width="24" height="24" loading="lazy" decoding="async" onerror="this.outerHTML='<div class=\\'w-6 h-6 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center text-[10px] font-extrabold shrink-0\\'>${avatarLetter}</div>'" />` 
                : `<div class="w-6 h-6 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center text-[10px] font-extrabold shrink-0 shadow-sm">${avatarLetter}</div>`
              }
              <span class="max-w-[90px] sm:max-w-[120px] truncate text-slate-900 font-bold">${name}</span>
              <i data-lucide="chevron-down" class="w-3.5 h-3.5 text-slate-400"></i>
            </button>

            <!-- Dropdown popup -->
            <div id="user-nav-dropdown" class="hidden absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-slate-200/90 py-2 z-50">
              <div class="px-3.5 py-2.5 border-b border-slate-100 flex items-center gap-2.5">
                <div class="w-9 h-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-xs flex items-center justify-center shadow-sm shrink-0">
                  ${avatarLetter}
                </div>
                <div class="min-w-0">
                  <p class="text-xs font-bold text-slate-900 truncate">${name}</p>
                  <p class="text-[10px] text-slate-400 font-medium truncate">${currentUser.email || 'Creator'}</p>
                </div>
              </div>

              <div class="p-1 space-y-0.5 text-xs font-semibold">
                <button onclick="navigateTo('dashboard'); closeUserDropdownMenu()" class="w-full text-left px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition">
                  <i data-lucide="layout-dashboard" class="w-4 h-4 text-blue-600"></i> Creator Workspace
                </button>
                <button onclick="openAddPromptModal(); closeUserDropdownMenu()" class="w-full text-left px-3 py-2 rounded-xl text-slate-700 hover:bg-slate-50 flex items-center gap-2 transition">
                  <i data-lucide="plus-circle" class="w-4 h-4 text-emerald-600"></i> Submit New Prompt
                </button>
              </div>

              <div class="p-1 pt-1.5 border-t border-slate-100">
                <button onclick="handleUserLogout(); closeUserDropdownMenu()" class="w-full text-left px-3 py-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-semibold flex items-center gap-2 transition">
                  <i data-lucide="log-out" class="w-4 h-4 text-rose-500"></i> Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    if (mobileAuth) {
      mobileAuth.innerHTML = `
        <div class="p-3 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-xs flex items-center justify-center shadow-sm shrink-0">
              ${avatarLetter}
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5">
                <span class="text-xs font-bold text-slate-900 truncate">${name}</span>
              </div>
              <p class="text-[10px] text-slate-400 font-medium truncate">${currentUser.email || 'Creator'}</p>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-2 text-xs font-bold">
            <button onclick="navigateTo('dashboard'); toggleMobileMenu()" class="px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-blue-50 hover:text-blue-600 flex items-center justify-center gap-1.5 transition">
              <i data-lucide="layout-dashboard" class="w-3.5 h-3.5"></i> Dashboard
            </button>
            <button onclick="openAddPromptModal(); toggleMobileMenu()" class="px-3 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 flex items-center justify-center gap-1.5 transition">
              <i data-lucide="plus" class="w-3.5 h-3.5"></i> Submit
            </button>
          </div>
          <button onclick="handleUserLogout(); toggleMobileMenu()" class="w-full py-2 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition border border-rose-100">
            <i data-lucide="log-out" class="w-3.5 h-3.5"></i> Sign Out
          </button>
        </div>
      `;
    }
  } else {
    if (authContainer) {
      authContainer.innerHTML = `
        <div class="flex items-center gap-2">
          <button onclick="openAuthModal('login')" class="px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition">
            Sign In
          </button>
          <button onclick="openAuthModal('signup')" class="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 btn-shimmer">
            <i data-lucide="user" class="w-3.5 h-3.5"></i> Join Free
          </button>
        </div>
      `;
    }
    if (mobileAuth) {
      mobileAuth.innerHTML = `
        <div class="flex items-center gap-2 pt-2">
          <button onclick="openAuthModal('login'); toggleMobileMenu()" class="flex-1 py-2 text-center text-xs font-bold text-slate-700 bg-slate-100 rounded-xl">
            Sign In
          </button>
          <button onclick="openAuthModal('signup'); toggleMobileMenu()" class="flex-1 py-2 text-center text-xs font-bold text-white bg-blue-600 rounded-xl">
            Join Free
          </button>
        </div>
      `;
    }
  }
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// ROUTING & NAVIGATION (HTML5 PushState + Clean Canonical URLs)
// =============================================================================

let previousView = 'home';

/**
 * Safely canonicalizes browser path via replaceState while ALWAYS preserving
 * query parameters (e.g. fbclid, igshid, utm_*, q) and hash fragments on deep links.
 */
function canonicalReplacePath(targetPath: string, stateObj: any = {}): void {
  if (typeof window === 'undefined') return;
  const cleanCurrent = window.location.pathname.replace(/\/+$/, '') || '/';
  const cleanTarget = targetPath.replace(/\/+$/, '') || '/';
  if (cleanCurrent !== cleanTarget || (window.location.pathname !== cleanTarget && window.location.pathname.endsWith('/') && cleanTarget !== '/')) {
    window.history.replaceState(
      stateObj,
      '',
      `${cleanTarget}${window.location.search}${window.location.hash}`
    );
  }
}

function navigateToTrending(updateUrl = true, skipFetch = false) {
  currentCategoryFilter = null;
  currentSubcategoryFilter = null;
  currentToolFilter = 'all';
  currentSortType = 'trending';

  navigateTo('home', false);
  renderCategoryPills();
  renderSubcategoryPills();
  renderAIToolsList();

  const sortSelect = (document.getElementById('sort-select') || document.getElementById('gallery-sort-select')) as HTMLSelectElement | null;
  if (sortSelect) sortSelect.value = 'trending';
  const toolFilterSelect = document.getElementById('tool-filter-select') as HTMLSelectElement | null;
  if (toolFilterSelect) toolFilterSelect.value = 'all';

  if (!skipFetch) {
    loadInitialPrompts();
  }

  if (updateUrl) {
    setTimeout(() => {
      const target = document.getElementById('gallery-section') || document.getElementById('trending-section');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);

    window.history.pushState({ view: 'trending' }, '', '/trending');
    updatePageSEO({
      title: 'Trending AI Prompts & Viral Ideas | PromptsOne',
      description: 'Discover trending and viral AI prompts for ChatGPT and Gemini. Copy verified prompts updated daily.',
      canonicalUrl: 'https://promptsone.com/trending'
    });
  }
}

const ROUTE_PATHS: Record<string, string> = {
  home: '/',
  trending: '/trending',
  search: '/search',
  categories: '/categories',
  collections: '/collections',
  blog: '/blog',
  about: '/about',
  privacy: '/privacy',
  terms: '/terms',
  cookies: '/cookies',
  disclaimer: '/disclaimer',
  contact: '/contact',
  docs: '/docs',
  dashboard: '/dashboard'
};

function handleAppRouting(isInitial = false) {
  if (typeof window !== 'undefined' && window.location.hostname === 'www.promptsone.com') {
    window.location.replace(`https://promptsone.com${window.location.pathname}${window.location.search}${window.location.hash}`);
    return;
  }

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash;

  // 0. Root URL '/' or common aliases ALWAYS explicitly default to HOME VIEW
  if (pathname === '/' || pathname === '' || pathname === '/index.html' || pathname === '/home') {
    if (pathname !== '/') {
      canonicalReplacePath('/', { view: 'home' });
    }
    currentCategoryFilter = null;
    currentSubcategoryFilter = null;
    currentToolFilter = 'all';
    currentSortType = 'popular';
    navigateTo('home', false);
    renderCategoryPills();
    renderSubcategoryPills();
    renderAIToolsList();
    if (!isInitial) ensureHomePromptsLoaded();
    return;
  }

  // Admin panel direct navigation (guard against self-redirect loop)
  if (pathname === '/admin') {
    window.location.replace('/admin.html');
    return;
  }
  if (pathname === '/admin.html') {
    return;
  }

  // Canonical redirects preserving Instagram/tracking query params & hashes
  if (pathname === '/couple-vibes' || pathname === '/couple' || pathname === '/couples') {
    canonicalReplacePath('/couple-prompts', { category: 'Couple Prompts' });
    selectCategoryFilter('Couple Prompts', false, isInitial);
    updatePageSEO({
      title: 'Couple Prompts AI Prompts & Image Ideas | PromptsOne',
      description: 'Discover and copy free Couple Prompts AI prompts for ChatGPT, Gemini, Midjourney and Flux on PromptsOne.',
      canonicalUrl: 'https://promptsone.com/couple-prompts'
    });
    return;
  }
  if (pathname === '/boys' || pathname === '/boy' || pathname === '/boysprompts') {
    canonicalReplacePath('/boys-prompts', { category: 'Boys Prompts' });
    selectCategoryFilter('Boys Prompts', false, isInitial);
    updatePageSEO({
      title: 'Boys Prompts AI Prompts & Image Ideas | PromptsOne',
      description: 'Discover and copy free Boys Prompts AI prompts for ChatGPT, Gemini, Midjourney and Flux on PromptsOne.',
      canonicalUrl: 'https://promptsone.com/boys-prompts'
    });
    return;
  }
  if (pathname === '/girls' || pathname === '/girl' || pathname === '/girlsprompts') {
    canonicalReplacePath('/girls-prompts', { category: 'Girls Prompts' });
    selectCategoryFilter('Girls Prompts', false, isInitial);
    updatePageSEO({
      title: 'Girls Prompts AI Prompts & Image Ideas | PromptsOne',
      description: 'Discover and copy free Girls Prompts AI prompts for ChatGPT, Gemini, Midjourney and Flux on PromptsOne.',
      canonicalUrl: 'https://promptsone.com/girls-prompts'
    });
    return;
  }

  // 1. Backward-compatible hash handling (upgrades old # links while keeping query params)
  if (hash.startsWith('#prompt/')) {
    const promptId = decodeURIComponent(hash.replace('#prompt/', ''));
    window.history.replaceState({ view: 'details', id: promptId }, '', `/prompt/${promptId}${window.location.search}`);
    openPromptDetail(promptId, false);
    return;
  }
  if (hash.startsWith('#blog/')) {
    const blogId = decodeURIComponent(hash.replace('#blog/', ''));
    window.history.replaceState({ view: 'blog-detail', id: blogId }, '', `/blog/${blogId}${window.location.search}`);
    viewBlogPostDetail(blogId, true);
    return;
  }
  if (hash === '#search') {
    window.history.replaceState({ view: 'search' }, '', `/search${window.location.search}`);
    navigateTo('search', false);
    return;
  }
  if (hash === '#collections') {
    window.history.replaceState({ view: 'collections' }, '', `/collections${window.location.search}`);
    navigateTo('collections', false);
    return;
  }
  if (hash === '#blog') {
    window.history.replaceState({ view: 'blog' }, '', `/blog${window.location.search}`);
    navigateTo('blog', false);
    return;
  }
  if (hash === '#contact') {
    window.history.replaceState({ view: 'contact' }, '', `/contact${window.location.search}`);
    navigateTo('contact', false);
    return;
  }
  if (hash === '#about' || hash === '#terms' || hash === '#privacy' || hash === '#cookies' || hash === '#docs' || hash === '#dashboard') {
    const v = hash.slice(1);
    window.history.replaceState({ view: v }, '', `/${v}${window.location.search}`);
    navigateTo(v, false);
    return;
  }

  // 2. Clean HTML5 Path Routing (strip trailing slash cleanly via replaceState, keep query/hash)
  if (pathname.startsWith('/prompt/')) {
    const rawId = pathname.replace('/prompt/', '');
    const promptId = decodeURIComponent(rawId);
    if (promptId) {
      if (window.location.pathname !== `/prompt/${rawId}`) {
        canonicalReplacePath(`/prompt/${rawId}`, { view: 'details', id: promptId });
      }
      openPromptDetail(promptId, false);
      return;
    }
  }
  if (pathname.startsWith('/prompts/')) {
    const promptId = decodeURIComponent(pathname.replace('/prompts/', ''));
    if (promptId) {
      canonicalReplacePath(`/prompt/${promptId}`, { view: 'details', id: promptId });
      openPromptDetail(promptId, false);
      return;
    }
  }
  if (pathname.startsWith('/blog/')) {
    const rawSlug = pathname.replace('/blog/', '');
    const blogId = decodeURIComponent(rawSlug);
    if (blogId) {
      if (window.location.pathname !== `/blog/${rawSlug}`) {
        canonicalReplacePath(`/blog/${rawSlug}`, { view: 'blog-detail', slug: blogId });
      }
      viewBlogPostDetail(blogId, true);
      return;
    }
  }

  if (pathname === '/search') {
    const urlParams = new URLSearchParams(window.location.search);
    const searchQ = urlParams.get('q');
    if (searchQ) {
      const mainInput = document.getElementById('main-search-page-input') as HTMLInputElement | null;
      if (mainInput) mainInput.value = searchQ;
    }
    if (window.location.pathname !== '/search') {
      canonicalReplacePath('/search', { view: 'search' });
    }
    navigateTo('search', false);
    return;
  }

  // Match static paths
  const pathToView: Record<string, string> = {
    '/': 'home',
    '/search': 'search',
    '/categories': 'categories',
    '/collections': 'collections',
    '/blog': 'blog',
    '/contact': 'contact',
    '/about': 'about',
    '/terms': 'terms',
    '/privacy': 'privacy',
    '/cookies': 'cookies',
    '/disclaimer': 'disclaimer',
    '/docs': 'docs',
    '/dashboard': 'dashboard'
  };

  const matchedView = pathToView[pathname];
  if (matchedView) {
    if (window.location.pathname !== pathname) {
      canonicalReplacePath(pathname, { view: matchedView });
    }
    navigateTo(matchedView, false);
    return;
  }

  // 2.5 Special Landing & Sorting Sections (/trending, /featured, /latest)
  if (pathname === '/trending' || pathname === '/treding') {
    if (pathname === '/treding' || window.location.pathname !== '/trending') {
      canonicalReplacePath('/trending', { view: 'trending' });
    }
    navigateToTrending(false, isInitial);
    updatePageSEO({
      title: 'Trending AI Prompts & Viral Ideas | PromptsOne',
      description: 'Discover trending and viral AI prompts for ChatGPT and Gemini. Copy verified prompts updated daily.',
      canonicalUrl: 'https://promptsone.com/trending'
    });
    return;
  }

  if (pathname === '/featured') {
    if (window.location.pathname !== '/featured') canonicalReplacePath('/featured', { view: 'featured' });
    currentCategoryFilter = null;
    currentSubcategoryFilter = null;
    currentToolFilter = 'all';
    currentSortType = 'likes';
    navigateTo('home', false);
    renderCategoryPills();
    renderSubcategoryPills();
    renderAIToolsList();
    const sortSelect = (document.getElementById('sort-select') || document.getElementById('gallery-sort-select')) as HTMLSelectElement | null;
    if (sortSelect) sortSelect.value = 'likes';
    if (!isInitial) loadInitialPrompts();
    updatePageSEO({
      title: 'Featured AI Prompts & Staff Selections | PromptsOne',
      description: 'Explore featured AI prompts hand-picked for maximum image quality and creative fidelity on ChatGPT and Gemini.',
      canonicalUrl: 'https://promptsone.com/featured'
    });
    return;
  }

  if (pathname === '/latest') {
    if (window.location.pathname !== '/latest') canonicalReplacePath('/latest', { view: 'latest' });
    currentCategoryFilter = null;
    currentSubcategoryFilter = null;
    currentToolFilter = 'all';
    currentSortType = 'newest';
    navigateTo('home', false);
    renderCategoryPills();
    renderSubcategoryPills();
    renderAIToolsList();
    const sortSelect = (document.getElementById('sort-select') || document.getElementById('gallery-sort-select')) as HTMLSelectElement | null;
    if (sortSelect) sortSelect.value = 'newest';
    if (!isInitial) loadInitialPrompts();
    updatePageSEO({
      title: 'Latest AI Prompts & Newly Released Creations | PromptsOne',
      description: 'Discover the latest AI prompts and reference images newly added to PromptsOne. Fresh prompts updated daily.',
      canonicalUrl: 'https://promptsone.com/latest'
    });
    return;
  }

  // 3. Dynamic Clean Routing for AI Tools, Categories, and Subcategories
  const rawSegments = pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);

  if (rawSegments.length > 0) {
    const slug1 = decodeURIComponent(rawSegments[0]).toLowerCase();
    const slug2 = rawSegments.length > 1 ? decodeURIComponent(rawSegments[1]).toLowerCase() : null;
    const normalize = (s: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    let matchedTool: any = null;
    const toolsPool = liveAITools.length > 0 ? liveAITools : DEFAULT_AI_TOOLS;
    if (slug1 === 'tool' && slug2) {
      matchedTool = toolsPool.find((t: any) => 
        (t.slug && normalize(t.slug) === normalize(slug2)) || 
        normalize(t.name) === normalize(slug2)
      );
    } else if (rawSegments.length === 1) {
      matchedTool = toolsPool.find((t: any) => 
        (t.slug && normalize(t.slug) === normalize(slug1)) || 
        normalize(t.name) === normalize(slug1)
      );
    }

    if (matchedTool) {
      const canonicalToolSlug = (matchedTool.slug || matchedTool.name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const canonicalToolPath = `/${canonicalToolSlug}`;
      canonicalReplacePath(canonicalToolPath, { tool: matchedTool.name });
      navigateTo('home', false);
      currentToolFilter = matchedTool.name;
      currentCategoryFilter = null;
      currentSubcategoryFilter = null;
      renderAIToolsList();
      if (!isInitial) {
        ensureHomePromptsLoaded();
      } else {
        renderGalleryFromCache();
      }
      updateLoadMoreButton();
      const toolFilterSelect = document.getElementById('tool-filter-select') as HTMLSelectElement;
      if (toolFilterSelect) toolFilterSelect.value = matchedTool.name;
      updatePageSEO({
        title: `${matchedTool.name} AI Prompts & Image Ideas | PromptsOne`,
        description: `Explore and copy free ${matchedTool.name} AI prompts and image ideas on PromptsOne. High-quality engineered prompts for creative AI generation.`,
        canonicalUrl: `https://promptsone.com${canonicalToolPath}`
      });
      return;
    }

    let matchedCat: any = null;
    const catPool = categories.length > 0 ? categories : DEFAULT_CATEGORIES;
    const subPool = subcategories.length > 0 ? subcategories : DEFAULT_SUBCATEGORIES;
    if (slug1 === 'category' && slug2) {
      matchedCat = catPool.find((c: any) => 
        (c.slug && normalize(c.slug) === normalize(slug2)) || 
        normalize(c.name) === normalize(slug2)
      );
    } else if (rawSegments.length === 1) {
      matchedCat = catPool.find((c: any) => 
        (c.slug && normalize(c.slug) === normalize(slug1)) || 
        normalize(c.name) === normalize(slug1)
      );
    }

    let matchedSubcat: any = null;
    if (rawSegments.length === 2 && slug1 !== 'tool' && slug1 !== 'category') {
      const parentCandidate = catPool.find((c: any) =>
        (c.slug && normalize(c.slug) === normalize(slug1)) || normalize(c.name) === normalize(slug1)
      );
      if (parentCandidate) {
        matchedCat = parentCandidate;
        matchedSubcat = subPool.find((s: any) => 
          ((s.slug && normalize(s.slug) === normalize(slug2)) || normalize(s.name) === normalize(slug2)) &&
          (normalize(s.parentCategory || s.parentName || '') === normalize(parentCandidate.name) || !s.parentCategory)
        );
      }
    }

    if (!matchedCat && !matchedSubcat && rawSegments.length === 1) {
      matchedSubcat = subPool.find((s: any) =>
        (s.slug && normalize(s.slug) === normalize(slug1)) || normalize(s.name) === normalize(slug1)
      );
      if (matchedSubcat && (matchedSubcat.parentCategory || matchedSubcat.parentName)) {
        const parentName = matchedSubcat.parentCategory || matchedSubcat.parentName;
        matchedCat = catPool.find((c: any) => normalize(c.name) === normalize(parentName));
      }
    }

    if (matchedSubcat || matchedCat) {
      const catSlugFinal = matchedCat
        ? ((matchedCat.slug && matchedCat.slug !== matchedCat.id) ? matchedCat.slug : matchedCat.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
        : '';
      const subSlugFinal = matchedSubcat
        ? (matchedSubcat.slug || matchedSubcat.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))
        : '';
      const canonicalCatPath = matchedSubcat
        ? (catSlugFinal ? `/${catSlugFinal}/${subSlugFinal}` : `/${subSlugFinal}`)
        : `/${catSlugFinal}`;

      canonicalReplacePath(canonicalCatPath, { category: matchedCat?.name, subcategory: matchedSubcat?.name });

      navigateTo('home', false);
      currentToolFilter = 'all';
      if (matchedCat) currentCategoryFilter = matchedCat.name;
      if (matchedSubcat) currentSubcategoryFilter = matchedSubcat.name;
      renderCategoryPills();
      renderSubcategoryPills();
      if (!isInitial) {
        ensureHomePromptsLoaded();
      } else {
        renderGalleryFromCache();
      }
      const pageTitle = matchedSubcat 
        ? `${matchedSubcat.name} ${matchedCat ? matchedCat.name : ''} AI Prompts | PromptsOne`
        : `${matchedCat.name} AI Prompts & Image Ideas | PromptsOne`;
      const pageDesc = matchedSubcat
        ? `Discover and copy free ${matchedSubcat.name} AI prompts on PromptsOne.`
        : `Discover and copy free ${matchedCat.name} AI prompts for ChatGPT, Gemini, Midjourney and Flux on PromptsOne. High-quality image prompts and ideas.`;
      updatePageSEO({
        title: pageTitle,
        description: pageDesc,
        canonicalUrl: `https://promptsone.com${canonicalCatPath}`
      });
      return;
    }
  }

  // 4. Unmatched path fallback: render true 404 view with noindex
  navigateTo('404', false);
}

window.addEventListener('popstate', () => handleAppRouting(false));
window.addEventListener('hashchange', () => handleAppRouting(false));

function goBackFromPrompt() {
  if (window.history.length > 1 && (window.location.pathname.startsWith('/prompt/') || window.location.hash.startsWith('#prompt/'))) {
    window.history.back();
  } else {
    navigateTo(previousView || 'home');
  }
}

function shareOnWhatsApp() {
  if (!currentSelectedPrompt) return;
  const promptSlug = currentSelectedPrompt.slug || currentSelectedPrompt.id;
  const promptUrl = `${window.location.origin}/prompt/${promptSlug}`;
  const text = encodeURIComponent(`Check out this AI Prompt: "${currentSelectedPrompt.title}"\n${promptUrl}`);
  window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
}

function navigateToCategories() {
  navigateTo('categories', true);
}

async function renderCategoriesDirectory() {
  const container = document.getElementById('categories-directory-content');
  if (!container) return;

  const taxCounts = await fetchTaxonomyCountsCached();
  const activeCats = (categories.length > 0 ? categories : DEFAULT_CATEGORIES)
    .filter((c: any) => c.isActive !== false && c.status !== 'inactive');
  const activeTools = (liveAITools.length > 0 ? liveAITools : DEFAULT_AI_TOOLS)
    .filter((t: any) => t.isActive !== false && t.status !== 'inactive');

  const promptLinksHtml = prompts.slice(0, 200).map(p => {
    const slug = p.slug || p.id;
    return `<a href="/prompt/${slug}" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); openPromptDetail('${slug}');}" class="px-3 py-2 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 text-xs font-semibold text-slate-700 hover:text-emerald-800 transition truncate" title="${escapeHtml(p.title)}">${escapeHtml(p.title)}</a>`;
  }).join('');

  container.innerHTML = `
    <div class="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-card space-y-4">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">PromptsOne Directory</span>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">Browse All AI Prompt Categories &amp; Tools</h1>
          <p class="text-xs sm:text-sm text-slate-500 mt-1">Explore curated prompt collections organized by category, AI generator, and theme.</p>
        </div>
        <a href="/" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); navigateTo('home');}" class="btn by text-xs flex items-center gap-1.5 self-start sm:self-auto">
          <i data-lucide="home" class="w-3.5 h-3.5"></i> Back to Gallery
        </a>
      </div>
    </div>

    <div class="space-y-4">
      <h2 class="text-lg font-bold text-slate-900">Prompt Categories</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        ${activeCats.map((c: any) => {
          const slug = (c.slug && c.slug !== c.id) ? c.slug : c.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          const liveCatCount = taxCounts.cats[c.name];
          const count = typeof liveCatCount === 'number'
            ? liveCatCount
            : (prompts.filter(p => (p.category || '').toLowerCase() === (c.name || '').toLowerCase()).length || c.count || 0);
          return `
            <a href="/${slug}" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); selectCategoryFilter('${c.name}');}" class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-card hover:shadow-card-hover hover:border-emerald-300 transition flex flex-col justify-between gap-3 group">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <i data-lucide="${c.icon || 'folder'}" class="w-5 h-5"></i>
                </div>
                <div>
                  <h3 class="font-bold text-sm text-slate-900 group-hover:text-emerald-700 transition">${escapeHtml(c.name)}</h3>
                  <p class="text-[11px] text-slate-500">${count > 0 ? `${count} prompts` : 'Explore collection'}</p>
                </div>
              </div>
              <span class="text-xs font-bold text-emerald-700 flex items-center gap-1">Browse ${escapeHtml(c.name)} <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i></span>
            </a>
          `;
        }).join('')}
      </div>
    </div>

    <div class="space-y-4">
      <h2 class="text-lg font-bold text-slate-900">AI Image Generators</h2>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
        ${activeTools.map((t: any) => {
          const tSlug = (t.slug || t.name).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          return `
            <a href="/${tSlug}" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); filterByTool('${t.name}');}" class="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-card hover:shadow-card-hover hover:border-blue-300 transition flex items-center justify-between gap-3 group">
              <div>
                <h3 class="font-bold text-sm text-slate-900 group-hover:text-blue-700 transition">${escapeHtml(t.name)} Prompts</h3>
                <p class="text-[11px] text-slate-500">Optimized prompt templates</p>
              </div>
              <i data-lucide="arrow-right" class="w-4 h-4 text-slate-400 group-hover:text-blue-600"></i>
            </a>
          `;
        }).join('')}
      </div>
    </div>

    ${promptLinksHtml ? `
    <div class="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-card space-y-4">
      <h2 class="text-lg font-bold text-slate-900">Complete Prompt Index</h2>
      <p class="text-xs text-slate-500">Direct links to every verified prompt blueprint in the PromptsOne library.</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
        ${promptLinksHtml}
      </div>
    </div>` : ''}
  `;
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function navigateTo(viewName: string, updateUrl = true) {
  if (typeof document !== 'undefined') {
    document.documentElement.removeAttribute('data-boot-view');
  }
  if (viewName === 'notFound') viewName = '404';
  if (activeView !== 'details' && activeView !== viewName) {
    previousView = activeView;
  }
  activeView = viewName;
  document.querySelectorAll('.view-panel').forEach(el => {
    el.classList.add('hidden');
    el.setAttribute('aria-hidden', 'true');
    el.setAttribute('hidden', '');
  });
  const targetView = document.getElementById(`view-${viewName}`);
  if (targetView) {
    targetView.classList.remove('hidden');
    targetView.removeAttribute('aria-hidden');
    targetView.removeAttribute('hidden');
  }

  const stickyBar = document.getElementById('mobile-prompt-sticky-bar');
  if (stickyBar) {
    if (viewName === 'details') stickyBar.classList.remove('hidden');
    else stickyBar.classList.add('hidden');
  }

  // Determine clean canonical URL path (no hash fragments or trailing slashes)
  const cleanCurrentPath = window.location.pathname.replace(/\/+$/, '') || '/';
  let targetPath = ROUTE_PATHS[viewName] || `/${viewName}`;
  if (viewName === 'home' && !updateUrl && cleanCurrentPath !== '/') {
    targetPath = cleanCurrentPath;
  } else if (viewName === 'details') {
    targetPath = currentSelectedPrompt
      ? `/prompt/${currentSelectedPrompt.slug || currentSelectedPrompt.id}`
      : cleanCurrentPath;
  } else if (viewName === 'blog-detail' && cleanCurrentPath.startsWith('/blog/')) {
    targetPath = cleanCurrentPath;
  } else if (viewName === '404') {
    targetPath = cleanCurrentPath;
  }

  if (updateUrl && viewName !== '404') {
    if (window.location.pathname !== targetPath) {
      window.history.pushState({ view: viewName }, '', targetPath);
    }
    // Clean up old hash if present
    if (window.location.hash) {
      window.history.replaceState({ view: viewName }, '', targetPath);
    }
  }

  // Save current path check removed (never override deep-link URLs)
  if (viewName === 'home') {
    ensureHomePromptsLoaded();
  }

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('bg-blue-50', 'text-blue-600', 'font-semibold', 'bg-[#e8f5ec]', 'text-[#2d8a45]');
    btn.classList.add('text-slate-600');
  });
  const activeNavBtn = document.getElementById(`nav-${viewName}`);
  if (activeNavBtn) {
    activeNavBtn.classList.remove('text-slate-600');
    activeNavBtn.classList.add('bg-[#e8f5ec]', 'text-[#2d8a45]', 'font-semibold');
  }

  // Set proper SEO title for pages
  const titles: Record<string, string> = {
    home: 'Free AI Prompts & Image Ideas | PromptsOne',
    search: 'Search Free AI Prompts | PromptsOne',
    categories: 'Browse All AI Prompt Categories & Tools | PromptsOne',
    collections: 'Curated Prompt Collections | PromptsOne',
    blog: 'Blog & Prompting Guides | PromptsOne',
    docs: 'Help Center & FAQ | PromptsOne',
    about: 'About Us | PromptsOne',
    privacy: 'Privacy Policy | PromptsOne',
    terms: 'Terms & Conditions | PromptsOne',
    cookies: 'Cookie Policy | PromptsOne',
    disclaimer: 'Disclaimer | PromptsOne',
    contact: 'Contact & Support Desk | PromptsOne',
    dashboard: 'Creator Workspace | PromptsOne',
    '404': '404 - Page Not Found | PromptsOne'
  };
  const descriptions: Record<string, string> = {
    home: 'Explore free AI prompts and image ideas for ChatGPT, Gemini and more. Discover styles, copy prompts and create.',
    search: 'Search free AI prompts by keyword, tool, and style for ChatGPT, Gemini, Midjourney, and Flux on PromptsOne.',
    categories: 'Browse all AI prompt categories, supported generators, and curated prompt blueprints on PromptsOne.',
    collections: 'Discover curated AI prompt collections and themes for digital artists, designers, and creators on PromptsOne.',
    blog: 'Read expert tutorials, guides, and insights on AI prompt engineering and creative image generation on PromptsOne.',
    docs: 'Find answers, guides, and FAQs about using and sharing AI prompts on PromptsOne.',
    about: 'Learn about PromptsOne, the free AI prompt discovery, sharing, and creative engineering platform.',
    privacy: 'Read the PromptsOne Privacy Policy to understand how we protect and manage your personal data.',
    terms: 'Review the Terms and Conditions for using the PromptsOne platform and community services.',
    cookies: 'Learn how PromptsOne uses cookies and session tracking to provide platform functionality.',
    disclaimer: 'Read the PromptsOne Disclaimer regarding AI-generated outputs, third-party trademarks, and informational use.',
    contact: 'Get in touch with the PromptsOne support and prompt engineering team for help and inquiries.',
    dashboard: 'Manage your submitted prompts and bookmarks in your PromptsOne Creator Workspace.'
  };
  if (titles[viewName] && !(viewName === 'home' && !updateUrl && cleanCurrentPath !== '/')) {
    document.title = titles[viewName];
  }

  // Sync canonical and og tags with clean absolute URLs
  const canonicalEl = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
  const canonicalBase = 'https://promptsone.com';
  const fullCanonical = `${canonicalBase}${targetPath}`;
  if (canonicalEl) {
    canonicalEl.href = fullCanonical;
  }
  const ogUrl = document.querySelector("meta[property='og:url']");
  if (ogUrl) {
    ogUrl.setAttribute('content', fullCanonical);
  }
  const ogTitle = document.querySelector("meta[property='og:title']");
  if (ogTitle && titles[viewName]) {
    ogTitle.setAttribute('content', titles[viewName]);
  }
  const twitterTitle = document.querySelector("meta[name='twitter:title']");
  if (twitterTitle && titles[viewName]) {
    twitterTitle.setAttribute('content', titles[viewName]);
  }
  if (descriptions[viewName]) {
    const metaDesc = document.querySelector("meta[name='description']");
    if (metaDesc) metaDesc.setAttribute('content', descriptions[viewName]);
    const ogDesc = document.querySelector("meta[property='og:description']");
    if (ogDesc) ogDesc.setAttribute('content', descriptions[viewName]);
    const twitterDesc = document.querySelector("meta[name='twitter:description']");
    if (twitterDesc) twitterDesc.setAttribute('content', descriptions[viewName]);
  }

  // Manage meta robots for indexing control (404 = noindex, nofollow; search & auth workspace = noindex, follow)
  const robotsMeta = document.querySelector("meta[name='robots']") as HTMLMetaElement | null;
  if (robotsMeta) {
    if (viewName === '404') {
      robotsMeta.setAttribute('content', 'noindex, nofollow');
    } else if (viewName === 'search' || viewName === 'dashboard') {
      robotsMeta.setAttribute('content', 'noindex, follow');
    } else {
      robotsMeta.setAttribute('content', 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1');
    }
  }

  // Google Analytics 4 SPA Navigation Tracking
  if (typeof (window as any).gtag === 'function') {
    try {
      (window as any).gtag('event', 'page_view', {
        page_title: document.title,
        page_location: fullCanonical,
        page_path: targetPath
      });
    } catch (_) {}
  }

  // Trigger dynamic data loaders (lazy — only fetch when user visits that view)
  if (viewName === 'dashboard') {
    if (!isAuthLoading) {
      loadUserPrompts();
    }
  } else if (viewName === 'categories') {
    if (!homeFeedLoaded) ensureHomePromptsLoaded().then(() => renderCategoriesDirectory());
    else renderCategoriesDirectory();
  } else if (viewName === 'collections') {
    if (!homeFeedLoaded) ensureHomePromptsLoaded().then(() => renderCollectionsPage());
    else renderCollectionsPage();
  } else if (viewName === 'blog') {
    loadBlogs();
  } else if (viewName === 'docs' || ['about', 'privacy', 'terms', 'cookies', 'disclaimer'].includes(viewName)) {
    loadDocs();
  } else if (viewName === 'search') {
    populateFormCategoryOptions();
    ensureSearchCatalogLoaded().then(() => {
      if (activeView === 'search') triggerSearchFilter();
    });
    triggerSearchFilter();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// =============================================================================
// USER WORKSPACE: SUBMISSIONS & DRAFTS
// =============================================================================

let userPrompts: any[] = [];

async function loadUserPrompts() {
  if (isAuthLoading) return;
  if (!currentUser) {
    navigateTo('home');
    openAuthModal('login');
    return;
  }
  const tbody = document.getElementById('user-prompts-tbody');
  if (!tbody) return;
  try {
    const q = query(collection(db, 'prompts'), where('creatorId', '==', currentUser.uid));
    const snap = await getDocs(q);
    userPrompts = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
    
    const countEl = document.getElementById('user-prompt-count');
    if (countEl) countEl.textContent = `${userPrompts.length} prompts`;
    
    if (userPrompts.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-slate-400">You haven't submitted any prompts yet. Submit one above!</td></tr>`;
      return;
    }
    
    tbody.innerHTML = userPrompts.map(p => {
      const statusColors = {
        approved: 'bg-emerald-50 text-emerald-600 border-emerald-100',
        pending: 'bg-amber-50 text-amber-600 border-amber-100',
        draft: 'bg-slate-50 text-slate-600 border-slate-100',
        rejected: 'bg-rose-50 text-rose-600 border-rose-100'
      };
      const statusClass = statusColors[p.status as keyof typeof statusColors] || 'bg-slate-50 text-slate-600 border-slate-100';
      return `
        <tr class="border-b border-slate-100 hover:bg-slate-50/50">
          <td class="p-3">
            <div class="flex items-center gap-2">
              <img src="${optimizeImageUrl(p.image, 'thumb')}" alt="${p.title} thumbnail" class="w-8 h-8 rounded-lg object-cover border" width="32" height="32" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />
              <span class="font-bold text-slate-900">${p.title}</span>
            </div>
          </td>
          <td class="p-3 font-semibold text-slate-600">${p.tool}</td>
          <td class="p-3 text-slate-500">${p.category}</td>
          <td class="p-3">
            <span class="px-2 py-0.5 border text-[10px] font-extrabold rounded-full ${statusClass}">${p.status || 'pending'}</span>
          </td>
          <td class="p-3 text-slate-400 font-semibold">${p.views || 0} views / ${p.likes || 0} likes</td>
          <td class="p-3 text-right space-x-1">
            <button onclick="editUserPrompt('${p.id}')" class="p-1 text-blue-600 hover:bg-blue-50 rounded" title="Edit Prompt"><i data-lucide="edit-3" class="w-4 h-4 inline"></i></button>
            <button onclick="deleteUserPromptConfirm('${p.id}')" class="p-1 text-rose-600 hover:bg-rose-50 rounded" title="Delete Prompt"><i data-lucide="trash-2" class="w-4 h-4 inline"></i></button>
          </td>
        </tr>
      `;
    }).join('');
    if (typeof lucide !== 'undefined') lucide.createIcons();
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="p-8 text-center text-rose-500">Failed to load submissions.</td></tr>`;
  }
}

let userFormImages: string[] = [];

function renderUserFormImages() {
  const grid = document.getElementById('form-images-preview-grid');
  const counter = document.getElementById('form-images-counter');
  if (counter) {
    counter.textContent = `${userFormImages.length} image${userFormImages.length !== 1 ? 's' : ''} added`;
  }
  if (!grid) return;
  if (userFormImages.length === 0) {
    grid.innerHTML = '';
    grid.classList.add('hidden');
    return;
  }
  grid.classList.remove('hidden');
  grid.innerHTML = userFormImages.map((img, idx) => `
    <div class="relative group rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-square flex items-center justify-center p-1">
      <img src="${optimizeImageUrl(img, 'thumb')}" alt="Preview ${idx + 1}" width="96" height="96" loading="lazy" decoding="async" class="max-w-full max-h-full object-contain" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />
      <button type="button" onclick="removeUserFormImage(${idx})" class="absolute top-1 right-1 w-5 h-5 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center text-[10px] shadow transition" title="Remove image">
        <i data-lucide="x" class="w-3 h-3"></i>
      </button>
      ${idx === 0 ? `<span class="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold">Cover</span>` : ''}
    </div>
  `).join('');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function removeUserFormImage(idx: number) {
  if (idx >= 0 && idx < userFormImages.length) {
    userFormImages.splice(idx, 1);
    renderUserFormImages();
  }
}

function addUserImageUrl() {
  const urlInput = document.getElementById('form-image-url') as HTMLInputElement;
  const url = urlInput ? urlInput.value.trim() : '';
  if (!url) {
    showToast('Please enter an image URL first');
    return;
  }
  userFormImages.push(url);
  urlInput.value = '';
  renderUserFormImages();
  showToast('Image URL added!');
}

async function handleUserMultiImageUpload(input: HTMLInputElement) {
  if (!input.files || input.files.length === 0) return;
  const files = Array.from(input.files);
  const btn = document.getElementById('user-upload-img-btn') as HTMLButtonElement;
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<svg class="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg> Uploading...';
  }
  showToast(`Uploading ${files.length} image(s)...`, 'info');
  try {
    for (let i = 0; i < files.length; i++) {
      const url = await uploadToCloudinary(files[i]);
      if (url) userFormImages.push(url);
    }
    input.value = '';
    renderUserFormImages();
    showToast(`${files.length} image(s) uploaded successfully!`, 'success');
  } catch (err: any) {
    showToast(`Upload error: ${err.message}`, 'error');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="upload" class="w-3.5 h-3.5"></i> Upload Files';
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  }
}

function uploadUserMultiImageButton() {
  const fileInput = document.getElementById('form-image-file') as HTMLInputElement;
  if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
    showToast('Please select image files first');
    return;
  }
  handleUserMultiImageUpload(fileInput);
}

function openAddPromptModal() {
  const modal = document.getElementById('add-prompt-modal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.removeAttribute('aria-hidden');
    modal.removeAttribute('hidden');
    document.body.classList.add('modal-scroll-lock');
    const form = document.getElementById('prompt-crud-form') as HTMLFormElement;
    if (form) form.reset();
    const idInput = document.getElementById('form-prompt-id') as HTMLInputElement;
    if (idInput) idInput.value = '';
    const titleEl = document.getElementById('add-modal-title');
    if (titleEl) titleEl.innerText = 'Create New Prompt';
    userFormImages = [];
    renderUserFormImages();
    populateFormCategoryOptions();
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

function openUserSubmitModal() {
  if (!currentUser) {
    openAuthModal('login');
    return;
  }
  openAddPromptModal();
}

async function handleSavePromptForm(e: Event) {
  e.preventDefault();
  const user = auth.currentUser || currentUser;
  if (!user) {
    showToast('Please sign in to submit a prompt');
    openAuthModal('login');
    return;
  }

  const submitBtn = document.getElementById('form-submit-btn') as HTMLButtonElement;
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Saving...';
  }

  const idInput = document.getElementById('form-prompt-id') as HTMLInputElement;
  const id = idInput ? idInput.value.trim() : '';
  const title = (document.getElementById('form-title') as HTMLInputElement)?.value.trim() || '';
  const tool = (document.getElementById('form-tool') as HTMLSelectElement)?.value || 'ChatGPT';
  const category = (document.getElementById('form-category') as HTMLSelectElement)?.value || 'AI Art';
  let manualUrl = (document.getElementById('form-image-url') as HTMLInputElement)?.value.trim() || '';
  if (manualUrl && !userFormImages.includes(manualUrl)) {
    userFormImages.push(manualUrl);
  }
  const promptText = (document.getElementById('form-prompt-text') as HTMLTextAreaElement)?.value.trim() || '';
  const negative = (document.getElementById('form-negative-prompt') as HTMLTextAreaElement)?.value.trim() || '';
  const tagsRaw = (document.getElementById('form-tags') as HTMLInputElement)?.value.trim() || '';
  const tags = tagsRaw ? tagsRaw.split(',').map(t => t.trim()).filter(Boolean) : [];
  const featured = (document.getElementById('form-featured') as HTMLInputElement)?.checked || false;
  const trending = (document.getElementById('form-trending') as HTMLInputElement)?.checked || false;

  if (!title || !promptText) {
    showToast('Title and Prompt text are required');
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Save Prompt'; }
    return;
  }

  // Upload image file to Cloudinary if file was selected and not yet uploaded
  const fileInput = document.getElementById('form-image-file') as HTMLInputElement;
  if (fileInput?.files && fileInput.files.length > 0 && userFormImages.length === 0) {
    try {
      showToast('Uploading prompt images...', 'info');
      for (let i = 0; i < fileInput.files.length; i++) {
        const uploadedUrl = await uploadToCloudinary(fileInput.files[i]);
        if (uploadedUrl) userFormImages.push(uploadedUrl);
      }
    } catch (err: any) {
      showToast(`Image upload failed: ${err.message}`, 'error');
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Save Prompt'; }
      return;
    }
  }

  const finalImages = [...userFormImages];
  const primaryImage = finalImages[0] || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80';
  const status = (currentUserRole === 'admin' || user.email === 'gangareddynaredla24925@gmail.com' || user.email === 'localride369@gmail.com') ? 'approved' : 'pending';

  const basePromptSlug = generateSlug(title) || `prompt-${Date.now()}`;
  let promptSlug = basePromptSlug;
  let slugCounter = 2;
  while (prompts.some(p => p.id !== id && (p.slug || '').toLowerCase() === promptSlug)) {
    promptSlug = `${basePromptSlug}-${slugCounter++}`;
  }

  try {
    if (id) {
      await updateDoc(doc(db, 'prompts', id), {
        title, slug: promptSlug, tool, category,
        image: primaryImage,
        images: finalImages,
        prompt: promptText, negative, tags, featured, trending,
        updatedAt: serverTimestamp()
      });
      showToast('Prompt updated successfully!');
    } else {
      try {
        await addDoc(collection(db, 'prompts'), {
          title, slug: promptSlug, tool, category,
          image: primaryImage,
          images: finalImages,
          prompt: promptText, negative, tags, featured, trending,
          status,
          views: 0, likes: 0, downloads: 0, copyCount: 0, chatgptClicks: 0, geminiClicks: 0,
          creator: user.displayName || user.email?.split('@')[0] || 'PromptsOne Creator',
          creatorId: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        showToast(status === 'approved' ? 'Prompt published!' : 'Prompt submitted for review!');
      } catch (innerErr: any) {
        if (status === 'approved' && innerErr?.message?.toLowerCase().includes('permission')) {
          await addDoc(collection(db, 'prompts'), {
            title, slug: promptSlug, tool, category,
            image: primaryImage,
            images: finalImages,
            prompt: promptText, negative, tags, featured, trending,
            status: 'pending',
            views: 0, likes: 0, downloads: 0, copyCount: 0, chatgptClicks: 0, geminiClicks: 0,
            creator: user.displayName || user.email?.split('@')[0] || 'PromptsOne Creator',
            creatorId: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });
          showToast('Prompt submitted for review! Admin will review it shortly.');
        } else {
          throw innerErr;
        }
      }
    }

    invalidateAllFeedCaches();
    closeModal('add-prompt-modal');
    loadUserPrompts();
  } catch (err: any) {
    console.error('Submission error:', err);
    showToast(`Submission failed: ${err.message}`);
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Save Prompt';
    }
  }
}

function editUserPrompt(id: string) {
  const p = userPrompts.find(x => x.id === id);
  if (!p) return;
  openAddPromptModal();
  const titleEl = document.getElementById('add-modal-title');
  if (titleEl) titleEl.innerText = 'Edit Prompt';
  
  (document.getElementById('form-prompt-id') as HTMLInputElement).value = p.id;
  (document.getElementById('form-title') as HTMLInputElement).value = p.title || '';
  (document.getElementById('form-tool') as HTMLSelectElement).value = p.tool || 'ChatGPT';
  (document.getElementById('form-category') as HTMLSelectElement).value = p.category || '';
  (document.getElementById('form-image-url') as HTMLInputElement).value = '';
  (document.getElementById('form-prompt-text') as HTMLTextAreaElement).value = p.prompt || '';
  (document.getElementById('form-negative-prompt') as HTMLTextAreaElement).value = p.negative || '';
  (document.getElementById('form-tags') as HTMLInputElement).value = (p.tags || []).join(', ');

  userFormImages = (p.images && Array.isArray(p.images) && p.images.length > 0)
    ? [...p.images]
    : (p.image ? [p.image] : []);
  renderUserFormImages();
}

function deleteUserPromptConfirm(id: string) {
  if (confirm('Are you sure you want to delete this prompt submission?')) {
    deleteDoc(doc(db, 'prompts', id))
      .then(() => {
        showToast('Prompt deleted successfully');
        loadUserPrompts();
      })
      .catch((err) => {
        showToast(`Failed to delete: ${err.message}`);
      });
  }
}

// =============================================================================
// BLOG CMS RENDERERS
// =============================================================================

function filterPublishedBlogs(allPosts: any[]): any[] {
  const now = new Date();
  return allPosts.filter((p: any) => {
    if (p.status === 'published') return true;
    if (p.status === 'scheduled' && p.publishDate) {
      const pubDate = p.publishDate.seconds ? new Date(p.publishDate.seconds * 1000) : new Date(p.publishDate);
      return pubDate <= now;
    }
    return false;
  });
}

function serializeBlogForCache(b: any): any {
  const { timestamp, publishDate, ...rest } = b;
  return {
    ...rest,
    timestamp: timestamp?.seconds ? { seconds: timestamp.seconds } : (timestamp ?? null),
    publishDate: publishDate?.seconds ? { seconds: publishDate.seconds } : (publishDate ?? null)
  };
}

async function fetchBlogsCached(forceRefresh = false): Promise<any[]> {
  const CACHE_KEY = 'promptsone_cache_v1_blogs';
  if (!forceRefresh) {
    const cached = getCachedData<any[]>(CACHE_KEY, PROMPTS_CACHE_TTL_MS);
    if (cached) return cached;
  }
  const q = query(collection(db, 'blogs'), orderBy('timestamp', 'desc'), limit(40));
  const snap = await getDocs(q);
  const allPosts = snap.docs.map(d => serializeBlogForCache({ id: d.id, ...(d.data() as any) }));
  setCachedData(CACHE_KEY, allPosts);
  return allPosts;
}

async function loadBlogs(forceRefresh = false) {
  const grid = document.getElementById('blog-posts-grid');
  const homeFeaturedGrid = document.getElementById('homepage-featured-blogs');
  const hasVisibleHomeWidget = isVisibleContainer('homepage-featured-blogs');
  if (activeView !== 'blog' && !hasVisibleHomeWidget && !forceRefresh) {
    return;
  }
  try {
    const allPosts = await fetchBlogsCached(forceRefresh);
    const posts = filterPublishedBlogs(allPosts);
    
    // Render on main blog page grid
    if (grid) {
      if (posts.length === 0) {
        grid.innerHTML = `<div class="col-span-full text-center text-slate-400 py-12">No blog posts available.</div>`;
      } else {
        grid.innerHTML = posts.map((p: any) => {
          const hasImg = !!p.featuredImage;
          const imgTag = hasImg
            ? `<img src="${optimizeImageUrl(p.featuredImage, 'card')}" alt="${p.title}" class="w-full h-44 object-cover" width="400" height="176" loading="lazy" decoding="async" onerror="this.onerror=null; this.style.display='none'; this.nextElementSibling.classList.remove('hidden');" />`
            : '';
          const placeholderDiv = `<div class="${hasImg ? 'hidden' : ''} w-full h-44 bg-blue-50 flex items-center justify-center text-blue-400"><svg xmlns="http://www.w3.org/2000/svg" class="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg></div>`;
          const cleanSlug = p.slug || p.id;
          return `
            <a href="/blog/${cleanSlug}" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); viewBlogPostDetail('${cleanSlug}');}" class="bg-white rounded-2xl border border-slate-200/90 shadow-card hover:shadow-card-hover hover:border-emerald-300 transition duration-300 overflow-hidden cursor-pointer flex flex-col justify-between block group text-inherit no-underline">
              <div>
                <div class="relative w-full overflow-hidden bg-slate-50">
                  ${imgTag}
                  ${placeholderDiv}
                </div>
                <div class="p-4 sm:p-5 space-y-2">
                  <span class="inline-block px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[10px] font-extrabold uppercase tracking-wider">${p.category || 'Tutorial'}</span>
                  <h3 class="font-bold text-sm sm:text-base text-slate-900 leading-snug line-clamp-2 group-hover:text-emerald-700 transition">${p.title}</h3>
                  <p class="text-xs text-slate-500 leading-relaxed line-clamp-3">${p.summary || ''}</p>
                </div>
              </div>
              <div class="p-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-semibold">
                <span class="flex items-center gap-1.5"><i data-lucide="user" class="w-3.5 h-3.5 text-emerald-600"></i> By ${p.author || 'PromptsOne Team'}</span>
                <span class="flex items-center gap-1.5"><i data-lucide="clock" class="w-3.5 h-3.5 text-slate-400"></i> ${p.readingTime || '5 min read'}</span>
              </div>
            </a>
          `;
        }).join('');
      }
    }

    // Render on homepage sidebar featured blogs widget only if visible
    if (homeFeaturedGrid && hasVisibleHomeWidget) {
      const featured = posts.slice(0, 3);
      if (featured.length === 0) {
        homeFeaturedGrid.innerHTML = `<div class="text-slate-400 text-[11px] text-center py-2">No featured articles yet.</div>`;
      } else {
        homeFeaturedGrid.innerHTML = featured.map((p: any) => {
          const imgHtml = p.featuredImage
            ? `<img src="${optimizeImageUrl(p.featuredImage, 'thumb')}" alt="${p.title}" width="40" height="40" loading="lazy" decoding="async" class="w-10 h-10 rounded-lg object-cover shrink-0" onerror="this.onerror=null; this.style.display='none'; this.nextElementSibling.classList.remove('hidden');" />`
            : '';
          const placeholderHtml = `<div class="${p.featuredImage ? 'hidden' : ''} w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0 text-blue-400"><svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" /></svg></div>`;
          const cleanSlug = p.slug || p.id;
          return `
            <a href="/blog/${cleanSlug}" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); viewBlogPostDetail('${cleanSlug}');}" class="flex items-center gap-3 p-2 rounded-xl border border-slate-100 hover:border-emerald-200 hover:bg-emerald-50/30 cursor-pointer transition text-inherit no-underline group">
              <div class="relative overflow-hidden shrink-0">
                ${imgHtml}
                ${placeholderHtml}
              </div>
              <div class="min-w-0 flex-1">
                <h4 class="font-bold text-xs text-slate-900 truncate group-hover:text-emerald-700 transition" title="${p.title}">${p.title}</h4>
                <span class="text-[9px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.5 rounded">${p.category || 'Tutorial'}</span>
                <span class="text-[9px] text-slate-400 font-medium ml-1">&middot; ${p.readingTime || '5 min read'}</span>
              </div>
            </a>
          `;
        }).join('');
      }
    }
    if (typeof lucide !== 'undefined') lucide.createIcons();
  } catch (err) {
    if (grid) grid.innerHTML = `<div class="col-span-full text-center text-rose-500 py-8">Failed to load blog posts.</div>`;
    if (homeFeaturedGrid) homeFeaturedGrid.innerHTML = `<div class="text-[10px] text-center text-rose-500 py-2">Failed to load articles.</div>`;
  }
}

async function viewBlogPostDetail(idOrSlug: string, fromRouteHandler = false) {
  const cleanIdOrSlug = decodeURIComponent(idOrSlug || '').replace(/\/+$/, '').trim();
  const blogSlugPath = `/blog/${cleanIdOrSlug}`;
  if (!fromRouteHandler && window.location.pathname.replace(/\/+$/, '') !== blogSlugPath) {
    window.history.pushState({ view: 'blog-detail', slug: cleanIdOrSlug }, '', blogSlugPath);
  }
  navigateTo('blog-detail', false);
  const contentEl = document.getElementById('blog-detail-content');
  const relatedEl = document.getElementById('blog-related-posts-container');
  if (!contentEl) return;

  const hasPrerenderedArticle = !!contentEl.querySelector('h1');
  if (!hasPrerenderedArticle) {
    contentEl.innerHTML = `<div class="text-center py-12 text-slate-400"><i data-lucide="loader-2" class="w-8 h-8 animate-spin mx-auto mb-2 text-emerald-600"></i> Loading post...</div>`;
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
  
  try {
    let p: any = null;
    let actualDocId = cleanIdOrSlug;

    // 1. Check cached blogs list & per-slug cache first (0 Firestore reads)
    const cachedBlogsList = getCachedData<any[]>('promptsone_cache_v1_blogs', PROMPTS_CACHE_TTL_MS);
    if (cachedBlogsList) {
      const hit = cachedBlogsList.find(b => b.id === cleanIdOrSlug || (b.slug && b.slug.toLowerCase() === cleanIdOrSlug.toLowerCase()));
      if (hit) {
        p = hit;
        actualDocId = hit.id;
      }
    }
    if (!p) {
      const perBlogCached = getCachedData<any>(`promptsone_blog_v1_${cleanIdOrSlug.toLowerCase()}`, PROMPTS_CACHE_TTL_MS);
      if (perBlogCached) {
        p = perBlogCached;
        actualDocId = perBlogCached.id || cleanIdOrSlug;
      }
    }

    // 2. Fallback to bounded Firestore lookup on cache miss
    if (!p) {
      const d = await getDoc(doc(db, 'blogs', cleanIdOrSlug));
      if (d.exists()) {
        p = serializeBlogForCache({ id: d.id, ...(d.data() as any) });
        actualDocId = d.id;
      } else {
        const slugQuery = query(collection(db, 'blogs'), where('slug', '==', cleanIdOrSlug), limit(1));
        const slugSnap = await getDocs(slugQuery);
        if (!slugSnap.empty) {
          const found = slugSnap.docs[0];
          p = serializeBlogForCache({ id: found.id, ...(found.data() as any) });
          actualDocId = found.id;
        }
      }
      if (p) {
        setCachedData(`promptsone_blog_v1_${(p.slug || actualDocId).toLowerCase()}`, p);
      }
    }

    if (!p) {
      navigateTo('404', false);
      return;
    }

    const cleanSlug = p.slug || actualDocId;
    const blogUrl = `https://promptsone.com/blog/${encodeURIComponent(cleanSlug)}`;

    // Canonicalize URL without losing query parameters (preserve fbclid/igshid/utm_* on Instagram links)
    canonicalReplacePath(`/blog/${cleanSlug}`, { view: 'blog-detail', id: actualDocId });

    // SEO optimizations: set Page Title & Meta tags dynamically
    updatePageSEO({
      title: `${p.seoTitle || p.title} | PromptsOne Blog`,
      description: p.seoDesc || p.summary || p.title,
      canonicalUrl: blogUrl,
      image: p.featuredImage || 'https://promptsone.com/logo.png',
      ogType: 'article'
    });

    // Dynamic BlogPosting & BreadcrumbList Schema.org JSON-LD
    let blogLd = document.getElementById('blog-dynamic-ld') as HTMLScriptElement | null;
    if (!blogLd) {
      blogLd = document.createElement('script');
      blogLd.id = 'blog-dynamic-ld';
      blogLd.type = 'application/ld+json';
      document.head.appendChild(blogLd);
    }
    const pubDateIso = p.publishDate?.seconds 
      ? new Date(p.publishDate.seconds * 1000).toISOString()
      : (p.timestamp?.seconds ? new Date(p.timestamp.seconds * 1000).toISOString() : new Date().toISOString());

    blogLd.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BlogPosting",
          "headline": p.title,
          "description": p.seoDesc || p.summary || '',
          "image": p.featuredImage || "https://promptsone.com/logo.png",
          "datePublished": pubDateIso,
          "dateModified": pubDateIso,
          "author": {
            "@type": "Person",
            "name": p.author || "PromptsOne Team"
          },
          "publisher": {
            "@type": "Organization",
            "name": "PromptsOne",
            "logo": {
              "@type": "ImageObject",
              "url": "https://promptsone.com/logo.png"
            }
          },
          "mainEntityOfPage": blogUrl
        },
        {
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://promptsone.com/" },
            { "@type": "ListItem", "position": 2, "name": "Blog", "item": "https://promptsone.com/blog" },
            { "@type": "ListItem", "position": 3, "name": p.title, "item": blogUrl }
          ]
        }
      ]
    });

    const displayDate = p.publishDate?.seconds 
      ? new Date(p.publishDate.seconds * 1000).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
      : p.timestamp?.seconds ? new Date(p.timestamp.seconds * 1000).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '';

    contentEl.innerHTML = `
      <div class="space-y-6">
        <div>
          <span class="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[11px] font-extrabold uppercase tracking-wider mb-3">${p.category || 'AI News'}</span>
          <h1 class="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 leading-tight tracking-tight">${p.title}</h1>
        </div>
        <div class="flex items-center gap-3 text-xs sm:text-sm text-slate-500 font-medium flex-wrap border-b border-slate-100 pb-4">
          <span class="flex items-center gap-1.5"><i data-lucide="user" class="w-4 h-4 text-emerald-600"></i> By <strong>${p.author || 'Admin'}</strong></span>
          <span>&middot;</span>
          <span class="flex items-center gap-1.5"><i data-lucide="clock" class="w-4 h-4 text-slate-400"></i> ${p.readingTime || '5 min read'}</span>
          <span>&middot;</span>
          <span class="flex items-center gap-1.5"><i data-lucide="calendar" class="w-4 h-4 text-slate-400"></i> ${displayDate}</span>
        </div>
        ${p.featuredImage ? `<div class="rounded-2xl overflow-hidden border border-slate-200 shadow-sm"><img src="${optimizeImageUrl(p.featuredImage, 'hero')}" alt="${p.title}" width="800" height="460" loading="eager" fetchpriority="high" decoding="async" class="w-full max-h-[460px] object-cover" onerror="this.onerror=null;this.remove()" /></div>` : ''}
        <div class="prose blog-content max-w-none text-slate-700 leading-relaxed pt-2">
          ${sanitizeHtml(p.contentHTML || '')}
        </div>
      </div>
    `;

    // Render Related Articles Sidebar Widget from cached blogs list (avoids re-reading entire blogs collection)
    if (relatedEl) {
      try {
        const allRelated = await fetchBlogsCached(false);
        const filteredRelated = filterPublishedBlogs(allRelated)
          .filter(item => item.id !== actualDocId && item.category === p.category)
          .slice(0, 4);

        if (filteredRelated.length === 0) {
          relatedEl.innerHTML = `<div class="text-xs text-slate-400 text-center py-4">No related articles yet.</div>`;
        } else {
          relatedEl.innerHTML = filteredRelated.map(item => {
            const relSlug = item.slug || item.id;
            return `
            <a href="/blog/${relSlug}" aria-label="Read article: ${item.title}" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); viewBlogPostDetail('${relSlug}');}" class="flex items-center gap-3 p-2 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 cursor-pointer transition text-inherit no-underline">
              <img src="${item.featuredImage ? optimizeImageUrl(item.featuredImage, 'thumb') : FALLBACK_PROMPT_IMAGE}" alt="${item.title}" width="40" height="40" loading="lazy" decoding="async" class="w-10 h-10 rounded-lg object-cover shrink-0" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />
              <div class="min-w-0">
                <h4 class="font-bold text-xs text-slate-900 truncate" title="${item.title}">${item.title}</h4>
                <span class="text-[9px] text-slate-400 font-medium">${item.category || 'Tutorial'} &middot; ${item.readingTime || '5 min read'}</span>
              </div>
            </a>
          `;
          }).join('');
        }
      } catch {
        relatedEl.innerHTML = `<div class="text-xs text-slate-400 text-center py-4">Failed to load related articles.</div>`;
      }
    }

    if (typeof lucide !== 'undefined') lucide.createIcons();
  } catch (err) {
    contentEl.innerHTML = `<div class="text-center py-12 text-rose-500">Failed to load post details.</div>`;
  }
}

// =============================================================================
// DOCUMENTATION / FAQ & STATIC PAGES
// =============================================================================

async function loadDocs() {
  const container = document.getElementById('docs-content');
  
  // High quality default legal contents as production fallbacks
  const legalDefaults: Record<string, { title: string; contentHTML: string }> = {
    privacy: {
      title: 'Privacy Policy & Cookie Disclosures',
      contentHTML: `
        <div class="space-y-6">
          <p class="text-xs text-slate-500 font-semibold">Last Updated: November 30, 2026 | Effective Date: November 30, 2026</p>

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
            <p>If you have any questions or inquiries regarding this Privacy Policy or our advertising practices, reach out to our team at <a href="mailto:promptsone@gmail.com" class="text-emerald-700 font-bold hover:underline">promptsone@gmail.com</a>.</p>
          </section>
        </div>
      `
    },
    terms: {
      title: 'Terms of Service',
      contentHTML: `
        <div class="space-y-6">
          <p class="text-xs text-slate-500 font-semibold">Last Updated: November 30, 2026 | Effective Date: November 30, 2026</p>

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
            <p>When submitting prompts or uploading reference media to PromptsOne, you warrant that your submission does not infringe upon third-party rights, contains no malicious strings, and grants PromptsOne a royalty-free license to host and index the submission.</p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">4. Third-Party AI Services Disclaimer</h2>
            <p>PromptsOne is an independent prompt engineering resource. We are not affiliated with OpenAI, Google, Midjourney Inc., Black Forest Labs, Anthropic, or Adobe. Usage of external tools is governed by their respective acceptable use policies.</p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">5. Limitation of Liability</h2>
            <p>All prompts and blueprints are provided "AS IS" without warranty of specific output results due to the evolving nature of AI models.</p>
          </section>
        </div>
      `
    },
    cookies: {
      title: 'Cookie Policy',
      contentHTML: `
        <div class="space-y-6">
          <p class="text-xs text-slate-500 font-semibold">Last Updated: November 30, 2026 | Effective Date: November 30, 2026</p>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">1. What are Cookies?</h2>
            <p>Cookies are small text files placed on your computer or mobile device to make websites work efficiently, remember your preferences, and support third-party analytics and advertising services.</p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">2. How PromptsOne Uses Cookies</h2>
            <ul class="list-disc pl-5 space-y-1.5 text-slate-700 text-xs sm:text-sm">
              <li><strong>Strictly Necessary Cookies:</strong> Essential for Firebase Authentication session validation and security checks.</li>
              <li><strong>Advertising &amp; AdSense Cookies:</strong> Set by our partner Google AdSense to serve relevant commercial ads, prevent repetitive ads, and detect invalid traffic.</li>
              <li><strong>Analytics Cookies:</strong> Used by Google Analytics to help us understand visitor search patterns and improve platform navigation.</li>
            </ul>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">3. Opting Out</h2>
            <p>You can manage cookies in your browser settings or opt out of personalized ads via <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer" class="text-emerald-700 font-bold hover:underline">Google Ads Settings</a> and <a href="http://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer" class="text-emerald-700 font-bold hover:underline">AboutAds.info</a>.</p>
          </section>
        </div>
      `
    },
    about: {
      title: 'About PromptsOne',
      contentHTML: `
        <div class="space-y-6">
          <p class="text-xs text-slate-500 font-semibold">Free AI Prompt Discovery, Reference Images &amp; Creative Engineering Hub</p>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">Our Mission</h2>
            <p>PromptsOne (<a href="https://promptsone.com/" class="text-emerald-700 font-bold hover:underline">https://promptsone.com/</a>) was established to make high-quality, production-ready artificial intelligence prompt engineering 100% free, transparent, and accessible to creators, designers, marketers, and researchers worldwide.</p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">What We Do</h2>
            <p>Generative AI image models — including ChatGPT, Google Gemini, Midjourney, and Flux — require precise syntax, negative parameters, and model settings to produce photorealistic results. PromptsOne curates tested prompt blueprints with high-resolution reference images, negative prompts, aspect ratio settings, and our 1-click facial identity preservation tool.</p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">Editorial Standards &amp; Free License</h2>
            <p>Every prompt published in our public library is tested for quality and adherence. All prompts are completely free for personal and commercial creative generation.</p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">Contact Us</h2>
            <p>For questions, support, or partnership inquiries, reach out to our team at <a href="mailto:promptsone@gmail.com" class="text-emerald-700 font-bold hover:underline">promptsone@gmail.com</a>.</p>
          </section>
        </div>
      `
    },
    disclaimer: {
      title: 'Disclaimer & AI Usage Notice',
      contentHTML: `
        <div class="space-y-6">
          <p class="text-xs text-slate-500 font-semibold">Last Updated: December 7, 2026 | Effective Date: December 7, 2026</p>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">1. General Information &amp; Educational Purpose</h2>
            <p>All content, AI prompt templates, creative guides, and reference images published on PromptsOne (<a href="https://promptsone.com/" class="text-emerald-700 font-bold hover:underline">https://promptsone.com/</a>) are provided strictly for general informational, educational, and creative inspiration purposes. While we test and curate prompts carefully, AI image and text models are probabilistic systems whose outputs vary across model versions, seeds, and user inputs.</p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">2. No Professional or Guarantee of Specific Output</h2>
            <p>PromptsOne makes no warranties regarding the exact visual or textual results produced when executing our prompts on third-party AI tools. We are not liable for any variations, inaccuracies, or unexpected outputs generated by external artificial intelligence platforms.</p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">3. Third-Party Trademarks &amp; Non-Affiliation</h2>
            <p>PromptsOne is an independent prompt engineering and inspiration platform. All third-party product names, logos, and brands — including ChatGPT / OpenAI, Google Gemini / Imagen, Midjourney, Flux, Claude / Anthropic, Ideogram, and Leonardo AI — are property of their respective owners. Reference to these tools does not imply endorsement, sponsorship, or affiliation.</p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">4. External Links &amp; Advertising Disclosure</h2>
            <p>PromptsOne contains outbound links to external AI tools and displays advertisements served by Google AdSense and partner networks. We do not control or assume responsibility for the content, privacy policies, or practices of external websites or advertisers. Please review our <a href="/privacy" class="text-emerald-700 font-bold hover:underline">Privacy Policy</a> and <a href="/terms" class="text-emerald-700 font-bold hover:underline">Terms &amp; Conditions</a> for complete details.</p>
          </section>

          <section class="space-y-2">
            <h2 class="text-base sm:text-lg font-bold text-slate-800">5. Contact Information</h2>
            <p>If you notice any copyright concern, broken prompt, or policy issue, please contact us at <a href="mailto:promptsone@gmail.com" class="text-emerald-700 font-bold hover:underline">promptsone@gmail.com</a>.</p>
          </section>
        </div>
      `
    }
  };

  try {
    const CACHE_KEY = 'promptsone_cache_v1_static_pages';
    let pages = getCachedData<any[]>(CACHE_KEY, CONFIG_CACHE_TTL_MS);
    if (!pages) {
      const snap = await getDocs(collection(db, 'staticPages'));
      pages = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      setCachedData(CACHE_KEY, pages);
    }
    
    // Inject fetched page content or use default values if pages are not found, empty, or outdated
    const pageKeys: Array<'about' | 'privacy' | 'terms' | 'cookies' | 'disclaimer'> = ['about', 'privacy', 'terms', 'cookies', 'disclaimer'];
    pageKeys.forEach(key => {
      const el = document.getElementById(`${key}-content-area`);
      if (el) {
        const found = pages.find(p => p.id === key);
        let rawHtml = found?.contentHTML ? found.contentHTML : '';
        // Automatically sanitize and replace any legacy brand names like PromptMitra or PromptVerse
        rawHtml = rawHtml
          .replace(/PromptMitra/gi, 'PromptsOne')
          .replace(/Prompt\s+Mitra/gi, 'PromptsOne')
          .replace(/PromptVerse/gi, 'PromptsOne')
          .replace(/Prompt\s+Verse/gi, 'PromptsOne');

        // If the database document is a tiny placeholder (e.g. "<p>About PromptVerse details go here...</p>"), use our rich legal default
        const isPlaceholder = !rawHtml || rawHtml.length < 80 || rawHtml.includes('details go here') || rawHtml.includes('go here...');
        const finalTitle = (found && !found.title.includes('Mitra')) ? found.title : legalDefaults[key].title;
        const finalHtml = isPlaceholder ? legalDefaults[key].contentHTML : sanitizeHtml(rawHtml);

        el.innerHTML = `
          <div class="space-y-4">
            <div class="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">PromptsOne Legal & Resources</span>
                <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-2">${finalTitle}</h1>
              </div>
              <button onclick="navigateTo('home')" class="btn by text-xs flex items-center gap-1.5">
                <i data-lucide="home" class="w-3.5 h-3.5"></i> Back to Home
              </button>
            </div>
            <div class="prose blog-content max-w-none text-slate-700 leading-relaxed pt-2">
              ${finalHtml}
            </div>
          </div>
        `;
      }
    });

    if (container) {
      const faqPages = pages.filter((p: any) => p.id.startsWith('faq_') || p.category === 'faq' || p.category === 'help');
      if (faqPages.length === 0) {
        const defaultFaqs = [
          {
            q: "What is PromptsOne?",
            a: "PromptsOne is a free AI prompt discovery and creative engineering platform. We curate high-quality, production-ready prompts, negative exclusions, and generation parameters for ChatGPT, Google Gemini, Midjourney, Flux, Claude, and more."
          },
          {
            q: "How do I recreate an AI image with my own face or photo?",
            a: "Click 'Copy Main + Negative Prompt' on any prompt page, open Google Gemini or ChatGPT, upload your clear front-facing photo, and paste the prompt. The appended instruction ensures the AI preserves your facial identity and features."
          },
          {
            q: "Are prompts on PromptsOne free for commercial and personal use?",
            a: "Yes. All curated and community prompts on PromptsOne are 100% free to copy, modify, and use for commercial, personal, and artistic projects with no hidden fees or royalties."
          },
          {
            q: "What is a Negative Prompt and why is it important?",
            a: "A negative prompt tells the AI image model what elements to avoid (such as blurry details, distorted anatomy, text artifacts, and bad proportions). Using negative prompts drastically increases the quality and realism of generated outputs."
          },
          {
            q: "How does 1-click ChatGPT and Gemini image generation work?",
            a: "When you click 'Try ChatGPT' or 'Try Gemini', PromptsOne automatically copies the optimized prompt (with facial identity preservation instructions) to your clipboard and opens the AI generator directly in a new tab."
          },
          {
            q: "Which AI models and image generators are supported?",
            a: "PromptsOne supports all modern generative models including ChatGPT (DALL-E 3 / GPT-4o), Google Gemini (Imagen 3), Midjourney (v6+), Black Forest Labs Flux.1, Claude, Ideogram, and Leonardo AI."
          },
          {
            q: "How do I bookmark and organize my favorite prompts?",
            a: "Click the bookmark icon on any prompt card or detail page. Your saved prompts are stored locally and synced to your profile when signed in, allowing easy 1-click access anytime."
          },
          {
            q: "Can I submit my own AI prompts to the community?",
            a: "Yes! Sign in with your Google or email account, visit your Creator Workspace Dashboard, enter your prompt, negative parameters, tags, and reference image, and submit it for community review."
          }
        ];
        container.innerHTML = defaultFaqs.map(faq => `
          <div class="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-2 hover:border-blue-200 transition">
            <h3 class="font-bold text-sm text-slate-900">${faq.q}</h3>
            <p class="text-xs text-slate-600 leading-relaxed">${faq.a}</p>
          </div>
        `).join('');
      } else {
        container.innerHTML = faqPages.map((p: any) => `
          <div class="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-2">
            <h3 class="font-bold text-sm text-slate-900">${p.title}</h3>
            <div class="text-xs text-slate-500 leading-relaxed">${p.contentHTML}</div>
          </div>
        `).join('');
      }
    }
  } catch (err) {
    // Fail-safe defaults on error
    const pageKeys: Array<'about' | 'privacy' | 'terms' | 'cookies'> = ['about', 'privacy', 'terms', 'cookies'];
    pageKeys.forEach(key => {
      const el = document.getElementById(`${key}-content-area`);
      if (el) {
        el.innerHTML = `<h1 class="text-2xl font-bold text-slate-900 mb-2">${legalDefaults[key].title}</h1><div class="prose max-w-none text-slate-600">${legalDefaults[key].contentHTML}</div>`;
      }
    });
  }
}

// =============================================================================
// CONTACT FORM SUBMISSIONS
// =============================================================================

async function handleContactSubmit(e: Event) {
  e.preventDefault();
  const name = (document.getElementById('contact-name') as HTMLInputElement).value.trim();
  const email = (document.getElementById('contact-email') as HTMLInputElement).value.trim();
  const subject = (document.getElementById('contact-subject') as HTMLInputElement).value.trim();
  const message = (document.getElementById('contact-message') as HTMLInputElement).value.trim();
  
  if (!name || !email || !subject || !message) {
    showToast('All fields are required');
    return;
  }
  
  try {
    await addDoc(collection(db, 'contactSubmissions'), {
      name, email, subject, message,
      status: 'new',
      notes: '',
      timestamp: serverTimestamp()
    });
    showToast('Your message has been sent successfully!');
    (e.target as HTMLFormElement).reset();
  } catch (err: any) {
    showToast(`Failed to send message: ${err.message}`);
  }
}

// =============================================================================
// DYNAMIC THIRD-PARTY TRACKING INTEGRATIONS
// =============================================================================

async function injectThirdPartyScripts() {
  try {
    let data = cachedSiteSettingsData;
    if (!data) {
      const cached = getCachedData<any>('promptsone_cache_v1_site_configs', CONFIG_CACHE_TTL_MS);
      data = cached?.site || null;
    }
    if (!data) {
      const snap = await getDoc(doc(db, 'settings', 'site'));
      if (!snap.exists()) return;
      data = snap.data();
    }
    
    // 1. Google Analytics (GA4)
    if (data.ga4Id) {
      const script = document.createElement('script');
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${data.ga4Id}`;
      document.head.appendChild(script);
      
      const inlineScript = document.createElement('script');
      inlineScript.innerHTML = `
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${data.ga4Id}');
      `;
      document.head.appendChild(inlineScript);
    }

    // 2. Microsoft Clarity
    if (data.clarityId) {
      const clarityScript = document.createElement('script');
      clarityScript.innerHTML = `
        (function(c,l,a,r,i,t,y){
            c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
            t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
            y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
        })(window, document, "clarity", "script", "${data.clarityId}");
      `;
      document.head.appendChild(clarityScript);
    }

    // 3. Meta Pixel
    if (data.metaPixelId) {
      const pixelScript = document.createElement('script');
      pixelScript.innerHTML = `
        !function(f,b,e,v,n,t,s)
        {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
        n.callMethod.apply(n,arguments):n.queue.push(arguments)};
        if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
        n.queue=[];t=b.createElement(e);t.async=!0;
        t.src=v;s=b.getElementsByTagName(e)[0];
        s.parentNode.insertBefore(t,s)}(window, document,'script',
        'https://connect.facebook.net/en_US/fbevents.js');
        fbq('init', '${data.metaPixelId}');
        fbq('track', 'PageView');
      `;
      document.head.appendChild(pixelScript);
    }
  } catch (err) {
    console.warn('Failed to load tracking scripts:', err);
  }
}



// =============================================================================
// RENDER ALL — CACHE-BASED (called on auth/bookmark changes, NOT on page load)
// =============================================================================

function renderAll() {
  renderCategoryPills();
  renderAIToolsList();
  renderTrendingPromptsFromCache();
  renderGalleryFromCache();
  populateFormCategoryOptions();
  renderGalleryTagPills();
}

function renderGalleryTagPills() {
  const container = document.getElementById('gallery-tag-pills');
  if (container) {
    // Strictly keep hidden from public website gallery UI per user requirement
    container.innerHTML = '';
    container.classList.add('hidden');
  }
  // Feed trending hashtags directly into SEO metadata for search engine indexing
  if (activeTrendingHashtags && activeTrendingHashtags.length > 0) {
    const cleanKeywords = activeTrendingHashtags.map(h => h.replace(/^#/, '').trim()).filter(Boolean);
    const keywordsMeta = document.querySelector('meta[name="keywords"]');
    if (keywordsMeta && cleanKeywords.length > 0) {
      const existing = keywordsMeta.getAttribute('content') || '';
      const existingList = existing.split(',').map(s => s.trim()).filter(Boolean);
      const combined = Array.from(new Set([...existingList, ...cleanKeywords])).join(', ');
      keywordsMeta.setAttribute('content', combined);
    }
  }
}

// =============================================================================
// CATEGORY PILLS
// =============================================================================

function renderCategoryPills() {
  const container = document.getElementById('categories-container');
  if (!container) return;
  const isSelected = (name: string) => currentCategoryFilter && currentCategoryFilter.toLowerCase() === name.toLowerCase();

  container.innerHTML = `
    <a href="/" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); selectCategoryFilter(null);}" class="shrink-0 px-4 py-2 rounded-2xl ${!currentCategoryFilter ? 'bg-blue-600 text-white border-blue-600 shadow-md font-bold' : 'bg-slate-50 hover:bg-blue-50 hover:border-blue-200 border border-slate-200/80 text-slate-700 font-semibold'} text-xs flex items-center gap-2 transition duration-200 shadow-xs">
      <div class="w-5 h-5 rounded-lg ${!currentCategoryFilter ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'} flex items-center justify-center">
        <i data-lucide="layout-grid" class="w-3.5 h-3.5"></i>
      </div>
      <span>All Categories</span>
    </a>
  ` + categories.map(cat => {
    const sel = isSelected(cat.name);
    const catSlug = (cat.slug && cat.slug !== cat.id) ? cat.slug : cat.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `
      <a href="/${catSlug}" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); selectCategoryFilter('${cat.name}');}" class="shrink-0 px-4 py-2 rounded-2xl ${sel ? 'bg-blue-600 text-white border-blue-600 shadow-md font-bold' : 'bg-slate-50 hover:bg-blue-50 hover:border-blue-200 border border-slate-200/80 text-slate-700 hover:text-blue-600 font-semibold'} text-xs flex items-center gap-2 transition duration-200 shadow-xs">
        <div class="w-5 h-5 rounded-lg ${sel ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-600'} flex items-center justify-center">
          <i data-lucide="${cat.icon || 'folder'}" class="w-3.5 h-3.5"></i>
        </div>
        <span>${cat.name}</span>
      </a>
    `;
  }).join('');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function renderSubcategoryPills() {
  const container = document.getElementById('subcategories-container');
  if (!container) return;

  // STRICT REQUIREMENT: Never display subcategories under "All Categories".
  // Subcategories only appear when a specific main category is opened/selected.
  if (!currentCategoryFilter) {
    container.innerHTML = '';
    container.classList.add('hidden');
    return;
  }

  const cf = currentCategoryFilter.toLowerCase().trim();
  const catObj = categories.find(c => 
    c.name.toLowerCase().trim() === cf || 
    (c.slug && c.slug.toLowerCase().trim() === cf) || 
    c.id === currentCategoryFilter
  );

  const catNames = new Set<string>([cf]);
  if (catObj) {
    if (catObj.name) catNames.add(catObj.name.toLowerCase().trim());
    if (catObj.slug) catNames.add(catObj.slug.toLowerCase().trim());
    if (catObj.id) catNames.add(catObj.id.toLowerCase().trim());
  }

  const relevantSubs = subcategories.filter(s => {
    if (s.isActive === false || s.status === 'inactive') return false;
    const pCat = (s.parentCategory || '').toLowerCase().trim();
    const pName = (s.parentName || '').toLowerCase().trim();
    const pId = (s.parentId || '').toLowerCase().trim();
    const pSlug = (s.parentSlug || '').toLowerCase().trim();

    for (const name of catNames) {
      if (name.includes('couple') && (s.name.toLowerCase().includes('boy') || s.name.toLowerCase().includes('girl'))) {
        return false;
      }
      if (pCat === name || pName === name || pId === name || pSlug === name) return true;
      if (name.includes('couple') && (pCat.includes('couple') || pName.includes('couple'))) return true;
      if (name.includes('anime') && (pCat.includes('anime') || pName.includes('anime'))) return true;
      if (name.includes('festival') && (pCat.includes('festival') || pName.includes('festival'))) return true;
      if (name.includes('photo') && (pCat.includes('photo') || pName.includes('photo'))) return true;
      if (name.includes('boy') && (pCat.includes('boy') || pName.includes('boy'))) return true;
      if (name.includes('girl') && (pCat.includes('girl') || pName.includes('girl'))) return true;
    }
    return false;
  });

  if (relevantSubs.length === 0) {
    container.innerHTML = '';
    container.classList.add('hidden');
    return;
  }

  container.classList.remove('hidden');
  const isSelected = (name: string) => currentSubcategoryFilter && currentSubcategoryFilter.toLowerCase() === name.toLowerCase();

  container.innerHTML = `
    <span class="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 mr-1 flex items-center gap-1">
      <i data-lucide="corner-down-right" class="w-3.5 h-3.5 text-blue-500"></i> Subcategories:
    </span>
    <button onclick="selectSubcategoryFilter(null)" class="shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition ${!currentSubcategoryFilter ? 'bg-indigo-600 text-white shadow-xs font-bold' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'}">
      All
    </button>
  ` + relevantSubs.map(s => {
    const sel = isSelected(s.name);
    return `
      <button onclick="selectSubcategoryFilter('${s.name}')" class="shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 ${sel ? 'bg-indigo-600 text-white shadow-xs font-bold' : 'bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-600'}">
        ${s.icon ? `<i data-lucide="${s.icon}" class="w-3 h-3"></i>` : ''}
        <span>${s.name}</span>
      </button>
    `;
  }).join('');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function selectCategoryFilter(categoryName: string | null, updateUrl = true, skipFetch = false) {
  if (activeView !== 'home') {
    navigateTo('home', false);
  }

  if (currentCategoryFilter === categoryName || categoryName === null) {
    currentCategoryFilter = null;
    currentSubcategoryFilter = null;
    if (updateUrl) {
      window.history.pushState({ category: null }, '', '/');
      document.title = 'Free AI Prompts & Image Ideas | PromptsOne';
      const canonicalEl = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
      if (canonicalEl) canonicalEl.href = 'https://promptsone.com/';
      const ogUrl = document.querySelector("meta[property='og:url']");
      if (ogUrl) ogUrl.setAttribute('content', 'https://promptsone.com/');
      const ogTitle = document.querySelector("meta[property='og:title']");
      if (ogTitle) ogTitle.setAttribute('content', 'Free AI Prompts & Image Ideas | PromptsOne');
      const metaDesc = document.querySelector("meta[name='description']");
      if (metaDesc) metaDesc.setAttribute('content', 'Explore free AI prompts and image ideas for ChatGPT, Gemini and more. Discover styles, copy prompts and create.');
      const ogDesc = document.querySelector("meta[property='og:description']");
      if (ogDesc) ogDesc.setAttribute('content', 'Explore free AI prompts and image ideas for ChatGPT, Gemini and more. Discover styles, copy prompts and create.');
      const catLd = document.getElementById('category-dynamic-ld');
      if (catLd) catLd.remove();
    }
  } else {
    currentCategoryFilter = categoryName;
    currentSubcategoryFilter = null;
    const cat = categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase());
    const catSlug = (cat && cat.slug && cat.slug !== cat.id) ? cat.slug : categoryName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const targetUrl = `/${catSlug}`;
    const catTitle = `${categoryName} AI Prompts & Image Ideas | PromptsOne`;
    const catDesc = `Discover and copy free ${categoryName} AI prompts for ChatGPT, Gemini, Midjourney and Flux on PromptsOne. High-quality image prompts and ideas.`;
    if (updateUrl) {
      window.history.pushState({ category: categoryName }, '', targetUrl);
      document.title = catTitle;
      const canonicalEl = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
      if (canonicalEl) canonicalEl.href = `https://promptsone.com${targetUrl}`;
      const ogUrl = document.querySelector("meta[property='og:url']");
      if (ogUrl) ogUrl.setAttribute('content', `https://promptsone.com${targetUrl}`);
      const ogTitle = document.querySelector("meta[property='og:title']");
      if (ogTitle) ogTitle.setAttribute('content', catTitle);
      const metaDesc = document.querySelector("meta[name='description']");
      if (metaDesc) metaDesc.setAttribute('content', catDesc);
      const ogDesc = document.querySelector("meta[property='og:description']");
      if (ogDesc) ogDesc.setAttribute('content', catDesc);

      let catLd = document.getElementById('category-dynamic-ld') as HTMLScriptElement | null;
      if (!catLd) {
        catLd = document.createElement('script');
        catLd.id = 'category-dynamic-ld';
        catLd.type = 'application/ld+json';
        document.head.appendChild(catLd);
      }
      catLd.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "CollectionPage",
            "@id": `https://promptsone.com${targetUrl}#collection`,
            "name": `${categoryName} AI Prompts & Image Ideas`,
            "url": `https://promptsone.com${targetUrl}`,
            "description": catDesc,
            "publisher": {
              "@type": "Organization",
              "name": "PromptsOne",
              "url": "https://promptsone.com/",
              "logo": "https://promptsone.com/logo.png"
            }
          },
          {
            "@type": "BreadcrumbList",
            "@id": `https://promptsone.com${targetUrl}#breadcrumb`,
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://promptsone.com/" },
              { "@type": "ListItem", "position": 2, "name": `${categoryName} Prompts`, "item": `https://promptsone.com${targetUrl}` }
            ]
          }
        ]
      });
    }
  }

  renderCategoryPills();
  renderSubcategoryPills();
  if (!skipFetch) {
    loadInitialPrompts(false);
  } else {
    renderGalleryFromCache();
  }
}

function selectSubcategoryFilter(subcategoryName: string | null, updateUrl = true) {
  if (activeView !== 'home') {
    navigateTo('home', false);
  }

  if (currentSubcategoryFilter === subcategoryName || subcategoryName === null) {
    currentSubcategoryFilter = null;
    if (currentCategoryFilter) {
      const cat = categories.find(c => c.name.toLowerCase() === currentCategoryFilter?.toLowerCase());
      const catSlug = (cat && cat.slug && cat.slug !== cat.id) ? cat.slug : currentCategoryFilter.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const targetUrl = `/${catSlug}`;
      if (updateUrl) {
        window.history.pushState({ category: currentCategoryFilter }, '', targetUrl);
        document.title = `${currentCategoryFilter} AI Prompts & Reference Images – PromptsOne`;
        const canonicalEl = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
        if (canonicalEl) canonicalEl.href = `https://promptsone.com${targetUrl}`;
      }
    } else {
      if (updateUrl) {
        window.history.pushState({}, '', '/');
        document.title = 'Free AI Prompts & Reference Images for ChatGPT, Gemini & More – PromptsOne';
        const canonicalEl = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
        if (canonicalEl) canonicalEl.href = 'https://promptsone.com/';
      }
    }
  } else {
    currentSubcategoryFilter = subcategoryName;
    const sub = subcategories.find(s => s.name.toLowerCase() === subcategoryName.toLowerCase());
    const subSlug = (sub && sub.slug) ? sub.slug : subcategoryName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

    const parentCat = currentCategoryFilter 
      ? categories.find(c => c.name.toLowerCase() === currentCategoryFilter?.toLowerCase())
      : null;
    const parentSlug = parentCat ? (parentCat.slug || parentCat.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) : '';
    const targetUrl = parentSlug ? `/${parentSlug}/${subSlug}` : `/${subSlug}`;

    if (updateUrl) {
      window.history.pushState({ subcategory: subcategoryName }, '', targetUrl);
      document.title = `${subcategoryName} ${currentCategoryFilter ? currentCategoryFilter : ''} AI Prompts – PromptsOne`;
      const canonicalEl = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
      if (canonicalEl) canonicalEl.href = `https://promptsone.com${targetUrl}`;
    }
  }

  renderSubcategoryPills();
  renderGalleryFromCache();
}

// =============================================================================
// AI TOOLS LIST
// =============================================================================

function renderAIToolsList() {
  const tools = [
    { name: 'ChatGPT', slug: 'chatgpt', icon: 'bot', color: 'text-emerald-600' },
    { name: 'Gemini', slug: 'gemini', icon: 'sparkles', color: 'text-blue-600' },
    { name: 'Claude', slug: 'claude', icon: 'star', color: 'text-purple-600' },
    { name: 'Midjourney', slug: 'midjourney', icon: 'compass', color: 'text-indigo-600' },
    { name: 'Flux', slug: 'flux', icon: 'zap', color: 'text-amber-500' },
    { name: 'Ideogram', slug: 'ideogram', icon: 'type', color: 'text-rose-500' },
    { name: 'Leonardo AI', slug: 'leonardo-ai', icon: 'palette', color: 'text-violet-600' }
  ];

  const container = document.getElementById('ai-tools-list');
  if (!container) return;
  container.innerHTML = tools.map(t => `
    <a href="/${t.slug}" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); filterByTool('${t.name}');}" class="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold ${currentToolFilter === t.name ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-100'} flex items-center justify-between transition group">
      <div class="flex items-center gap-2.5">
        <i data-lucide="${t.icon}" class="w-4 h-4 ${t.color}"></i>
        <span>${t.name}</span>
      </div>
      <i data-lucide="chevron-right" class="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-600"></i>
    </a>
  `).join('');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function renderCollectionsPage() {
  const grid = document.getElementById('all-collections-grid');
  if (!grid) return;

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

  grid.innerHTML = curatedBundles.map(b => {
    const matching = b.categoryMatch
      ? prompts.filter(p => (p.category || '').toLowerCase() === b.categoryMatch.toLowerCase())
      : prompts;
    const thumbs = matching.slice(0, 3).map(p => optimizeImageUrl(p.image, 'thumb'));
    const countText = matching.length > 0 ? `${matching.length} Verified Prompts` : 'Curated Collection';
    return `
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-card hover:shadow-card-hover transition overflow-hidden flex flex-col justify-between">
        <div>
          <div class="grid grid-cols-3 gap-1 h-40 bg-slate-100 p-1">
            ${thumbs.length > 0
              ? thumbs.map((img, i) => `<img src="${img}" alt="${escapeHtml(b.title)} sample ${i + 1}" width="160" height="160" loading="lazy" decoding="async" class="w-full h-full object-cover rounded-xl" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />`).join('')
              : `<div class="col-span-3 flex items-center justify-center text-emerald-700 font-bold text-xs bg-emerald-50 rounded-xl">${escapeHtml(b.badge)}</div>`}
          </div>
          <div class="p-5 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-[10px] font-extrabold uppercase tracking-wider">${escapeHtml(b.badge)}</span>
              <span class="text-[11px] font-bold text-slate-400">${escapeHtml(countText)}</span>
            </div>
            <h3 class="font-extrabold text-base text-slate-900 leading-snug">
              <a href="${b.slug}" class="hover:text-emerald-700 transition">${escapeHtml(b.title)}</a>
            </h3>
            <p class="text-xs text-slate-600 leading-relaxed">${escapeHtml(b.desc)}</p>
          </div>
        </div>
        <div class="px-5 py-4 border-t border-slate-100 flex items-center justify-between gap-2 text-xs font-bold">
          <a href="${b.slug}" class="text-emerald-700 hover:underline flex items-center gap-1">Open Collection <i data-lucide="arrow-right" class="w-3.5 h-3.5"></i></a>
          <a href="${b.guideLink}" class="text-slate-500 hover:text-slate-900 hover:underline">${escapeHtml(b.guideLabel)}</a>
        </div>
      </div>
    `;
  }).join('');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// PROMPT GALLERY CARD
// =============================================================================

function renderPromptsGallery(promptsToRender: PromptItem[]) {
  const container = document.getElementById('prompts-grid');
  if (!container) return;
  if (promptsToRender.length === 0) {
    renderEmptyState(container, 'No prompts found');
    return;
  }
  container.innerHTML = promptsToRender.map(p => createPromptCardHTML(p)).join('');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

const FALLBACK_PROMPT_IMAGE = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=600&q=80';

function optimizeImageUrl(url: string, presetOrWidth: CloudinaryPreset | number = 'card'): string {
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

function getPromptBrandedImageUrl(p: Partial<PromptItem>, presetOrWidth: CloudinaryPreset | number = 'card', format: 'webp' | 'jpg' = 'webp'): string {
  const preset = resolveCloudinaryPreset(presetOrWidth);
  const fallback = optimizeImageUrl(p.image, preset);
  if (typeof window === 'undefined') return fallback;
  const host = window.location.hostname;
  const isHosted = host === 'promptsone.com' || host === 'www.promptsone.com' || host.endsWith('.pages.dev');
  const slug = (p.slug || p.id || '').trim();
  if (isHosted && slug && p.image && fallback !== FALLBACK_PROMPT_IMAGE) {
    // Bust browser/edge image cache whenever prompt image or updatedAt changes
    let hash = 0;
    const src = String(p.image);
    for (let i = 0; i < src.length; i++) hash = ((hash << 5) - hash + src.charCodeAt(i)) | 0;
    const imgHash = Math.abs(hash).toString(36);
    const updatedSec = (p.updatedAt as any)?.seconds;
    const ver = updatedSec ? `${updatedSec}_${imgHash}` : imgHash;
    return `/images/${encodeURIComponent(slug)}.${format}?preset=${preset}&v=${ver}`;
  }
  return fallback;
}

function createPromptCardHTML(p: PromptItem): string {
  const isBookmarked = bookmarks && bookmarks.includes(p.id);
  const fallbackImg = optimizeImageUrl(p.image, 'card');
  const imgUrl = getPromptBrandedImageUrl(p, 'card', 'webp');
  // Canonical creator display: Map platform/internal creators ('localride', 'krishna', 'promtsone', etc.) to 'PromptsOne'
  let creatorDisplay = 'PromptsOne';
  if (p.creator) {
    const lower = p.creator.toLowerCase().trim();
    if (lower.includes('localride') || lower.includes('krishna') || lower.includes('promtsone') || lower.includes('promt') || lower.includes('gangareddy') || lower === 'admin') {
      creatorDisplay = 'PromptsOne';
    } else if (p.creator.trim()) {
      const clean = p.creator.replace(/\d+$/, '').replace(/[._-]+/g, ' ').trim();
      creatorDisplay = clean.charAt(0).toUpperCase() + clean.slice(1);
    }
  }
  const imageCount = (p.images && Array.isArray(p.images) && p.images.length > 0) ? p.images.length : (p.image ? 1 : 0);

  return `
    <div data-prompt-id="${p.id}" role="button" tabindex="0" aria-label="View prompt details for ${p.title}" onkeydown="if(event.key==='Enter'||event.key===' ')openPromptDetail('${p.id}')" class="bg-white rounded-2xl border border-[#dde8df] shadow-card hover:shadow-card-hover hover:-translate-y-1 transition duration-300 overflow-hidden group flex flex-col justify-between cursor-pointer" onclick="openPromptDetail('${p.id}')">
      <div>
        <div class="relative w-full aspect-[4/5] overflow-hidden bg-[#f4f7f5] border-b border-[#dde8df] flex items-center justify-center group/img">
          <img src="${imgUrl}" alt="${p.title} – Free ${p.tool || 'AI'} Prompt Reference Image" 
               width="600" height="750" decoding="async"
               class="w-full h-full object-contain object-center block group-hover/img:scale-[1.03] transition-transform duration-500" 
               loading="lazy" 
               onerror="if(this.dataset.fallbackTried!=='1' && this.src!=='${fallbackImg}'){this.dataset.fallbackTried='1'; this.src='${fallbackImg}';}else{this.onerror=null; this.src='${FALLBACK_PROMPT_IMAGE}';}" />
          <div class="absolute top-2.5 left-2.5 z-20 flex items-center gap-1.5 flex-wrap">
            <span class="px-2 py-0.5 rounded-md bg-black/70 text-white font-bold text-[10px] backdrop-blur-md border border-white/10 shadow-sm flex items-center gap-1">
              <span class="w-1.5 h-1.5 rounded-full bg-[#f5c518] animate-pulse"></span> ${p.tool}
            </span>
            <span class="px-2 py-0.5 rounded-md bg-[#fff9e6] text-[#1a5c2a] border border-[#f5c518]/30 font-bold text-[10px] backdrop-blur-md shadow-sm">
              ${p.category}
            </span>
          </div>
          <button data-bookmark-btn="${p.id}" onclick="event.stopPropagation(); toggleBookmarkCard('${p.id}', event)" class="absolute top-2.5 right-2.5 z-20 p-1.5 rounded-lg bg-white/90 hover:bg-white text-slate-700 shadow-sm transition backdrop-blur-sm" title="Bookmark Prompt">
            <i data-lucide="bookmark" class="w-3.5 h-3.5 ${isBookmarked ? 'text-[#f5c518] fill-[#f5c518]' : 'text-slate-400'}"></i>
          </button>
          ${imageCount > 1 ? `
            <div class="absolute bottom-2.5 right-2.5 z-20 px-2 py-0.5 rounded-md bg-black/75 text-white font-extrabold text-[10px] backdrop-blur-md border border-white/10 flex items-center gap-1 shadow-sm">
              <i data-lucide="layers" class="w-3 h-3 text-[#f5c518]"></i> ${imageCount}
            </div>
          ` : ''}
        </div>
        <div class="p-3.5 space-y-2.5">
          <div class="font-bold text-xs text-[#1a2e1e] line-clamp-1 group-hover:text-[#2d8a45] transition tracking-tight">
            <a href="/prompt/${p.slug || p.id}" onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); event.stopPropagation(); openPromptDetail('${p.id}');}" class="hover:underline">
              ${p.title}
            </a>
          </div>
          
          <!-- Engineered Prompt Preview Box -->
          <div class="relative rounded-xl bg-[#f4f7f5] border border-[#dde8df] p-2.5 group-hover:border-[#2d8a45]/40 group-hover:bg-[#e8f5ec]/30 transition-all">
            <div class="flex items-center justify-between mb-1">
              <span class="text-[9px] font-extrabold uppercase tracking-wider text-[#5a7260] flex items-center gap-1">
                <i data-lucide="terminal" class="w-2.5 h-2.5 text-[#2d8a45]"></i> Prompt
              </span>
              <span class="text-[9px] font-semibold text-[#9ab09e] font-mono">${(p.prompt || '').length} chars</span>
            </div>
            <p class="text-[11.5px] text-[#1a2e1e] font-mono line-clamp-2 leading-relaxed tracking-tight select-all">${p.prompt}</p>
          </div>
        </div>
      </div>
      <div class="px-3.5 pb-3.5 pt-2 flex items-center justify-between border-t border-[#dde8df] text-xs gap-2">
        <span class="text-[#5a7260] font-medium text-[11px] truncate max-w-[130px]">By ${creatorDisplay}</span>
        <button onclick="copyPromptText('${p.id}', event)" class="btn by px-3 py-1 rounded-lg text-[11px] flex items-center gap-1.5 transition shadow-sm active:scale-95" title="Copy Prompt">
          <i data-lucide="copy" class="w-3 h-3"></i> Copy
        </button>
      </div>
    </div>
  `;
}

// =============================================================================
// SIDEBAR WIDGETS (HOME PAGE) — Firestore-driven
// =============================================================================

async function renderPopularSearches() {
  if (!isVisibleContainer('popular-searches-list')) return;
  const container = document.getElementById('popular-searches-list');
  if (!container) return;
  const CACHE_KEY = 'promptsone_cache_v1_popular_searches';
  try {
    let searches = getCachedData<string[]>(CACHE_KEY, CONFIG_CACHE_TTL_MS);
    if (!searches) {
      const snap = await getDocs(query(
        collection(db, 'searchAnalytics'),
        orderBy('count', 'desc'),
        limit(6)
      ));
      searches = snap.docs.map(d => d.data().query as string).filter(Boolean);
      setCachedData(CACHE_KEY, searches);
    }
    if (searches.length > 0) {
      container.innerHTML = searches.map((s, idx) => `
        <div role="button" tabindex="0" aria-label="Search ${s}" onkeydown="if(event.key==='Enter'||event.key===' ')quickSearch('${s.replace(/'/g, "\\'")}')" onclick="quickSearch('${s.replace(/'/g, "\\'")}')"
             class="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition">
          <div class="flex items-center gap-3">
            <span class="w-5 h-5 rounded-full bg-slate-100 text-slate-500 text-xs font-bold flex items-center justify-center">${idx + 1}</span>
            <span class="font-semibold text-slate-700 text-xs">${s}</span>
          </div>
          <i data-lucide="trending-up" class="w-3.5 h-3.5 text-emerald-500"></i>
        </div>
      `).join('');
      if (typeof lucide !== 'undefined') lucide.createIcons();
      return;
    }
  } catch (_) { /* no analytics yet */ }
  container.innerHTML = `
    <div class="py-4 text-center text-slate-400">
      <i data-lucide="search" class="w-6 h-6 mx-auto mb-1"></i>
      <p class="text-xs">No search data yet</p>
    </div>
  `;
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

async function renderCollections() {
  if (!isVisibleContainer('featured-collections-list')) return;
  const container = document.getElementById('featured-collections-list');
  if (!container) return;
  const CACHE_KEY = 'promptsone_cache_v1_collections_all';
  try {
    let cols = getCachedData<any[]>(CACHE_KEY, CONFIG_CACHE_TTL_MS);
    if (!cols) {
      const snap = await getDocs(query(collection(db, 'collections'), orderBy('order', 'asc'), limit(15)));
      cols = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
      setCachedData(CACHE_KEY, cols);
    }
    const top4 = cols.slice(0, 4);
    if (top4.length > 0) {
      container.innerHTML = top4.map(c => {
        const imgHtml = c.imageUrl
          ? `<img src="${optimizeImageUrl(c.imageUrl, 'thumb')}" alt="${c.name || 'Collection'}" width="40" height="40" loading="lazy" decoding="async" class="w-10 h-10 rounded-lg object-cover shrink-0" onerror="this.onerror=null;this.style.display='none';" />`
          : `<div class="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center shrink-0"><i data-lucide="layers" class="w-5 h-5 text-blue-400"></i></div>`;
        const count = c.promptCount ? `${c.promptCount} Prompts` : '';
        return `
          <div role="button" tabindex="0" aria-label="Search collection ${c.name}" onkeydown="if(event.key==='Enter'||event.key===' ')quickSearch('${(c.name || '').replace(/'/g, "\\'")}')" onclick="quickSearch('${(c.name || '').replace(/'/g, "\\'")}')"
               class="flex items-center gap-3 p-2 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 cursor-pointer transition">
            ${imgHtml}
            <div>
              <h4 class="font-bold text-xs text-slate-900">${c.name || ''}</h4>
              ${count ? `<span class="text-[10px] text-slate-400 font-medium">${count}</span>` : ''}
            </div>
          </div>
        `;
      }).join('');
      if (typeof lucide !== 'undefined') lucide.createIcons();
      return;
    }
  } catch (_) { /* collections not loaded */ }
  container.innerHTML = `
    <div class="py-4 text-center text-slate-400">
      <i data-lucide="layers" class="w-6 h-6 mx-auto mb-1"></i>
      <p class="text-xs">No collections yet</p>
    </div>
  `;
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// SEARCH & FILTER
// =============================================================================

function quickSearch(queryStr: string) {
  const heroInput = document.getElementById('hero-search-input') as HTMLInputElement;
  if (heroInput) heroInput.value = queryStr;
  executeSearch();
}

function executeSearch() {
  const heroInput = document.getElementById('hero-search-input') as HTMLInputElement;
  const queryStr = heroInput ? heroInput.value.trim() : '';
  navigateTo('search');
  const mainInput = document.getElementById('main-search-page-input') as HTMLInputElement;
  if (mainInput) mainInput.value = queryStr;
  triggerSearchFilter();
}

let searchCatalogLoaded = false;
let searchCatalogPromise: Promise<void> | null = null;
let searchCacheMissRefreshed = false;

/**
 * Loads the complete approved prompt catalog (up to 500 prompts) on-demand
 * whenever the user focuses/types in Search or opens /search — cached for 20 min
 * so searching ANY prompt works immediately without needing to click "Load More".
 */
async function ensureSearchCatalogLoaded(forceRefresh = false): Promise<void> {
  if (!forceRefresh && searchCatalogLoaded) return;
  if (!forceRefresh && searchCatalogPromise) return searchCatalogPromise;

  const CACHE_KEY = 'promptsone_cache_v1_search_pool';
  if (!forceRefresh) {
    const cachedSearchPool = getCachedData<PromptItem[]>(CACHE_KEY, PROMPTS_CACHE_TTL_MS);
    if (cachedSearchPool && cachedSearchPool.length > 0) {
      mergePromptsIntoPool(cachedSearchPool);
      searchCatalogLoaded = true;
      return;
    }
  }

  searchCatalogPromise = (async () => {
    try {
      const snap = await getDocs(query(collection(db, 'prompts'), where('status', '==', 'approved'), limit(500)));
      const fetched = snap.docs.map(d => serializePromptForCache({ id: d.id, ...(d.data() as any) } as PromptItem));
      setCachedData(CACHE_KEY, fetched);
      mergePromptsIntoPool(fetched);
      searchCatalogLoaded = true;
    } catch (err) {
      console.warn('Search catalog fetch notice:', err);
    } finally {
      searchCatalogPromise = null;
    }
  })();

  return searchCatalogPromise;
}

function triggerSearchFilter() {
  const mainInput = document.getElementById('main-search-page-input') as HTMLInputElement;
  const catSelect = document.getElementById('search-category-select') as HTMLSelectElement;
  const toolSelect = document.getElementById('search-tool-select') as HTMLSelectElement;
  const grid = document.getElementById('search-results-grid');
  const countEl = document.getElementById('search-results-count');

  if (!searchCatalogLoaded) {
    ensureSearchCatalogLoaded().then(() => {
      if (activeView === 'search') triggerSearchFilter();
    });
  }

  if (prompts.length === 0) {
    if (countEl) countEl.innerText = 'Loading AI prompts...';
    if (grid) renderLoadingSkeleton(grid, 12);
    return;
  }

  const queryStr = mainInput ? mainInput.value.toLowerCase().trim() : '';
  const catVal = catSelect ? catSelect.value : 'all';
  const toolVal = toolSelect ? toolSelect.value : 'all';

  // Search across all cached prompts (home cache, deduplicated)
  const searchPool = dedupePrompts([...prompts]);

  const scored = searchPool
    .filter(p => {
      const matchesCat = catVal === 'all' || p.category === catVal;
      const matchesTool = toolVal === 'all' || p.tool === toolVal;
      const matchesStatus = p.status === 'approved' || currentUserRole === 'admin';
      let matchesText = true;
      if (queryStr) {
        const allText = [
          p.title, p.prompt, p.category, p.tool,
          ...(p.tags || []),
          ...(p.seasonalTags || [])
        ].join(' ').toLowerCase();
        matchesText = allText.includes(queryStr);
      }
      return matchesCat && matchesTool && matchesStatus && matchesText;
    })
    .map(p => ({ ...p, _score: computeRankScore(p, queryStr) }))
    .sort((a, b) => (b._score ?? 0) - (a._score ?? 0));

  if (countEl) {
    if (!queryStr && catVal === 'all' && toolVal === 'all') {
      countEl.innerText = `Showing all ${scored.length} AI prompts`;
    } else {
      countEl.innerText = `Showing ${scored.length} result${scored.length !== 1 ? 's' : ''}${queryStr ? ` for "${queryStr}"` : ''}`;
    }
  }

  if (scored.length === 0) {
    if (!searchCatalogLoaded || (queryStr.length >= 2 && !searchCacheMissRefreshed)) {
      if (searchCatalogLoaded) searchCacheMissRefreshed = true;
      if (countEl) countEl.innerText = 'Searching full prompt library...';
      if (grid) renderLoadingSkeleton(grid, 8);
      ensureSearchCatalogLoaded(searchCacheMissRefreshed).then(() => {
        if (activeView === 'search') triggerSearchFilter();
      });
      return;
    }
    renderEmptyState(
      grid,
      queryStr ? `No results for "${queryStr}"` : 'No prompts match your filters',
      'Try different keywords, clear filters, or browse all categories'
    );
  } else {
    if (grid) grid.innerHTML = scored.map(p => createPromptCardHTML(p)).join('');
    
    // Inject sponsored ads & AdSense units below search results
    renderSearchAds();
    setupAdObservers();
    
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
}

function filterByTool(toolName: string, updateUrl = true) {
  currentToolFilter = toolName;
  if (activeView !== 'home') {
    navigateTo('home', false);
  }

  if (toolName === 'all') {
    if (updateUrl) {
      window.history.pushState({ tool: 'all' }, '', '/');
      document.title = 'Free AI Prompts & Image Ideas | PromptsOne';
      const canonicalEl = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
      if (canonicalEl) canonicalEl.href = 'https://promptsone.com/';
      const ogUrl = document.querySelector("meta[property='og:url']");
      if (ogUrl) ogUrl.setAttribute('content', 'https://promptsone.com/');
      const ogTitle = document.querySelector("meta[property='og:title']");
      if (ogTitle) ogTitle.setAttribute('content', 'Free AI Prompts & Image Ideas | PromptsOne');
    }
  } else {
    const toolObj = liveAITools.find(t => t.name.toLowerCase() === toolName.toLowerCase()) ||
                    DEFAULT_AI_TOOLS.find(t => t.name.toLowerCase() === toolName.toLowerCase());
    const toolSlug = (toolObj && toolObj.slug) ? toolObj.slug : toolName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const targetUrl = `/${toolSlug}`;
    const toolTitle = `${toolName} AI Prompts & Image Ideas | PromptsOne`;
    const toolDesc = `Explore and copy free ${toolName} AI prompts and image ideas on PromptsOne. High-quality engineered prompts for creative AI generation.`;
    if (updateUrl) {
      window.history.pushState({ tool: toolName }, '', targetUrl);
      document.title = toolTitle;
      const canonicalEl = document.querySelector("link[rel='canonical']") as HTMLLinkElement | null;
      if (canonicalEl) canonicalEl.href = `https://promptsone.com${targetUrl}`;
      const ogUrl = document.querySelector("meta[property='og:url']");
      if (ogUrl) ogUrl.setAttribute('content', `https://promptsone.com${targetUrl}`);
      const ogTitle = document.querySelector("meta[property='og:title']");
      if (ogTitle) ogTitle.setAttribute('content', toolTitle);
      const metaDesc = document.querySelector("meta[name='description']");
      if (metaDesc) metaDesc.setAttribute('content', toolDesc);
      const ogDesc = document.querySelector("meta[property='og:description']");
      if (ogDesc) ogDesc.setAttribute('content', toolDesc);
    }
  }

  renderAIToolsList();
  loadInitialPrompts(false);

  // Sync gallery tool filter dropdown
  const toolFilterSelect = document.getElementById('tool-filter-select') as HTMLSelectElement;
  if (toolFilterSelect) toolFilterSelect.value = toolName;

  setTimeout(() => {
    const target = document.getElementById('prompts-grid') || document.getElementById('gallery-section');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, 60);
}

async function filterBySort(sortType: string) {
  currentSortType = sortType;
  currentToolFilter = 'all';
  const toolFilterSelect = document.getElementById('tool-filter-select') as HTMLSelectElement;
  if (toolFilterSelect) toolFilterSelect.value = 'all';
  await loadInitialPrompts(false);
}

// =============================================================================
// PROMPT DETAIL PAGE & MULTI-IMAGE CAROUSEL
// =============================================================================

let currentDetailImages: string[] = [];
let currentDetailImageIndex = 0;
let modalImageRequestId = 0;
let detailImageRequestId = 0;
let activeModalLoader: HTMLImageElement | null = null;
let activeDetailLoader: HTMLImageElement | null = null;
const TRANSPARENT_SVG_PLACEHOLDER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='600' height='450'/%3E";

function setImageSlotLoadingState(frameId: string, imgId: string, skeletonId: string, imgClassName: string) {
  const frame = document.getElementById(frameId);
  const existing = document.getElementById(imgId) as HTMLImageElement | null;
  const skeleton = document.getElementById(skeletonId);
  if (frame && frameId === 'detail-image-frame') frame.classList.add('min-h-[260px]');
  if (skeleton) skeleton.classList.remove('hidden');
  if (frame && existing) {
    const fresh = document.createElement('img');
    fresh.id = imgId;
    fresh.alt = existing.alt || 'Prompt Preview';
    fresh.width = existing.width || 600;
    fresh.height = existing.height || 450;
    fresh.loading = 'eager';
    fresh.decoding = 'async';
    fresh.setAttribute('fetchpriority', 'high');
    fresh.className = imgClassName;
    fresh.src = TRANSPARENT_SVG_PLACEHOLDER;
    existing.replaceWith(fresh);
  }
}

function loadKeyedImageIntoSlot(opts: {
  frameId: string;
  imgId: string;
  skeletonId: string;
  imgClassName: string;
  src: string;
  alt: string;
  promptKey: string;
  fallbackSrc: string;
  isModal: boolean;
}) {
  const reqId = opts.isModal ? ++modalImageRequestId : ++detailImageRequestId;
  const currentReqMatch = () => (opts.isModal ? reqId === modalImageRequestId : reqId === detailImageRequestId);

  // Cancel any stale in-flight preload
  if (opts.isModal && activeModalLoader) {
    activeModalLoader.onload = null;
    activeModalLoader.onerror = null;
    activeModalLoader.src = '';
    activeModalLoader = null;
  } else if (!opts.isModal && activeDetailLoader) {
    activeDetailLoader.onload = null;
    activeDetailLoader.onerror = null;
    activeDetailLoader.src = '';
    activeDetailLoader = null;
  }

  const existing = document.getElementById(opts.imgId) as HTMLImageElement | null;
  const skeleton = document.getElementById(opts.skeletonId);

  // Avoid blanking an already-painted matching SSR/same-key image
  if (existing && existing.dataset.promptKey === opts.promptKey && existing.complete && existing.naturalWidth > 0 && existing.src === opts.src) {
    existing.classList.remove('opacity-0');
    if (skeleton) skeleton.classList.add('hidden');
    if (!opts.isModal) document.getElementById(opts.frameId)?.classList.remove('min-h-[260px]');
    return;
  }

  // Remount a fresh keyed <img> node so old GPU bitmap can never flash while new image downloads
  setImageSlotLoadingState(opts.frameId, opts.imgId, opts.skeletonId, `${opts.imgClassName} opacity-0`);
  const targetImg = document.getElementById(opts.imgId) as HTMLImageElement | null;
  if (!targetImg) return;
  targetImg.alt = opts.alt;
  targetImg.dataset.promptKey = opts.promptKey;

  const preload = new Image();
  preload.decoding = 'async';
  if (opts.isModal) activeModalLoader = preload;
  else activeDetailLoader = preload;

  const reveal = (finalUrl: string) => {
    if (!currentReqMatch()) return;
    const liveImg = document.getElementById(opts.imgId) as HTMLImageElement | null;
    if (!liveImg || liveImg.dataset.promptKey !== opts.promptKey) return;
    if (preload.naturalWidth > 0 && preload.naturalHeight > 0 && finalUrl === opts.src) {
      liveImg.width = preload.naturalWidth;
      liveImg.height = preload.naturalHeight;
    }
    liveImg.onerror = () => {
      liveImg.onerror = null;
      if (!currentReqMatch()) return;
      if (liveImg.src !== opts.fallbackSrc) liveImg.src = opts.fallbackSrc;
      liveImg.classList.remove('opacity-0');
      document.getElementById(opts.skeletonId)?.classList.add('hidden');
      if (!opts.isModal) document.getElementById(opts.frameId)?.classList.remove('min-h-[260px]');
    };
    liveImg.src = finalUrl;
    const finalize = () => {
      if (!currentReqMatch()) return;
      if (liveImg.naturalWidth > 0 && liveImg.naturalHeight > 0) {
        liveImg.width = liveImg.naturalWidth;
        liveImg.height = liveImg.naturalHeight;
      }
      liveImg.classList.remove('opacity-0');
      document.getElementById(opts.skeletonId)?.classList.add('hidden');
      if (!opts.isModal) document.getElementById(opts.frameId)?.classList.remove('min-h-[260px]');
    };
    if (typeof liveImg.decode === 'function') {
      liveImg.decode().then(finalize).catch(finalize);
    } else {
      finalize();
    }
  };

  preload.onload = () => {
    if (!currentReqMatch()) return;
    if (typeof preload.decode === 'function') {
      preload.decode().then(() => reveal(opts.src)).catch(() => reveal(opts.src));
    } else {
      reveal(opts.src);
    }
  };

  preload.onerror = () => {
    if (!currentReqMatch()) return;
    if (opts.fallbackSrc && opts.fallbackSrc !== opts.src) {
      reveal(opts.fallbackSrc);
    } else {
      reveal(FALLBACK_PROMPT_IMAGE);
    }
  };

  preload.src = opts.src;
}

function updateDetailCarouselDisplay() {
  if (currentDetailImages.length === 0) return;
  const rawImg = currentDetailImages[currentDetailImageIndex] || currentDetailImages[0];
  const currentImg = (currentDetailImageIndex === 0 && currentSelectedPrompt && rawImg === currentSelectedPrompt.image)
    ? getPromptBrandedImageUrl(currentSelectedPrompt, 'hero', 'webp')
    : optimizeImageUrl(rawImg, 'hero');
  const fallbackImg = optimizeImageUrl(rawImg, 'hero');
  const keyBase = currentSelectedPrompt ? (currentSelectedPrompt.id || currentSelectedPrompt.slug || 'prompt') : 'prompt';
  const promptKey = `${keyBase}_var_${currentDetailImageIndex}`;
  const bgEl = document.getElementById('detail-image-bg') as HTMLImageElement | null;
  if (bgEl) bgEl.src = currentImg;

  loadKeyedImageIntoSlot({
    frameId: 'detail-image-frame',
    imgId: 'detail-image',
    skeletonId: 'detail-image-skeleton',
    imgClassName: 'relative z-20 w-full h-auto max-h-[600px] object-contain mx-auto block transition-opacity duration-200',
    src: currentImg,
    alt: currentSelectedPrompt ? `${currentSelectedPrompt.title} – Free ${currentSelectedPrompt.tool || 'AI'} Prompt Reference Image` : 'Prompt Preview',
    promptKey,
    fallbackSrc: fallbackImg !== currentImg ? fallbackImg : FALLBACK_PROMPT_IMAGE,
    isModal: false
  });

  const prevBtn = document.getElementById('carousel-prev-btn');
  const nextBtn = document.getElementById('carousel-next-btn');
  const counterEl = document.getElementById('detail-carousel-counter');
  const thumbsContainer = document.getElementById('detail-carousel-thumbs');

  if (currentDetailImages.length > 1) {
    if (prevBtn) prevBtn.classList.remove('hidden');
    if (nextBtn) nextBtn.classList.remove('hidden');
    if (counterEl) {
      counterEl.classList.remove('hidden');
      counterEl.textContent = `${currentDetailImageIndex + 1} / ${currentDetailImages.length}`;
    }
    if (thumbsContainer) {
      thumbsContainer.innerHTML = currentDetailImages.map((img, idx) => `
        <button type="button" onclick="setDetailImageIndex(${idx})" class="w-12 h-12 rounded-xl overflow-hidden border-2 transition shrink-0 ${idx === currentDetailImageIndex ? 'border-[#2d8a45] shadow-md scale-105' : 'border-slate-200 opacity-60 hover:opacity-100'}">
          <img src="${optimizeImageUrl(img, 'thumb')}" alt="Thumb variation ${idx + 1}" width="48" height="48" loading="lazy" decoding="async" class="w-full h-full object-cover" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />
        </button>
      `).join('');
    }
  } else {
    if (prevBtn) prevBtn.classList.add('hidden');
    if (nextBtn) nextBtn.classList.add('hidden');
    if (counterEl) counterEl.classList.add('hidden');
    if (thumbsContainer) thumbsContainer.innerHTML = '';
  }
}

function prevDetailImage(e?: Event) {
  if (e) e.stopPropagation();
  if (currentDetailImages.length <= 1) return;
  currentDetailImageIndex = (currentDetailImageIndex - 1 + currentDetailImages.length) % currentDetailImages.length;
  updateDetailCarouselDisplay();
}

function nextDetailImage(e?: Event) {
  if (e) e.stopPropagation();
  if (currentDetailImages.length <= 1) return;
  currentDetailImageIndex = (currentDetailImageIndex + 1) % currentDetailImages.length;
  updateDetailCarouselDisplay();
}

function setDetailImageIndex(idx: number) {
  if (idx < 0 || idx >= currentDetailImages.length) return;
  currentDetailImageIndex = idx;
  updateDetailCarouselDisplay();
}

function openCurrentFullscreenImage() {
  const currentImg = currentDetailImages[currentDetailImageIndex] || currentDetailImages[0];
  if (currentImg) {
    window.open(currentImg, '_blank');
  }
}

function isMidjourneyPromptTool(tool?: string): boolean {
  return (tool || '').toLowerCase().includes('midjourney');
}

function buildDetailRecreateBoxHTML(p: PromptItem): string {
  if (isMidjourneyPromptTool(p.tool)) {
    const toolLabel = escapeHtml(p.tool || 'Midjourney');
    return `
      <div class="flex items-center gap-2 text-emerald-900 font-extrabold text-xs">
        <i data-lucide="sparkles" class="w-4 h-4 text-emerald-600"></i>
        <span>How to Generate with ${toolLabel}:</span>
      </div>
      <ul class="text-xs text-emerald-950 font-medium space-y-2 leading-relaxed">
        <li class="flex items-start gap-2">
          <span class="font-extrabold text-emerald-700 shrink-0">• Step 1:</span>
          <span>Click <strong class="text-emerald-900 font-bold">"Copy Full Prompt + Negative"</strong> above to copy the clean prompt.</span>
        </li>
        <li class="flex items-start gap-2">
          <span class="font-extrabold text-emerald-700 shrink-0">• Step 2:</span>
          <span>Open <strong class="text-emerald-900 font-bold">Midjourney</strong> or <strong class="text-emerald-900 font-bold">ChatGPT (GPT-4o)</strong> directly.</span>
        </li>
        <li class="flex items-start gap-2">
          <span class="font-extrabold text-emerald-700 shrink-0">• Step 3:</span>
          <span>Paste the prompt (with <code class="px-1 py-0.5 rounded bg-emerald-100 text-[11px]">--ar</code> ratio if needed) and generate!</span>
        </li>
      </ul>
      <p class="text-[11px] text-emerald-800/90 pt-2 border-t border-emerald-200/60 flex items-center gap-1.5">
        <i data-lucide="sliders" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
        <span>Works standalone without uploading a reference selfie.</span>
      </p>
    `;
  }
  return `
    <div class="flex items-center gap-2 text-emerald-900 font-extrabold text-xs">
      <i data-lucide="sparkles" class="w-4 h-4 text-emerald-600"></i>
      <span>How to Recreate This Look with Your Photo:</span>
    </div>
    <ul class="text-xs text-emerald-950 font-medium space-y-2 leading-relaxed">
      <li class="flex items-start gap-2">
        <span class="font-extrabold text-emerald-700 shrink-0">• Step 1:</span>
        <span>Click <strong class="text-emerald-900 font-bold">"Copy Full Prompt + Negative"</strong> above.</span>
      </li>
      <li class="flex items-start gap-2">
        <span class="font-extrabold text-emerald-700 shrink-0">• Step 2:</span>
        <span>Open <strong class="text-emerald-900 font-bold">Google Gemini</strong> or <strong class="text-emerald-900 font-bold">ChatGPT</strong> and upload your clear photo/selfie.</span>
      </li>
      <li class="flex items-start gap-2">
        <span class="font-extrabold text-emerald-700 shrink-0">• Step 3:</span>
        <span>Paste the copied prompt and hit send to generate your AI image!</span>
      </li>
    </ul>
    <p class="text-[11px] text-emerald-800/90 pt-2 border-t border-emerald-200/60 flex items-center gap-1.5">
      <i data-lucide="shield-check" class="w-3.5 h-3.5 text-emerald-600 shrink-0"></i>
      <span>Use only photos you own or have permission to use.</span>
    </p>
  `;
}

function buildPromptGuideHTML(p: PromptItem, catSlug: string): string {
  const catName = p.category || 'AI Prompts';
  const toolName = p.tool || 'ChatGPT / Gemini';
  const isMj = isMidjourneyPromptTool(toolName);
  const toolSlug = toolName.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const promptStr = (p.prompt || '').trim();
  const wordCount = promptStr ? promptStr.split(/\s+/).length : 0;
  const charCount = promptStr.length;
  const lower = promptStr.toLowerCase();

  const cues: string[] = [];
  if (lower.includes('9:16') || lower.includes('vertical')) cues.push('Vertical 9:16 framing suited for mobile wallpapers, Instagram Reels, and YouTube Shorts');
  else if (lower.includes('4:5')) cues.push('4:5 portrait framing ideal for Instagram feed posts');
  else if (lower.includes('16:9')) cues.push('16:9 widescreen composition suited for desktop backdrops and banners');

  if (lower.includes('anime') || lower.includes('2d') || lower.includes('ghibli') || lower.includes('shinkai')) {
    cues.push('2D stylized illustration keywords with cel-shading and hand-painted aesthetics');
  } else if (lower.includes('watercolor') || lower.includes('sketch') || lower.includes('charcoal') || lower.includes('graphite')) {
    cues.push('Traditional fine-art medium textures specifying paper tooth and brushwork');
  } else if (lower.includes('cinematic') || lower.includes('85mm') || lower.includes('35mm') || lower.includes('dslr') || lower.includes('photorealistic')) {
    cues.push('Photographic lens and depth-of-field cues for realistic skin texture and bokeh');
  }

  if (lower.includes('golden') || lower.includes('sunset') || lower.includes('rim light') || lower.includes('neon') || lower.includes('moonlight')) {
    cues.push('Atmospheric directional lighting cues to create contrast, depth, and mood');
  }

  const tagsList = [...(p.tags || []), ...(p.seasonalTags || [])].filter(Boolean).slice(0, 6);
  const negText = (p.negative || '').trim();
  const howToBlock = isMj ? `
      <div class="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
        <h4 class="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
          <i data-lucide="sparkles" class="w-4 h-4 text-emerald-600"></i> How to Use This ${escapeHtml(toolName)} Prompt:
        </h4>
        <ol class="list-decimal list-inside space-y-1.5 text-xs text-slate-700 font-medium">
          <li>Click <strong>Copy Full Prompt + Negative</strong> or <strong>Copy Main Prompt Only</strong> above to copy the exact clean prompt text.</li>
          <li>Paste directly into <strong>Midjourney</strong> or <strong>ChatGPT (GPT-4o)</strong> — no forced facial reference clause is appended for ${escapeHtml(toolName)}.</li>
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
          <li>Upload a clear, well-lit, front-facing photo of yourself (or couple reference photos) inside <strong>ChatGPT (GPT-4o)</strong> or <strong>Google Gemini</strong>.</li>
          <li>Paste the prompt — the appended identity clause preserves your natural bone structure, eyes, and features while applying the <strong>${escapeHtml(p.title)}</strong> style.</li>
          <li>Review the result and tweak outfit colors or aspect ratio if desired before downloading.</li>
        </ol>
      </div>`;

  return `
    <div class="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
      <p>
        <strong>${escapeHtml(p.title)}</strong> is a ${wordCount}-word (${charCount}-character) engineered <strong>${escapeHtml(catName)}</strong> prompt crafted for <strong>${escapeHtml(toolName)}</strong>. It combines subject styling, composition cues, and environment details so creators can reproduce consistent visual aesthetics without trial-and-error.
      </p>

      ${cues.length > 0 ? `
      <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
        <h4 class="font-bold text-slate-900 text-xs sm:text-sm">Prompt Architecture &amp; Style Highlights:</h4>
        <ul class="list-disc list-inside space-y-1 text-xs text-slate-600">
          ${cues.map(c => `<li>${escapeHtml(c)}</li>`).join('')}
          ${negText ? `<li>Includes negative prompt exclusions to prevent distorted anatomy, extra fingers, and artifacts.</li>` : ''}
        </ul>
      </div>` : ''}

      ${howToBlock}

      ${tagsList.length > 0 ? `<p class="text-xs text-slate-500"><strong>Key Themes:</strong> ${tagsList.map(t => escapeHtml(t)).join(', ')}</p>` : ''}

      <p class="text-xs text-slate-500">
        Explore more in <a href="/${catSlug}" class="text-emerald-700 font-bold hover:underline">${escapeHtml(catName)}</a>, browse <a href="/${toolSlug}" class="text-emerald-700 font-bold hover:underline">${escapeHtml(toolName)} Prompts</a>, read our <a href="/blog/keep-exact-same-face-chatgpt-gemini-ai-images" class="text-emerald-700 font-bold hover:underline">Face Consistency Guide</a>, or view all <a href="/categories" class="text-emerald-700 font-bold hover:underline">Categories</a>.
      </p>
    </div>
  `;
}

async function openPromptDetail(idOrSlug: string, updateHash = true) {
  const cleanLookup = decodeURIComponent(idOrSlug || '').replace(/\/+$/, '').trim();
  const existingDetailEl = document.getElementById('detail-image') as HTMLImageElement | null;
  const existingKey = existingDetailEl?.dataset?.promptKey || '';
  const isDifferentPrompt = !existingKey || (!existingKey.startsWith(`${cleanLookup}_var_`) && currentSelectedPrompt?.id !== cleanLookup && currentSelectedPrompt?.slug !== cleanLookup);
  // Immediately reset detail image to skeleton when switching prompts so previous image never flashes during lookup
  if (cleanLookup && isDifferentPrompt && activeView === 'details') {
    detailImageRequestId++;
    if (activeDetailLoader) {
      activeDetailLoader.onload = null;
      activeDetailLoader.onerror = null;
      activeDetailLoader.src = '';
      activeDetailLoader = null;
    }
    setImageSlotLoadingState('detail-image-frame', 'detail-image', 'detail-image-skeleton', 'relative z-20 w-full h-auto max-h-[600px] object-contain mx-auto block transition-opacity duration-200 opacity-0');
  }
  // Immediately reveal details view if we're navigating to a prompt URL so homepage never flashes during lookup
  if (cleanLookup && activeView !== 'details') {
    navigateTo('details', false);
  }
  // 1. Check in-memory & TTL localStorage cache first (0 Firestore reads)
  let p = findPromptById(cleanLookup);
  if (!p && cleanLookup) {
    p = getCachedData<PromptItem>(`promptsone_prompt_v1_${cleanLookup.toLowerCase()}`, PROMPTS_CACHE_TTL_MS) ?? undefined;
    if (p) mergePromptsIntoPool([p]);
  }

  // 2. If not in cache, fetch directly from Firestore (1 doc/slug read, cached for 20 min)
  if (!p && cleanLookup) {
    try {
      const docSnap = await getDoc(doc(db, 'prompts', cleanLookup));
      if (docSnap.exists()) {
        p = { id: docSnap.id, ...docSnap.data() } as PromptItem;
      } else {
        const slugQuery = query(
          collection(db, 'prompts'),
          where('slug', '==', cleanLookup.toLowerCase()),
          limit(1)
        );
        const slugSnap = await getDocs(slugQuery);
        if (!slugSnap.empty) {
          const firstDoc = slugSnap.docs[0];
          p = { id: firstDoc.id, ...firstDoc.data() } as PromptItem;
        }
      }
      if (p) {
        const serialized = serializePromptForCache(p);
        setCachedData(`promptsone_prompt_v1_${cleanLookup.toLowerCase()}`, serialized);
        if (p.slug) setCachedData(`promptsone_prompt_v1_${p.slug.toLowerCase()}`, serialized);
        mergePromptsIntoPool([p]);
      }
    } catch (err) {
      console.warn('Could not fetch prompt from Firestore:', err);
    }
  }

  if (!p) {
    showToast('Prompt not found', 'info');
    navigateTo('404', false);
    return;
  }

  currentSelectedPrompt = p;

  // Increment views at most once per prompt per session (Spark write optimization + live rankScore)
  try {
    const VIEWED_SESSION_KEY = 'promptsone_viewed_prompts_v1';
    const rawViewed = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(VIEWED_SESSION_KEY) : null;
    const viewedList: string[] = rawViewed ? JSON.parse(rawViewed) : [];
    if (!viewedList.includes(p.id)) {
      viewedList.push(p.id);
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(VIEWED_SESSION_KEY, JSON.stringify(viewedList.slice(-150)));
      }
      const nextViews = (p.views || 0) + 1;
      const nextScore = computeBaseScore({ ...p, views: nextViews });
      updateDoc(doc(db, 'prompts', p.id), { views: increment(1), rankScore: nextScore })
        .then(() => {
          if (p) {
            p.views = nextViews;
            p.rankScore = nextScore;
          }
        })
        .catch(() => {});
    }
  } catch (_) {}

  const promptSlug = p.slug || p.id;
  const promptUrl = `https://promptsone.com/prompt/${promptSlug}`;

  if (updateHash) {
    navigateTo('details', true);
  } else {
    canonicalReplacePath(`/prompt/${promptSlug}`, { view: 'details', id: p.id });
  }

  // Dynamic SEO metadata for current prompt (Clean Canonical URL & Unique Title)
  const toolName = p.tool || 'AI';
  const variantMatch = String(promptSlug).match(/-(\d+)$/);
  const pageTitle = variantMatch
    ? `${p.title} (${toolName} Edition #${variantMatch[1]}) – Free AI Prompt | PromptsOne`
    : `${p.title} – Free AI Prompt | PromptsOne`;
  const cleanSnippet = (p.prompt || '').replace(/\s+/g, ' ').replace(/"/g, "'").trim();
  let metaDescription = `Free ${toolName} prompt for ${p.title}. ${cleanSnippet}`;
  if (metaDescription.length > 155) {
    metaDescription = metaDescription.slice(0, 152) + '...';
  }

  updatePageSEO({
    title: pageTitle,
    description: metaDescription,
    canonicalUrl: promptUrl,
    image: p.image,
    ogType: 'article'
  });

  const catSlug = (p.category || 'search').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const catCanonicalUrl = catSlug ? `https://promptsone.com/${catSlug}` : 'https://promptsone.com/search';

  const rawCreator = (p.creator || '').toLowerCase().trim();
  const promptCreator = (rawCreator.includes('localride') || rawCreator.includes('krishna') || rawCreator.includes('promtsone') || rawCreator.includes('promt') || rawCreator.includes('gangareddy') || !p.creator) 
    ? 'PromptsOne' 
    : p.creator;

  // Dynamic Prompt Schema.org Structured Data (CreativeWork + BreadcrumbList)
  let promptLd = document.getElementById('prompt-dynamic-ld') as HTMLScriptElement | null;
  if (!promptLd) {
    promptLd = document.createElement('script');
    promptLd.id = 'prompt-dynamic-ld';
    promptLd.type = 'application/ld+json';
    document.head.appendChild(promptLd);
  }
  promptLd.textContent = JSON.stringify({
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
          "name": promptCreator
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
  });

  // Setup multi-image gallery state
  const allImages = (p.images && Array.isArray(p.images) && p.images.length > 0)
    ? p.images.filter(Boolean)
    : (p.image ? [p.image] : []);
  currentDetailImages = allImages;
  currentDetailImageIndex = 0;
  updateDetailCarouselDisplay();

  // Populate all detail page elements
  const set = (id: string, val: string) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  const setHTML = (id: string, val: string) => { const el = document.getElementById(id); if (el) el.innerHTML = val; };

  set('detail-breadcrumb-category', p.category);
  const breadcrumbCat = document.getElementById('detail-breadcrumb-category') as HTMLAnchorElement | null;
  if (breadcrumbCat) {
    breadcrumbCat.href = `/${catSlug}`;
  }
  const detailImg = document.getElementById('detail-image') as HTMLImageElement | null;
  if (detailImg) {
    detailImg.alt = `${p.title} – Free ${p.tool || 'AI'} Prompt Reference Image`;
  }
  set('detail-breadcrumb-title', p.title);
  set('detail-tool-text', p.tool);
  set('detail-category-badge', p.category);
  set('detail-title', p.title);
  set('detail-creator-name', promptCreator);
  set('detail-creator-avatar', (promptCreator || 'P').charAt(0).toUpperCase());

  const promptDate = p.createdAt?.seconds 
    ? new Date(p.createdAt.seconds * 1000).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : 'Recently';
  set('detail-date', promptDate);

  setHTML('detail-views', `<i data-lucide="eye" class="w-3.5 h-3.5 text-blue-500"></i> ${formatNumber(p.views)}`);
  setHTML('detail-likes', `<i data-lucide="heart" class="w-3.5 h-3.5 text-rose-500"></i> ${formatNumber(p.likes)}`);
  setHTML('detail-downloads', `<i data-lucide="download" class="w-3.5 h-3.5 text-emerald-500"></i> ${formatNumber(p.downloads || 0)}`);
  
  const statsBar = document.getElementById('detail-stats-bar');
  if (statsBar) statsBar.classList.remove('hidden');

  set('mobile-sticky-title', p.title);
  set('mobile-sticky-tool', p.tool);
  
  const promptTool = (p.tool || '').toLowerCase();
  const otherToolBtn = document.getElementById('detail-generate-btn');
  if (otherToolBtn) {
    if (!promptTool.includes('chatgpt') && !promptTool.includes('gpt') && !promptTool.includes('gemini') && p.tool) {
      otherToolBtn.classList.remove('hidden');
      set('detail-generate-text', `Generate in ${p.tool}`);
    } else {
      otherToolBtn.classList.add('hidden');
    }
  }

  // Tags — use real tags + auto-generated fallback
  const tagsContainer = document.getElementById('detail-tags-container');
  if (tagsContainer) {
    const allTags = [
      ...(p.tags || []).map(t => `#${t}`),
      ...(p.seasonalTags || []).map(t => `#${t}`),
      `#${p.tool}`,
      `#${p.category.replace(/\s+/g, '')}`,
      '#PromptsOne'
    ].filter(Boolean).slice(0, 6);
    tagsContainer.innerHTML = allTags.map(t => `
      <span role="button" tabindex="0" aria-label="Search tag ${t}" onkeydown="if(event.key==='Enter'||event.key===' ')quickSearch('${t.replace('#', '')}')" onclick="quickSearch('${t.replace('#', '')}')" class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-600 font-bold text-[11px] cursor-pointer transition">${t}</span>
    `).join('');
  }

  const promptText = p.prompt || '';
  set('detail-full-prompt', promptText);
  set('detail-char-count', `${promptText.length} chars`);
  set('detail-prompt-subtitle', isMidjourneyPromptTool(p.tool)
    ? `Ready-to-use prompt for ${p.tool} (no forced face-lock added)`
    : 'Ready-to-use prompt with identity preservation instruction');

  const recreateBoxEl = document.getElementById('detail-recreate-box');
  if (recreateBoxEl) {
    recreateBoxEl.innerHTML = buildDetailRecreateBoxHTML(p);
  }

  // Rich Crawlable Guide Content (prompt-specific breakdown eliminates thin content)
  const guideContentEl = document.getElementById('detail-guide-content');
  if (guideContentEl) {
    guideContentEl.innerHTML = buildPromptGuideHTML(p, catSlug);
    if (typeof (window as any).lucide !== 'undefined') (window as any).lucide.createIcons();
  }

  // Reset single prompt clamp state to collapsed (2 lines) and "See more" on load
  const detailFullPromptEl = document.getElementById('detail-full-prompt');
  if (detailFullPromptEl) detailFullPromptEl.classList.add('line-clamp-2');
  const detailToggleText = document.getElementById('detail-prompt-toggle-text');
  if (detailToggleText) detailToggleText.textContent = 'See more';
  const detailToggleIcon = document.getElementById('detail-prompt-toggle-icon');
  if (detailToggleIcon) detailToggleIcon.setAttribute('data-lucide', 'chevron-down');
  isDetailPromptExpanded = false;

  set('detail-negative-text', p.negative || 'blurry, distorted facial features, low resolution, bad anatomy, cropped limbs, text watermark, draft quality, overexposed noise');

  // Output samples — render all available image variations with full uncropped fit
  const outputSamplesEl = document.getElementById('detail-output-samples');
  if (outputSamplesEl) {
    if (currentDetailImages.length > 0) {
      outputSamplesEl.innerHTML = currentDetailImages.map((img, idx) => `
        <div role="button" tabindex="0" aria-label="Select variation ${idx + 1}" onkeydown="if(event.key==='Enter'||event.key===' ')setDetailImageIndex(${idx})" onclick="setDetailImageIndex(${idx})" class="group relative rounded-2xl overflow-hidden bg-[#f4f7f5] shadow-sm min-h-[220px] flex items-center justify-center cursor-pointer border-2 transition ${idx === currentDetailImageIndex ? 'border-[#2d8a45] shadow-md scale-[1.01]' : 'border-[#dde8df] hover:border-[#2d8a45]/50'}">
          <img src="${optimizeImageUrl(img, 'card')}" alt="${p.title} variation ${idx + 1}" width="600" height="750" decoding="async" class="w-full h-auto max-h-[380px] object-contain object-center group-hover:scale-[1.02] transition duration-500" loading="lazy" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />
          <span class="absolute bottom-2 left-2 z-20 px-2.5 py-0.5 rounded-md bg-black/75 text-white text-[10px] font-bold backdrop-blur-md border border-white/10 flex items-center gap-1">
            <i data-lucide="image" class="w-3 h-3 text-[#f5c518]"></i> Variation ${idx + 1}
          </span>
        </div>
      `).join('');
    } else {
      outputSamplesEl.innerHTML = `
        <div class="col-span-full rounded-2xl bg-slate-100 aspect-square flex items-center justify-center text-slate-300">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        </div>
      `;
    }
  }

  // Configure Tool-Specific Recommended Settings & Tips
  const currentToolLower = (p.tool || '').toLowerCase();
  if (currentToolLower.includes('midjourney') && currentToolLower.includes('chatgpt')) {
    set('detail-setting-label-ar', 'Aspect Ratio');
    set('detail-setting-ar', 'Original / Custom (--ar 4:5, 2:3, 1:1, 16:9)');
    set('detail-setting-label-cfg', 'CFG Scale / Guidance');
    set('detail-setting-cfg', '7.5 / Balanced');
    set('detail-setting-label-stylize', 'Stylize Value');
    set('detail-setting-stylize', '250 (--s 250)');
    set('detail-setting-label-model', 'Model Version');
    set('detail-setting-model', 'Midjourney v6.1 + ChatGPT (GPT-4o)');
    setHTML('detail-tips-list', `
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Tuned for both <strong>Midjourney v6.1</strong> and <strong>ChatGPT (GPT-4o)</strong> — copies directly without adding reference-face text.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Matches your target proportions cleanly (use <code class="px-1 py-0.5 rounded bg-slate-100">--ar 4:5</code>, <code class="px-1 py-0.5 rounded bg-slate-100">--ar 2:3</code>, <code class="px-1 py-0.5 rounded bg-slate-100">--ar 1:1</code>, or <code class="px-1 py-0.5 rounded bg-slate-100">--ar 16:9</code> as needed).</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Customize colors, textures, lighting, and props directly in the prompt before generating.</li>
    `);
  } else if (currentToolLower.includes('midjourney')) {
    set('detail-setting-label-ar', 'Aspect Ratio');
    set('detail-setting-ar', 'Original / Custom (--ar 4:5, 2:3, 1:1, 16:9)');
    set('detail-setting-label-cfg', 'CFG Scale / Guidance');
    set('detail-setting-cfg', '7.5');
    set('detail-setting-label-stylize', 'Stylize Value');
    set('detail-setting-stylize', '250 (--s 250)');
    set('detail-setting-label-model', 'Model Version');
    set('detail-setting-model', 'v6.1 / Latest');
    setHTML('detail-tips-list', `
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Best optimized for <strong>Midjourney</strong> engine. High prompt adherence rate.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Use aspect ratio parameter <strong>--ar 4:5</strong> or <strong>--ar 2:3</strong> for vertical posts, or <strong>--ar 16:9</strong> for wide scenes.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Add descriptive lighting keywords like <em>'cinematic volumetric morning sunlight'</em> or <em>'hyper-detailed raytracing'</em> for maximal depth.</li>
    `);
  } else if (currentToolLower.includes('chatgpt') || currentToolLower.includes('dall')) {
    set('detail-setting-label-ar', 'Aspect Ratio');
    set('detail-setting-ar', 'Widescreen (16:9) or Square (1:1)');
    set('detail-setting-label-cfg', 'Image Style');
    set('detail-setting-cfg', 'Vivid / Natural');
    set('detail-setting-label-stylize', 'Output Quality');
    set('detail-setting-stylize', 'HD Resolution');
    set('detail-setting-label-model', 'AI Model');
    set('detail-setting-model', 'GPT-4o / DALL-E 3');
    setHTML('detail-tips-list', `
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Best optimized for <strong>ChatGPT</strong> (DALL-E 3) with natural conversational prompt expansion.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Specify orientation naturally in your prompt, e.g. <em>'in widescreen 16:9 format'</em> or <em>'portrait aspect ratio'</em>.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Upload your reference photo along with the prompt so ChatGPT can match the subject and preserve facial features.</li>
    `);
  } else if (currentToolLower.includes('gemini')) {
    set('detail-setting-label-ar', 'Aspect Ratio');
    set('detail-setting-ar', '16:9 / 1:1 / 9:16');
    set('detail-setting-label-cfg', 'Image Guidance');
    set('detail-setting-cfg', 'High Fidelity');
    set('detail-setting-label-stylize', 'Identity Match');
    set('detail-setting-stylize', 'Face & Features Transfer');
    set('detail-setting-label-model', 'AI Model');
    set('detail-setting-model', 'Imagen 3 / Gemini 2.0');
    setHTML('detail-tips-list', `
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Best optimized for <strong>Google Gemini &amp; Imagen 3</strong> multimodal reasoning.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Upload your photo and request <em>'Keep the exact facial features and identity of the person from the uploaded reference image'</em>.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Request detailed lighting, mood and atmosphere naturally using descriptive English phrases.</li>
    `);
  } else if (currentToolLower.includes('flux')) {
    set('detail-setting-label-ar', 'Aspect Ratio');
    set('detail-setting-ar', '16:9 or 1:1');
    set('detail-setting-label-cfg', 'Guidance Scale');
    set('detail-setting-cfg', '3.5');
    set('detail-setting-label-stylize', 'Inference Steps');
    set('detail-setting-stylize', '28 - 50');
    set('detail-setting-label-model', 'AI Model');
    set('detail-setting-model', 'Flux.1 Schnell / Dev');
    setHTML('detail-tips-list', `
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Best optimized for <strong>Flux</strong> next-generation open diffusion models.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Excellent typography and hand anatomy rendering — describe specific scene text in quotation marks.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Works best with direct descriptive language without requiring negative prompt spam.</li>
    `);
  } else {
    set('detail-setting-label-ar', 'Aspect Ratio');
    set('detail-setting-ar', 'Standard / Flexible');
    set('detail-setting-label-cfg', 'Prompt Adherence');
    set('detail-setting-cfg', 'High Detail');
    set('detail-setting-label-stylize', 'Output Format');
    set('detail-setting-stylize', 'Optimized Generation');
    set('detail-setting-label-model', 'AI Model');
    set('detail-setting-model', p.tool || 'Latest');
    setHTML('detail-tips-list', `
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Best optimized for <strong>${p.tool || 'AI'}</strong> engine. High prompt adherence rate.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Ensure clear lighting and subject descriptions for best generative fidelity.</li>
      <li class="flex items-start gap-2"><i data-lucide="check" class="w-4 h-4 text-emerald-500 shrink-0 mt-0.5"></i> Upload your reference image when using models that support image-to-image face preservation.</li>
    `);
  }

  set('mobile-sticky-title', p.title);
  set('mobile-sticky-tool', p.tool);

  // Related, Recommendations & Sidebars
  renderRelatedPromptsAsync(p);
  renderRecommendationSections(p);
  renderSidebarWidgets();

  // Render detail page dynamic ads & sponsored content
  renderDetailPageAds();
  setupAdObservers();

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// BOOKMARKS & LIKES
// =============================================================================

async function toggleBookmarkCard(id: string, e?: Event) {
  if (e) e.stopPropagation();
  if (!currentUser) {
    showToast('Please sign in to save prompts to your account');
    openAuthModal('login');
    return;
  }
  const isBookmarked = bookmarks.includes(id);
  const bookmarkRef = doc(db, 'users', currentUser.uid, 'bookmarks', id);
  try {
    if (isBookmarked) {
      await deleteDoc(bookmarkRef);
      bookmarks = bookmarks.filter(b => b !== id);
      showToast('Removed from Bookmarks');
    } else {
      await setDoc(bookmarkRef, { promptId: id, createdAt: serverTimestamp() });
      if (!bookmarks.includes(id)) bookmarks = [...bookmarks, id];
      showToast('Saved to Cloud Bookmarks!');
    }
    setCachedData(`promptsone_user_bookmarks_v1_${currentUser.uid}`, bookmarks, true);
    syncBookmarkIconsInDOM();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}/bookmarks/${id}`);
  }
}

async function toggleLikeCard(id: string, e?: Event) {
  if (e) e.stopPropagation();
  if (!currentUser) {
    showToast('Please sign in to like prompts');
    openAuthModal('login');
    return;
  }

  const isLiked = userLikes.includes(id);
  const likeRef = doc(db, 'users', currentUser.uid, 'likes', id);
  const promptRef = doc(db, 'prompts', id);

  try {
    const targetPrompt = findPromptById(id);
    if (isLiked) {
      const nextLikes = Math.max(0, (targetPrompt?.likes || 1) - 1);
      const nextScore = computeBaseScore({ ...(targetPrompt || {}), likes: nextLikes });
      await deleteDoc(likeRef);
      await updateDoc(promptRef, { likes: increment(-1), rankScore: nextScore }).catch(() => {});
      userLikes = userLikes.filter(l => l !== id);
      if (targetPrompt) {
        targetPrompt.likes = nextLikes;
        targetPrompt.rankScore = nextScore;
      }
      showToast('Unliked prompt');
    } else {
      const nextLikes = (targetPrompt?.likes || 0) + 1;
      const nextScore = computeBaseScore({ ...(targetPrompt || {}), likes: nextLikes });
      await setDoc(likeRef, { promptId: id, createdAt: serverTimestamp() });
      await updateDoc(promptRef, { likes: increment(1), rankScore: nextScore }).catch(() => {});
      if (!userLikes.includes(id)) userLikes = [...userLikes, id];
      if (targetPrompt) {
        targetPrompt.likes = nextLikes;
        targetPrompt.rankScore = nextScore;
      }
      showToast('Liked prompt! ❤️');
    }
    setCachedData(`promptsone_user_likes_v1_${currentUser.uid}`, userLikes, true);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${currentUser.uid}/likes/${id}`);
  }
}

async function toggleLikeCurrent() {
  if (!currentSelectedPrompt) return;
  await toggleLikeCard(currentSelectedPrompt.id);
  const countEl = document.getElementById('modal-like-count');
  if (countEl) countEl.innerText = formatNumber(currentSelectedPrompt.likes || 0);
  const detailLikes = document.getElementById('detail-likes');
  if (detailLikes) detailLikes.innerHTML = `<i data-lucide="heart" class="w-3.5 h-3.5 text-rose-500"></i> ${formatNumber(currentSelectedPrompt.likes || 0)}`;
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function downloadCurrentPrompt() {
  if (currentSelectedPrompt) {
    downloadPrompt(currentSelectedPrompt.id);
  }
}

function downloadPrompt(id: string, e?: Event) {
  if (e) e.stopPropagation();
  const p = findPromptById(id);
  if (!p) return;

  const content = `==================================================
PROMPTSONE — ENGINEERED PROMPT
==================================================
Title: ${p.title}
AI Tool: ${p.tool}
Category: ${p.category}
Creator: ${p.creator}
URL: ${window.location.origin}/prompt/${p.slug || p.id}

PROMPT TEXT:
${p.prompt}

NEGATIVE PROMPT:
${p.negative || 'None specified'}

TAGS:
${(p.tags || []).join(', ')}
==================================================`;

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(p.title || 'prompt').replace(/[^a-z0-9]/gi, '_').toLowerCase()}_prompt.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  // Increment download count & rankScore in Firestore (single write)
  p.downloads = (p.downloads || 0) + 1;
  p.rankScore = computeBaseScore(p);
  updateDoc(doc(db, 'prompts', p.id), { downloads: increment(1), rankScore: p.rankScore }).catch(() => {});
  const detailDownloads = document.getElementById('detail-downloads');
  if (detailDownloads) detailDownloads.innerHTML = `<i data-lucide="download" class="w-3.5 h-3.5 text-emerald-500"></i> ${formatNumber(p.downloads)}`;
  showToast('Prompt downloaded!');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// FORM OPTIONS POPULATOR
// =============================================================================

function populateFormCategoryOptions() {
  const select = document.getElementById('form-category') as HTMLSelectElement;
  const searchCatSelect = document.getElementById('search-category-select') as HTMLSelectElement;
  
  const names = new Set<string>();
  categories.forEach(c => { if (c.name) names.add(c.name); });
  const sorted = Array.from(names).sort();
  const optionsHtml = sorted.map(name => `<option value="${name}">${name}</option>`).join('');

  if (select) {
    const cur = select.value;
    select.innerHTML = optionsHtml;
    if (cur) select.value = cur;
  }
  if (searchCatSelect) {
    const curSearch = searchCatSelect.value;
    searchCatSelect.innerHTML = `<option value="all">All Categories</option>` + optionsHtml;
    if (curSearch) searchCatSelect.value = curSearch;
  }
}

// =============================================================================
// AUTH HANDLERS
// =============================================================================

function showAuthError(msg: string) {
  const banner = document.getElementById('auth-error-banner');
  const txt = document.getElementById('auth-error-text');
  if (banner && txt) {
    txt.textContent = msg;
    banner.classList.remove('hidden');
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
  showToast(msg, 'error');
}

function clearAuthError() {
  const banner = document.getElementById('auth-error-banner');
  if (banner) banner.classList.add('hidden');
}

function switchAuthTab(tab: 'login' | 'signup') {
  clearAuthError();
  const loginBtn = document.getElementById('auth-tab-btn-login');
  const signupBtn = document.getElementById('auth-tab-btn-signup');
  const loginForm = document.getElementById('auth-login-form');
  const signupForm = document.getElementById('auth-signup-form');
  const title = document.getElementById('auth-title');
  const subtitle = document.getElementById('auth-subtitle');

  if (tab === 'login') {
    if (loginBtn) {
      loginBtn.className = 'py-2 rounded-xl transition bg-white text-blue-600 shadow-sm';
    }
    if (signupBtn) {
      signupBtn.className = 'py-2 rounded-xl transition text-slate-600 hover:text-slate-900';
    }
    if (loginForm) loginForm.classList.remove('hidden');
    if (signupForm) signupForm.classList.add('hidden');
    if (title) title.innerText = 'Welcome Back to PromptsOne';
    if (subtitle) subtitle.innerText = 'Sign in to access your saved prompts & bookmarks';
  } else {
    if (signupBtn) {
      signupBtn.className = 'py-2 rounded-xl transition bg-white text-emerald-600 shadow-sm';
    }
    if (loginBtn) {
      loginBtn.className = 'py-2 rounded-xl transition text-slate-600 hover:text-slate-900';
    }
    if (signupForm) signupForm.classList.remove('hidden');
    if (loginForm) loginForm.classList.add('hidden');
    if (title) title.innerText = 'Create Free Account';
    if (subtitle) subtitle.innerText = 'Register with your name, email & password in seconds';
  }
}

function openAuthModal(type: 'login' | 'signup' = 'login') {
  clearAuthError();
  const modal = document.getElementById('auth-modal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.removeAttribute('aria-hidden');
    modal.removeAttribute('hidden');
    document.body.classList.add('modal-scroll-lock');
  }
  switchAuthTab(type);
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

async function handleGoogleSignIn() {
  clearAuthError();
  try {
    showToast('Connecting with Google...', 'info');
    await signInWithPopup(auth, googleProvider);
    closeModal('auth-modal');
    showToast('Signed in with Google!');
  } catch (error: any) {
    showAuthError(`Google Sign-In: ${error.message || error}`);
  }
}

async function handleSignInSubmit(e: Event) {
  e.preventDefault();
  clearAuthError();

  const emailInput = document.getElementById('auth-login-email') as HTMLInputElement;
  const passInput = document.getElementById('auth-login-password') as HTMLInputElement;
  const btn = document.getElementById('auth-login-btn') as HTMLButtonElement;

  const email = emailInput ? emailInput.value.trim() : '';
  const password = passInput ? passInput.value : '';

  if (!email || !password) {
    showAuthError('Please enter both your email address and password');
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<svg class="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg> Signing In...';
  }

  try {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      showToast('Welcome back! Signed in successfully.');
      closeModal('auth-modal');
      return;
    } catch (loginErr: any) {
      // If user not found or invalid credential, seamlessly try auto-creating account if password is valid
      if (loginErr.code === 'auth/invalid-credential' || loginErr.code === 'auth/user-not-found') {
        if (password.length >= 6) {
          try {
            const cred = await createUserWithEmailAndPassword(auth, email, password);
            const derivedName = email.split('@')[0].replace(/[._-]+/g, ' ');
            const formattedName = derivedName.charAt(0).toUpperCase() + derivedName.slice(1);
            try {
              await updateProfile(cred.user, { displayName: formattedName });
              await syncUserDoc(cred.user);
            } catch (_) {}
            showToast(`Welcome! Account created for ${email}`, 'success');
            closeModal('auth-modal');
            return;
          } catch (autoCreateErr: any) {
            // If email already in use, then password was indeed incorrect for existing account
            if (autoCreateErr.code === 'auth/email-already-in-use') {
              showAuthError('Incorrect password for this account. Please verify your password or sign in with Google.');
              return;
            }
            throw autoCreateErr;
          }
        } else {
          showAuthError('Invalid credentials. Password must be at least 6 characters.');
          return;
        }
      } else if (loginErr.code === 'auth/wrong-password') {
        showAuthError('Incorrect password for this account. Please re-enter your password.');
        return;
      } else if (loginErr.code === 'auth/too-many-requests') {
        showAuthError('Too many failed attempts. Please wait a minute or continue with Google.');
        return;
      } else {
        throw loginErr;
      }
    }
  } catch (err: any) {
    showAuthError(err.message || 'Unable to sign in. Please check your credentials or try Google Sign-In.');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="log-in" class="w-3.5 h-3.5"></i> Sign In';
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  }
}

async function handleSignUpSubmit(e: Event) {
  e.preventDefault();
  clearAuthError();

  const nameInput = document.getElementById('auth-signup-name') as HTMLInputElement;
  const emailInput = document.getElementById('auth-signup-email') as HTMLInputElement;
  const passInput = document.getElementById('auth-signup-password') as HTMLInputElement;
  const confirmInput = document.getElementById('auth-signup-confirm-password') as HTMLInputElement;
  const btn = document.getElementById('auth-signup-btn') as HTMLButtonElement;

  const fullName = nameInput ? nameInput.value.trim() : '';
  const email = emailInput ? emailInput.value.trim() : '';
  const password = passInput ? passInput.value : '';
  const confirmPass = confirmInput ? confirmInput.value : '';

  if (!fullName) {
    showAuthError('Please enter your full name');
    return;
  }
  if (!email || !password) {
    showAuthError('Please enter your email and password');
    return;
  }
  if (password.length < 6) {
    showAuthError('Password must be at least 6 characters long');
    return;
  }
  if (password !== confirmPass) {
    showAuthError('Passwords do not match. Please verify your password confirmation.');
    return;
  }

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<svg class="animate-spin w-3.5 h-3.5" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path></svg> Creating Account...';
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    try {
      await updateProfile(cred.user, { displayName: fullName });
      await syncUserDoc(cred.user);
    } catch (_) {}
    showToast(`Account created! Welcome, ${fullName}!`, 'success');
    closeModal('auth-modal');
  } catch (err: any) {
    if (err.code === 'auth/email-already-in-use') {
      showAuthError('An account already exists with this email. Please switch to "Sign In".');
      switchAuthTab('login');
      const loginEmail = document.getElementById('auth-login-email') as HTMLInputElement;
      if (loginEmail) loginEmail.value = email;
    } else {
      showAuthError(err.message || 'Registration failed. Please check your details.');
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i data-lucide="user-plus" class="w-3.5 h-3.5"></i> Create Free Account';
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
  }
}

// Fallback compatibility
async function handleEmailAuthSubmit(e: Event) {
  handleSignInSubmit(e);
}

async function handleUserLogout() {
  try {
    await firebaseSignOut(auth);
    showToast('Signed out successfully');
    navigateTo('home');
  } catch (err) {
    console.error('Logout error:', err);
  }
}

function closeModal(modalId: string) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden', 'true');
    modal.setAttribute('hidden', '');
  }
  if (modalId === 'prompt-modal') {
    modalImageRequestId++;
    if (activeModalLoader) {
      activeModalLoader.onload = null;
      activeModalLoader.onerror = null;
      activeModalLoader.src = '';
      activeModalLoader = null;
    }
    setImageSlotLoadingState('modal-image-frame', 'modal-image', 'modal-image-skeleton', 'relative z-20 max-h-[500px] w-full object-contain rounded-2xl shadow-md transition-opacity duration-200 opacity-0');
    const modalSk = document.getElementById('modal-image-skeleton');
    if (modalSk) modalSk.classList.add('hidden');
    const modalImg = document.getElementById('modal-image') as HTMLImageElement | null;
    if (modalImg) modalImg.dataset.promptKey = '';
    const titleEl = document.getElementById('modal-title');
    if (titleEl) titleEl.innerText = 'AI Prompt Quick View';
    const promptTextEl = document.getElementById('modal-prompt-text');
    if (promptTextEl) promptTextEl.innerText = '';
    currentSelectedPrompt = null;
  }
  const hasVisibleModal = ['prompt-modal', 'auth-modal', 'add-prompt-modal'].some(id => {
    const el = document.getElementById(id);
    return el && !el.classList.contains('hidden');
  });
  if (!hasVisibleModal) {
    document.body.classList.remove('modal-scroll-lock');
  }
}

// =============================================================================
// TOAST
// =============================================================================

function showToast(msg: string, type: 'success' | 'error' | 'info' | 'warning' = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  const iconName = type === 'error' ? 'alert-circle' : type === 'warning' ? 'alert-triangle' : type === 'info' ? 'info' : 'check-circle-2';
  const iconColor = type === 'error' ? 'text-rose-400' : type === 'warning' ? 'text-amber-400' : type === 'info' ? 'text-blue-400' : 'text-emerald-400';
  toast.className = 'bg-slate-900 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-2xl flex items-center gap-2 border border-slate-700 pointer-events-auto';
  toast.innerHTML = `<i data-lucide="${iconName}" class="w-4 h-4 ${iconColor}"></i> <span>${msg}</span>`;
  container.appendChild(toast);
  if (typeof lucide !== 'undefined') lucide.createIcons();
  setTimeout(() => { toast.remove(); }, 3500);
}

// =============================================================================
// TYPEWRITER
// =============================================================================

let typewriterPhrases = [
  "Create a Ganesh Chaturthi gold poster with volumetric lights...",
  "Diwali festival celebration vector greeting with oil lamps...",
  "Hyperrealistic cyberpunk city in heavy rain, 8k resolution...",
  "Modern luxury real estate flyer mockup, minimal architecture...",
  "Cute 3D Pixar style character standing in enchanted forest...",
  "High conversion SaaS landing page hero prompt for ChatGPT..."
];
let typewriterIndex = 0;
let charIndex = 0;
let isDeleting = false;
let typewriterSpeed = 80;

function initTypewriter() {
  const el = document.getElementById('hero-typewriter-text');
  if (!el) return;

  // Respect user's accessibility preference — no animation if motion is reduced
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.innerText = typewriterPhrases[0];
    return;
  }

  const currentPhrase = typewriterPhrases[typewriterIndex];
  if (isDeleting) { charIndex--; typewriterSpeed = 40; }
  else { charIndex++; typewriterSpeed = 70; }
  el.innerText = currentPhrase.substring(0, charIndex);
  if (!isDeleting && charIndex === currentPhrase.length) { isDeleting = true; typewriterSpeed = 2200; }
  else if (isDeleting && charIndex === 0) {
    isDeleting = false;
    typewriterIndex = (typewriterIndex + 1) % typewriterPhrases.length;
    typewriterSpeed = 400;
  }
  setTimeout(initTypewriter, typewriterSpeed);
}


// =============================================================================
// UI HELPERS
// =============================================================================

function scrollToSection(sectionId: string) {
  if (activeView !== 'home') navigateTo('home');
  setTimeout(() => {
    const el = document.getElementById(sectionId);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  }, 100);
}

function toggleMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  if (menu) {
    const linksWrap = document.getElementById('mobile-menu-links');
    if (linksWrap && linksWrap.children.length === 0) {
      linksWrap.innerHTML = `
        <button onclick="navigateTo('home'); toggleMobileMenu()" class="w-full text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium flex items-center gap-2">
          <i data-lucide="home" class="w-4 h-4"></i> Home
        </button>
        <button onclick="navigateTo('search'); toggleMobileMenu()" class="w-full text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium flex items-center gap-2">
          <i data-lucide="search" class="w-4 h-4"></i> Search Prompts
        </button>
        <button onclick="navigateToTrending(); toggleMobileMenu()" class="w-full text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium flex items-center gap-2">
          <i data-lucide="sparkles" class="w-4 h-4 text-amber-500"></i> Trending Prompts
        </button>
        <button onclick="navigateToCategories(); toggleMobileMenu()" class="w-full text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium flex items-center gap-2">
          <i data-lucide="layout-grid" class="w-4 h-4"></i> All Categories
        </button>
        <button onclick="navigateTo('collections'); toggleMobileMenu()" class="w-full text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium flex items-center gap-2">
          <i data-lucide="layers" class="w-4 h-4"></i> Collections
        </button>
        <button onclick="navigateTo('blog'); toggleMobileMenu()" class="w-full text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium flex items-center gap-2">
          <i data-lucide="book-open" class="w-4 h-4"></i> Blog
        </button>
        <button onclick="navigateTo('contact'); toggleMobileMenu()" class="w-full text-left px-3 py-2 rounded-lg text-slate-700 hover:bg-slate-100 font-medium flex items-center gap-2">
          <i data-lucide="mail" class="w-4 h-4"></i> Contact Us
        </button>
      `;
      if (typeof lucide !== 'undefined') lucide.createIcons();
    }
    const isHidden = menu.classList.toggle('hidden');
    if (isHidden) {
      menu.setAttribute('aria-hidden', 'true');
      menu.setAttribute('hidden', '');
    } else {
      menu.removeAttribute('aria-hidden');
      menu.removeAttribute('hidden');
    }
  }
}

function openAiAssistantModal() {
  const modal = document.getElementById('ai-assistant-modal');
  if (modal) modal.classList.remove('hidden');
}

function closeAiAssistantModal() {
  const modal = document.getElementById('ai-assistant-modal');
  if (modal) modal.classList.add('hidden');
}

function generateAiPromptAssist() {
  const ideaEl = document.getElementById('ai-assist-idea') as HTMLInputElement;
  const toolEl = document.getElementById('ai-assist-tool') as HTMLSelectElement;
  const styleEl = document.getElementById('ai-assist-style') as HTMLSelectElement;
  const idea = ideaEl ? ideaEl.value.trim() : '';
  const tool = toolEl ? toolEl.value : 'Midjourney v6.1';
  const style = styleEl ? styleEl.value : 'Photorealistic 8k';
  if (!idea) { showToast('Please enter your concept idea'); return; }
  const generatedPrompt = `High quality ${style} rendering of ${idea}. Masterpiece, hyperdetailed, volumetric lighting, octanerender, 8k resolution, award winning visuals, cinematic depth of field, vivid color accuracy --v 6.1 --ar 16:9`;
  closeAiAssistantModal();
  openAddPromptModal();
  const titleInput = document.getElementById('form-title') as HTMLInputElement;
  const toolInput = document.getElementById('form-tool') as HTMLSelectElement;
  const textInput = document.getElementById('form-prompt-text') as HTMLTextAreaElement;
  if (titleInput) titleInput.value = `${idea.slice(0, 30)} (${style})`;
  if (toolInput) toolInput.value = tool.includes('Midjourney') ? 'Midjourney' : tool.includes('ChatGPT') ? 'ChatGPT' : 'Flux';
  if (textInput) textInput.value = generatedPrompt;
  showToast('AI Prompt generated! Review and save to gallery.');
}

function handleLiveSearchInput(query: string) {
  const autocompleteEl = document.getElementById('search-autocomplete');
  const resultsEl = document.getElementById('autocomplete-results');
  if (!autocompleteEl || !resultsEl) return;

  // Pre-load full search catalog when user focuses/types in hero search bar
  if (!searchCatalogLoaded) {
    ensureSearchCatalogLoaded().then(() => {
      const heroInput = document.getElementById('hero-search-input') as HTMLInputElement | null;
      if (heroInput && heroInput.value.trim()) {
        handleLiveSearchInput(heroInput.value);
      }
    });
  }

  if (!query || query.trim().length === 0) {
    autocompleteEl.classList.add('hidden');
    return;
  }
  const q = query.toLowerCase().trim();
  const matches = prompts
    .filter(p => {
      const allText = [p.title, p.prompt, p.category, p.tool, ...(p.tags || [])].join(' ').toLowerCase();
      return allText.includes(q) && (p.status === 'approved' || currentUserRole === 'admin');
    })
    .map(p => ({ ...p, _score: computeRankScore(p, q) }))
    .sort((a, b) => (b._score ?? 0) - (a._score ?? 0))
    .slice(0, 5);

  if (matches.length === 0) {
    if (!searchCatalogLoaded || (q.length >= 2 && !searchCacheMissRefreshed)) {
      if (searchCatalogLoaded) searchCacheMissRefreshed = true;
      resultsEl.innerHTML = `<div class="px-4 py-3 text-xs text-emerald-700 font-medium">Searching all prompts...</div>`;
      ensureSearchCatalogLoaded(searchCacheMissRefreshed).then(() => {
        const heroInput = document.getElementById('hero-search-input') as HTMLInputElement | null;
        if (heroInput && heroInput.value.trim().toLowerCase() === q) {
          handleLiveSearchInput(heroInput.value);
        }
      });
    } else {
      resultsEl.innerHTML = `<div class="px-4 py-3 text-xs text-slate-400 font-medium">No matching prompts found</div>`;
    }
  } else {
    resultsEl.innerHTML = matches.map(p => `
      <div role="button" tabindex="0" aria-label="Open prompt ${p.title}" onkeydown="if(event.key==='Enter'||event.key===' '){openPromptDetail('${p.id}');document.getElementById('search-autocomplete')?.classList.add('hidden');}" onclick="openPromptDetail('${p.id}'); document.getElementById('search-autocomplete')?.classList.add('hidden');" class="px-4 py-2.5 hover:bg-slate-50 cursor-pointer flex items-center justify-between border-b border-slate-100 last:border-0 transition">
        <div class="flex items-center gap-3">
          <img src="${optimizeImageUrl(p.image, 'thumb')}" alt="${p.title} thumbnail" width="32" height="32" loading="lazy" decoding="async" class="w-8 h-8 rounded-lg object-cover" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />
          <div>
            <p class="text-xs font-bold text-slate-800 line-clamp-1">${p.title}</p>
            <p class="text-[10px] text-slate-400 font-medium">${p.tool} • ${p.category}</p>
          </div>
        </div>
        <i data-lucide="chevron-right" class="w-4 h-4 text-slate-300"></i>
      </div>
    `).join('');
    if (typeof lucide !== 'undefined') lucide.createIcons();
  }
  autocompleteEl.classList.remove('hidden');
}

function resetSearchFilters() {
  const mainInput = document.getElementById('main-search-page-input') as HTMLInputElement;
  const catSelect = document.getElementById('search-category-select') as HTMLSelectElement;
  const toolSelect = document.getElementById('search-tool-select') as HTMLSelectElement;
  if (mainInput) mainInput.value = '';
  if (catSelect) catSelect.value = 'all';
  if (toolSelect) toolSelect.value = 'all';
  triggerSearchFilter();
  showToast('Search filters cleared');
}

function toggleSelectAllAdminPrompts(checked: boolean) {
  document.querySelectorAll('.admin-select-cb').forEach((cb: any) => { cb.checked = checked; });
}

function openPromptModal(id: string) {
  let p = findPromptById(id);
  if (!p && prompts.length > 0) p = prompts[0];
  if (!p) return;
  currentSelectedPrompt = p;
  const set = (id: string, val: string) => { const el = document.getElementById(id); if (el) el.innerText = val; };
  const modalImgSrc = getPromptBrandedImageUrl(p, 'hero', 'webp');
  const modalFallback = optimizeImageUrl(p.image, 'hero');
  loadKeyedImageIntoSlot({
    frameId: 'modal-image-frame',
    imgId: 'modal-image',
    skeletonId: 'modal-image-skeleton',
    imgClassName: 'relative z-20 max-h-[500px] w-full object-contain rounded-2xl shadow-md transition-opacity duration-200',
    src: modalImgSrc,
    alt: `${p.title} – Free ${p.tool || 'AI'} Prompt Reference Image`,
    promptKey: p.id || p.slug || String(Date.now()),
    fallbackSrc: modalFallback !== modalImgSrc ? modalFallback : FALLBACK_PROMPT_IMAGE,
    isModal: true
  });
  set('modal-tool', p.tool);
  set('modal-category', p.category);
  set('modal-title', p.title);
  set('modal-prompt-text', p.prompt);
  set('modal-negative-prompt', p.negative || 'None specified');
  const rawModalCr = (p.creator || '').toLowerCase().trim();
  const modalCreator = (rawModalCr.includes('localride') || rawModalCr.includes('krishna') || rawModalCr.includes('promtsone') || rawModalCr.includes('promt') || rawModalCr.includes('gangareddy') || !p.creator) 
    ? 'PromptsOne' 
    : p.creator;
  set('modal-creator-name', modalCreator);
  set('modal-creator-avatar', (modalCreator || 'P').charAt(0).toUpperCase());
  set('modal-like-count', formatNumber(p.likes || 0));
  const modal = document.getElementById('prompt-modal');
  if (modal) {
    modal.classList.remove('hidden');
    modal.removeAttribute('hidden');
    modal.removeAttribute('aria-hidden');
  }
  document.body.classList.add('modal-scroll-lock');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

function copyModalPrompt() {
  if (currentSelectedPrompt) {
    navigator.clipboard.writeText(currentSelectedPrompt.prompt);
    currentSelectedPrompt.copyCount = (currentSelectedPrompt.copyCount || 0) + 1;
    updateDoc(doc(db, 'prompts', currentSelectedPrompt.id), { copyCount: increment(1) }).catch(() => {});
    incrementCopiedTodayCounter();
    showToast('Prompt copied to clipboard!');
  }
}

function toggleBookmarkCurrent() {
  if (currentSelectedPrompt) toggleBookmarkCard(currentSelectedPrompt.id);
}

// =============================================================================
// SEASONAL THEME
// =============================================================================

function getSeasonalKeywords(themeKey: string): string[] {
  const theme = EVENT_THEMES[themeKey];
  if (!theme || !theme.chips) return [];
  return theme.chips.map(c => c.query.toLowerCase());
}

function applyThemeUI(themeKey: string) {
  const theme = EVENT_THEMES[themeKey];
  if (!theme) return;

  const heroSec = document.getElementById('hero-section');
  if (heroSec) heroSec.className = `relative pt-8 pb-12 lg:pt-12 lg:pb-16 overflow-hidden transition-all duration-700 ${theme.bgClass}`;

  const badge = document.getElementById('hero-event-badge');
  if (badge) badge.innerText = theme.badge;

  document.querySelectorAll('.event-theme-btn').forEach(btn => {
    btn.className = 'event-theme-btn px-3 py-1 rounded-full text-slate-600 hover:text-slate-900 transition flex items-center gap-1 font-semibold';
  });
  const activeBtn = document.getElementById(`event-btn-${themeKey}`);
  if (activeBtn) activeBtn.className = 'event-theme-btn px-3 py-1 rounded-full transition flex items-center gap-1 bg-blue-600 text-white shadow-sm font-bold';

  const chipsContainer = document.getElementById('hero-popular-chips');
  if (chipsContainer && theme.chips) {
    chipsContainer.innerHTML = theme.chips.map(c => `
      <button onclick="quickSearch('${c.query}')" class="px-3 py-1.5 rounded-full bg-white hover:bg-slate-100 text-slate-800 font-medium border border-slate-200/90 shadow-sm transition transform hover:scale-105 flex items-center gap-1">
        ${c.text}
      </button>
    `).join('');
  }
}

function setEventTheme(themeKey: string) {
  const theme = EVENT_THEMES[themeKey];
  if (!theme) return;
  currentEventTheme = themeKey;
  applyThemeUI(themeKey);
  // Re-rank gallery and trending with new seasonal boost
  renderGalleryFromCache();
  renderTrendingPromptsFromCache();
  showToast(`${themeKey === 'ai_core' ? '⚡ AI Core' : themeKey.charAt(0).toUpperCase() + themeKey.slice(1)} theme active`);
}

function switchAdminTab(tabName: string) {
  document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('bg-white', 'text-blue-600', 'shadow-sm'));
  const activeTab = document.getElementById(`admin-tab-${tabName}`);
  if (activeTab) activeTab.classList.add('bg-white', 'text-blue-600', 'shadow-sm');
  document.getElementById('admin-panel-prompts')?.classList.add('hidden');
  document.getElementById('admin-panel-categories')?.classList.add('hidden');
  document.getElementById('admin-panel-analytics')?.classList.add('hidden');
  document.getElementById(`admin-panel-${tabName}`)?.classList.remove('hidden');

  // Render tab-specific content on switch
  if (tabName === 'analytics') renderAdminAnalytics();
  if (tabName === 'categories') renderAdminCategoriesPanel();
}

// =============================================================================
// ADMIN ANALYTICS — Real Firestore-derived metrics
// =============================================================================

function renderAdminAnalytics() {
  const displayPrompts = adminAllPrompts.length > 0 ? adminAllPrompts : prompts;
  if (displayPrompts.length === 0) return;

  // Summary cards
  const summaryEl = document.getElementById('admin-analytics-summary');
  if (summaryEl) {
    const total = displayPrompts.length;
    const totalViews = displayPrompts.reduce((s, p) => s + (p.views || 0), 0);
    const totalLikes = displayPrompts.reduce((s, p) => s + (p.likes || 0), 0);
    const totalCopies = displayPrompts.reduce((s, p) => s + (p.copyCount || 0), 0);
    const featured = displayPrompts.filter(p => p.featured).length;
    const trending = displayPrompts.filter(p => p.trending).length;

    summaryEl.innerHTML = [
      { label: 'Total Prompts', val: total, color: 'text-slate-900' },
      { label: 'Total Views', val: formatNumber(totalViews), color: 'text-blue-600' },
      { label: 'Total Likes', val: formatNumber(totalLikes), color: 'text-rose-500' },
      { label: 'Total Copies', val: formatNumber(totalCopies), color: 'text-amber-600' },
      { label: 'Featured', val: featured, color: 'text-yellow-600' },
      { label: 'Trending', val: trending, color: 'text-orange-600' },
      { label: 'Approved', val: displayPrompts.filter(p => p.status === 'approved').length, color: 'text-emerald-600' },
      { label: 'Pending', val: displayPrompts.filter(p => p.status === 'pending').length, color: 'text-amber-600' },
    ].map(s => `
      <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <span class="text-[10px] text-slate-500 font-bold uppercase tracking-wider">${s.label}</span>
        <div class="text-2xl font-extrabold ${s.color} mt-1">${s.val}</div>
      </div>
    `).join('');
  }

  // Top 5 prompts by views
  const topViewsEl = document.getElementById('admin-top-prompts-views');
  if (topViewsEl) {
    const topByViews = [...displayPrompts]
      .sort((a, b) => (b.views || 0) - (a.views || 0))
      .slice(0, 5);

    topViewsEl.innerHTML = topByViews.map((p, i) => `
      <div class="px-4 py-2.5 flex items-center gap-3">
        <span class="w-5 h-5 rounded-full bg-slate-100 text-slate-500 font-extrabold text-[10px] flex items-center justify-center shrink-0">${i + 1}</span>
        <img src="${optimizeImageUrl(p.image, 'thumb')}" alt="${p.title} thumbnail" class="w-8 h-8 rounded-lg object-cover shrink-0" loading="lazy" decoding="async" width="32" height="32" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />
        <div class="flex-1 min-w-0">
          <div class="font-bold text-slate-800 truncate">${p.title}</div>
          <div class="text-[10px] text-slate-400">${p.tool} \u00b7 ${p.category}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="font-extrabold text-blue-600">${formatNumber(p.views || 0)}</div>
          <div class="text-[10px] text-slate-400">views</div>
        </div>
      </div>
    `).join('');
  }

  // Tool distribution
  const toolDistEl = document.getElementById('admin-tool-distribution');
  if (toolDistEl) {
    const toolCounts: Record<string, number> = {};
    displayPrompts.forEach(p => { toolCounts[p.tool] = (toolCounts[p.tool] || 0) + 1; });
    const maxTool = Math.max(...Object.values(toolCounts));
    const sorted = Object.entries(toolCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);

    toolDistEl.innerHTML = sorted.map(([tool, count]) => `
      <div class="flex items-center gap-2 text-[11px]">
        <span class="w-24 font-semibold text-slate-700 truncate shrink-0">${tool}</span>
        <div class="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
          <div class="h-full bg-blue-500 rounded-full transition-all" style="width:${Math.round((count / maxTool) * 100)}%"></div>
        </div>
        <span class="font-bold text-slate-600 shrink-0 w-6 text-right">${count}</span>
      </div>
    `).join('');
  }

  // Category distribution
  const catDistEl = document.getElementById('admin-category-distribution');
  if (catDistEl) {
    const catCounts: Record<string, number> = {};
    displayPrompts.forEach(p => { catCounts[p.category] = (catCounts[p.category] || 0) + 1; });
    const maxCat = Math.max(...Object.values(catCounts));
    const sorted = Object.entries(catCounts).sort((a, b) => b[1] - a[1]).slice(0, 8);

    catDistEl.innerHTML = sorted.map(([cat, count]) => `
      <div class="flex items-center gap-2 text-[11px]">
        <span class="w-24 font-semibold text-slate-700 truncate shrink-0">${cat}</span>
        <div class="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
          <div class="h-full bg-indigo-500 rounded-full transition-all" style="width:${Math.round((count / maxCat) * 100)}%"></div>
        </div>
        <span class="font-bold text-slate-600 shrink-0 w-6 text-right">${count}</span>
      </div>
    `).join('');
  }

  // Recent activity (last 10 by createdAt)
  const recentEl = document.getElementById('admin-recent-activity');
  if (recentEl) {
    const recent = [...displayPrompts]
      .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))
      .slice(0, 10);

    if (recent.length === 0) {
      recentEl.innerHTML = `<div class="px-4 py-6 text-center text-slate-400 text-xs">No activity data available</div>`;
    } else {
      recentEl.innerHTML = recent.map(p => {
        const date = p.createdAt?.seconds
          ? new Date(p.createdAt.seconds * 1000).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
          : 'Unknown date';
        const statusColor = p.status === 'approved' ? 'text-emerald-600 bg-emerald-50' : p.status === 'rejected' ? 'text-rose-600 bg-rose-50' : 'text-amber-600 bg-amber-50';
        return `
          <div class="px-4 py-2.5 flex items-center gap-3">
            <img src="${optimizeImageUrl(p.image, 'thumb')}" alt="${p.title} thumbnail" class="w-8 h-8 rounded-lg object-cover shrink-0" loading="lazy" decoding="async" width="32" height="32" onerror="this.onerror=null;this.src='${FALLBACK_PROMPT_IMAGE}';" />
            <div class="flex-1 min-w-0">
              <div class="font-bold text-slate-800 truncate">${p.title}</div>
              <div class="text-[10px] text-slate-400">${p.tool} \u00b7 ${p.category} \u00b7 ${date}</div>
            </div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold ${statusColor}">${p.status || 'pending'}</span>
          </div>
        `;
      }).join('');
    }
  }
}

// =============================================================================
// ADMIN CATEGORIES PANEL — Live list with delete
// =============================================================================

function renderAdminCategoriesPanel() {
  const listEl = document.getElementById('admin-categories-list');
  if (!listEl) return;

  if (categories.length === 0) {
    listEl.innerHTML = `<div class="col-span-full text-center text-sm text-slate-400 py-8">No categories yet. Add one above.</div>`;
    return;
  }

  listEl.innerHTML = categories.map(c => `
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <div class="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
          <i data-lucide="${c.icon || 'folder'}" class="w-4 h-4"></i>
        </div>
        <div>
          <div class="font-bold text-slate-800 text-sm">${c.name}</div>
          <div class="text-[10px] text-slate-400">${c.count || 0} prompts</div>
        </div>
      </div>
      <button onclick="deleteCategoryAdmin('${c.id}')" aria-label="Delete ${c.name} category" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition">
        <i data-lucide="trash-2" class="w-4 h-4"></i>
      </button>
    </div>
  `).join('');

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// ADMIN FEATURED / TRENDING TOGGLES
// =============================================================================

function renderAdminTable() {
  // Stub function to prevent compilation/runtime error in app.ts
}

async function toggleFeaturedAdmin(id: string) {
  const p = findPromptById(id);
  if (!p) return;
  const newVal = !p.featured;
  try {
    await updateDoc(doc(db, 'prompts', id), { featured: newVal, updatedAt: serverTimestamp() });
    // Update local cache
    const target = adminAllPrompts.find(x => x.id === id) || prompts.find(x => x.id === id);
    if (target) target.featured = newVal;
    renderAdminTable();
    showToast(newVal ? '⭐ Prompt marked as Featured' : 'Featured removed');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `prompts/${id}`);
  }
}

async function toggleTrendingAdmin(id: string) {
  const p = findPromptById(id);
  if (!p) return;
  const newVal = !p.trending;
  try {
    await updateDoc(doc(db, 'prompts', id), { trending: newVal, updatedAt: serverTimestamp() });
    const target = adminAllPrompts.find(x => x.id === id) || prompts.find(x => x.id === id);
    if (target) target.trending = newVal;
    renderAdminTable();
    showToast(newVal ? '🔥 Prompt marked as Trending' : 'Trending removed');
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `prompts/${id}`);
  }
}


function copyAiAssistPrompt() {
  const outputTextEl = document.getElementById('ai-assist-output-text');
  if (outputTextEl && outputTextEl.innerText) {
    navigator.clipboard.writeText(outputTextEl.innerText);
    showToast('AI engineered prompt copied to clipboard!');
  } else {
    showToast('No generated prompt to copy yet');
  }
}

// =============================================================================
// RELATED PROMPTS — MULTI-FACTOR RELEVANCE SCORING
// =============================================================================

async function renderRelatedPromptsAsync(currentPrompt: PromptItem) {
  const container = document.getElementById('detail-related-prompts-grid');
  if (!container) return;
  if (!container.querySelector('a[href^="/prompt/"]')) {
    renderLoadingSkeleton(container, 6);
  }

  try {
    const catSlug = (currentPrompt.category || 'general').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const relCacheKey = `promptsone_rel_v1_${catSlug}`;
    const cachedRel = getCachedData<PromptItem[]>(relCacheKey, PROMPTS_CACHE_TTL_MS) || [];

    let candidates = dedupePrompts([...cachedRel, ...prompts])
      .filter(p => p.id !== currentPrompt.id && (p.status === 'approved' || currentUserRole === 'admin'));

    const sameCatCached = candidates.filter(p => p.category === currentPrompt.category);

    // Fetch from Firestore ONLY if cache doesn't already hold enough same-category candidates (max 12 docs)
    if (sameCatCached.length < 6) {
      const catQ = query(
        collection(db, 'prompts'),
        where('status', '==', 'approved'),
        where('category', '==', currentPrompt.category),
        limit(12)
      );
      const catSnap = await getDocs(catQ);
      const fetchedCat = catSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) } as PromptItem));
      if (fetchedCat.length > 0) {
        setCachedData(relCacheKey, fetchedCat.map(serializePromptForCache));
        mergePromptsIntoPool(fetchedCat);
        candidates = dedupePrompts([...fetchedCat, ...candidates]).filter(p => p.id !== currentPrompt.id);
      }
    }

    // Only if still under 4 total candidates, fetch 1 bounded general batch (max 12 docs) cached
    if (candidates.length < 4) {
      let generalCached = getCachedData<PromptItem[]>('promptsone_rel_v1_general', PROMPTS_CACHE_TTL_MS);
      if (!generalCached) {
        const backfillSnap = await getDocs(query(collection(db, 'prompts'), where('status', '==', 'approved'), limit(12)));
        generalCached = backfillSnap.docs.map(d => serializePromptForCache({ id: d.id, ...(d.data() as any) } as PromptItem));
        setCachedData('promptsone_rel_v1_general', generalCached);
        mergePromptsIntoPool(generalCached);
      }
      candidates = dedupePrompts([...candidates, ...generalCached]).filter(p => p.id !== currentPrompt.id);
    }

    // Score by multi-factor relevance
    const seasonalKeywords = getSeasonalKeywords(currentEventTheme);
    const currentTags = [...(currentPrompt.tags || []), ...(currentPrompt.seasonalTags || [])];

    const scored = candidates.map(p => {
      let score = 0;
      if (p.category === currentPrompt.category) score += 100;
      if (p.tool === currentPrompt.tool) score += 80;

      const pTags = [...(p.tags || []), ...(p.seasonalTags || [])];
      const sharedTagCount = currentTags.filter(t => pTags.includes(t)).length;
      score += sharedTagCount * 40;

      const textToSearch = `${p.title} ${p.category} ${p.prompt} ${pTags.join(' ')}`.toLowerCase();
      const seasonalMatchCount = seasonalKeywords.filter(k => textToSearch.includes(k)).length;
      if (seasonalMatchCount > 0) score += 60 + (seasonalMatchCount - 1) * 20;

      score += Math.min(50, computeBaseScore(p) / 200);

      return { ...p, _score: score };
    }).sort((a, b) => (b._score ?? 0) - (a._score ?? 0));

    const topRelated = scored.slice(0, scored.length >= 8 ? 8 : (scored.length >= 4 ? 4 : scored.length));
    if (topRelated.length === 0) {
      renderEmptyState(container, 'No related prompts found', 'Explore other categories for inspiration');
      return;
    }
    container.innerHTML = topRelated.map(p => createPromptCardHTML(p)).join('');
    if (typeof lucide !== 'undefined') lucide.createIcons();

  } catch (err) {
    console.warn('Related prompts Firestore query failed — using cache:', err);
    renderRelatedPromptsFromCache(currentPrompt);
  }
}

function renderRelatedPromptsFromCache(currentPrompt: PromptItem) {
  const container = document.getElementById('detail-related-prompts-grid');
  if (!container) return;

  const candidates = dedupePrompts([...prompts])
    .filter(p => p.id !== currentPrompt.id && p.status === 'approved');

  if (candidates.length === 0) {
    renderEmptyState(container, 'No related prompts found');
    return;
  }

  const currentTags = [...(currentPrompt.tags || []), ...(currentPrompt.seasonalTags || [])];

  const scored = candidates.map(p => {
    let score = 0;
    if (p.category === currentPrompt.category) score += 100;
    if (p.tool === currentPrompt.tool) score += 80;
    const pTags = [...(p.tags || []), ...(p.seasonalTags || [])];
    const sharedTagCount = currentTags.filter(t => pTags.includes(t)).length;
    score += sharedTagCount * 40;
    score += computeRankScore(p, '') * 0.01;
    return { ...p, _score: score };
  }).sort((a, b) => (b._score ?? 0) - (a._score ?? 0));

  const topRelated = scored.slice(0, scored.length >= 8 ? 8 : (scored.length >= 4 ? 4 : scored.length));
  if (topRelated.length === 0) {
    renderEmptyState(container, 'No related prompts found');
    return;
  }
  container.innerHTML = topRelated.map(p => createPromptCardHTML(p)).join('');
  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// RECOMMENDATION SECTIONS — CANONICAL RANKING (CACHE-FIRST)
// =============================================================================

async function renderRecommendationSections(currentPrompt: PromptItem) {
  const cachedGeneral = getCachedData<PromptItem[]>('promptsone_rel_v1_general', PROMPTS_CACHE_TTL_MS) || [];
  let allAvailable = dedupePrompts([...prompts, ...cachedGeneral])
    .filter(p => p.id !== currentPrompt.id && (p.status === 'approved' || currentUserRole === 'admin'));

  if (allAvailable.length < 8) {
    try {
      const qSnap = await getDocs(query(collection(db, 'prompts'), where('status', '==', 'approved'), limit(12)));
      const fetched = qSnap.docs.map(d => serializePromptForCache({ id: d.id, ...(d.data() as any) } as PromptItem));
      setCachedData('promptsone_rel_v1_general', fetched);
      mergePromptsIntoPool(fetched);
      allAvailable = dedupePrompts([...allAvailable, ...fetched]).filter(p => p.id !== currentPrompt.id);
    } catch { /* use in-memory */ }
  }

  const fillSection = (id: string, items: PromptItem[]) => {
    const el = document.getElementById(id);
    if (!el) return;
    const pool = items.length >= 4 ? items : allAvailable;
    const count = pool.length >= 8 ? 8 : (pool.length >= 4 ? 4 : pool.length);
    const toRender = pool.slice(0, count);
    if (toRender.length > 0) {
      el.innerHTML = toRender.map(p => createPromptCardHTML(p)).join('');
    }
  };

  const trending = allAvailable
    .filter(p => p.trending)
    .map(p => ({ ...p, _score: computeRankScore(p, '') }))
    .sort((a, b) => (b._score ?? 0) - (a._score ?? 0));
  fillSection('rec-trending-today', trending);

  const byViews = [...allAvailable].sort((a, b) => (b.views || 0) - (a.views || 0));
  fillSection('rec-people-viewed', byViews);

  const byRecent = [...allAvailable]
    .sort((a, b) => ((b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)));
  fillSection('rec-recently-added', byRecent);

  const recommended = allAvailable
    .map(p => ({ ...p, _score: computeRankScore(p, '') }))
    .sort((a, b) => (b._score ?? 0) - (a._score ?? 0));
  fillSection('rec-recommended-for-you', recommended);

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// SIDEBAR WIDGETS (DETAIL PAGE) — Reuse cached taxonomies & collections
// =============================================================================

async function fetchTaxonomyCountsCached(): Promise<{ cats: Record<string, number>; tools: Record<string, number> }> {
  const CACHE_KEY = 'promptsone_cache_v1_tax_counts';
  const cached = getCachedData<{ cats: Record<string, number>; tools: Record<string, number> }>(CACHE_KEY, CONFIG_CACHE_TTL_MS);
  if (cached && cached.cats && cached.tools) {
    return cached;
  }

  const activeCats = (categories.length > 0 ? categories : DEFAULT_CATEGORIES)
    .filter((c: any) => c.isActive !== false && c.status !== 'inactive');
  const activeTools = (liveAITools.length > 0 ? liveAITools : DEFAULT_AI_TOOLS)
    .filter((t: any) => t.isActive !== false && t.status !== 'inactive');

  const cats: Record<string, number> = {};
  const tools: Record<string, number> = {};

  // If the full catalog cache is already populated, compute in-memory with zero Firestore reads
  const allScopeTotal = scopeTotalCountCache['promptsone_cache_v1_count_all_all'];
  if (typeof allScopeTotal === 'number' && prompts.length >= allScopeTotal && prompts.length > 0) {
    for (const c of activeCats) {
      cats[c.name] = prompts.filter(p => (p.category || '').toLowerCase() === (c.name || '').toLowerCase()).length;
    }
    for (const t of activeTools) {
      tools[t.name] = prompts.filter(p => (p.tool || '').toLowerCase() === (t.name || '').toLowerCase()).length;
    }
    const result = { cats, tools };
    setCachedData(CACHE_KEY, result);
    return result;
  }

  // Otherwise run minimal aggregation count queries once per 30-min cache window
  try {
    await Promise.all([
      ...activeCats.map(async (c: any) => {
        try {
          const snap = await getCountFromServer(
            query(collection(db, 'prompts'), where('status', '==', 'approved'), where('category', '==', c.name))
          );
          cats[c.name] = snap.data().count;
        } catch {
          cats[c.name] = prompts.filter(p => (p.category || '').toLowerCase() === (c.name || '').toLowerCase()).length;
        }
      }),
      ...activeTools.map(async (t: any) => {
        try {
          const variants = Array.from(new Set([t.name, t.name.toLowerCase(), t.name === 'ChatGPT' ? 'ChatGpt' : t.name]));
          const snap = await getCountFromServer(
            query(collection(db, 'prompts'), where('status', '==', 'approved'), where('tool', 'in', variants))
          );
          tools[t.name] = snap.data().count;
        } catch {
          tools[t.name] = prompts.filter(p => (p.tool || '').toLowerCase() === (t.name || '').toLowerCase()).length;
        }
      })
    ]);
    const result = { cats, tools };
    setCachedData(CACHE_KEY, result);
    return result;
  } catch {
    return { cats, tools };
  }
}

async function renderSidebarWidgets() {
  const taxCounts = await fetchTaxonomyCountsCached();

  const catContainer = document.getElementById('sidebar-trending-categories');
  if (catContainer) {
    const activeCats = (categories.length > 0 ? categories : DEFAULT_CATEGORIES)
      .filter((c: any) => c.isActive !== false && c.status !== 'inactive')
      .map((c: any) => {
        const liveCount = taxCounts.cats[c.name];
        const count = typeof liveCount === 'number'
          ? liveCount
          : (prompts.filter(p => (p.category || '').toLowerCase() === (c.name || '').toLowerCase()).length || c.count || 0);
        return { ...c, liveCount: count };
      })
      .sort((a: any, b: any) => (b.liveCount || 0) - (a.liveCount || 0));

    if (activeCats.length > 0) {
      catContainer.innerHTML = activeCats.slice(0, 6).map((c: any) => {
        const catSlug = (c.slug && c.slug !== c.id)
          ? c.slug
          : (c.name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const safeName = (c.name || '').replace(/'/g, "\\'");
        return `
        <a href="/${catSlug}" aria-label="Browse ${escapeHtml(c.name)} prompts"
           onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); selectCategoryFilter('${safeName}');}"
           class="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition no-underline group">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <i data-lucide="${c.icon || 'folder'}" class="w-3.5 h-3.5"></i>
            </div>
            <span class="text-xs font-bold text-slate-800 group-hover:text-emerald-700 truncate">${escapeHtml(c.name)}</span>
          </div>
          ${c.liveCount > 0 ? `<span class="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">${c.liveCount}</span>` : ''}
        </a>`;
      }).join('');
    } else {
      catContainer.innerHTML = `<div class="py-4 text-center text-slate-400"><i data-lucide="folder" class="w-6 h-6 mx-auto mb-1"></i><p class="text-xs">No categories yet</p></div>`;
    }
  }

  // 2. Popular AI Tools — reuse already-loaded liveAITools + cached accurate totals
  const toolsContainer = document.getElementById('sidebar-popular-tools');
  if (toolsContainer) {
    const toolsList = (liveAITools.length > 0 ? liveAITools : DEFAULT_AI_TOOLS)
      .filter((t: any) => t.isActive !== false && t.status !== 'inactive')
      .slice(0, 6);
    if (toolsList.length > 0) {
      toolsContainer.innerHTML = toolsList.map((t: any) => {
        const liveToolCount = taxCounts.tools[t.name];
        const matchCount = typeof liveToolCount === 'number'
          ? liveToolCount
          : prompts.filter(p => (p.tool || '').toLowerCase() === (t.name || '').toLowerCase()).length;
        const toolSlug = (t.slug || t.name || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        const safeTool = (t.name || '').replace(/'/g, "\\'");
        return `
          <a href="/${toolSlug}" aria-label="Browse ${escapeHtml(t.name)} prompts"
             onclick="if(!event.ctrlKey && !event.metaKey){event.preventDefault(); filterByTool('${safeTool}');}"
             class="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition no-underline group">
            <div class="flex items-center gap-2.5 min-w-0">
              <i data-lucide="${t.icon || 'cpu'}" class="w-4 h-4 text-blue-600 shrink-0"></i>
              <span class="text-xs font-bold text-slate-800 group-hover:text-blue-700 truncate">${escapeHtml(t.name)}</span>
            </div>
            ${matchCount > 0 ? `<span class="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">${matchCount} prompts</span>` : ''}
          </a>
        `;
      }).join('');
    } else {
      toolsContainer.innerHTML = `<div class="py-4 text-center text-slate-400"><i data-lucide="cpu" class="w-6 h-6 mx-auto mb-1"></i><p class="text-xs">No AI tools configured</p></div>`;
    }
  }

  // 3. Top Creators — derived from in-memory prompt cache
  const creatorsContainer = document.getElementById('sidebar-top-creators');
  if (creatorsContainer) {
    const creatorMap: Record<string, number> = {};
    dedupePrompts([...prompts, ...adminAllPrompts]).forEach(p => {
      const raw = (p.creator || '').toLowerCase().trim();
      const normName = (raw.includes('localride') || raw.includes('krishna') || raw.includes('promtsone') || raw.includes('promt') || raw.includes('gangareddy') || !raw)
        ? 'PromptsOne'
        : p.creator;
      creatorMap[normName] = (creatorMap[normName] || 0) + (p.likes || 0);
    });
    const topCreators = Object.entries(creatorMap)
      .sort((a, b) => b[1] - a[1]).slice(0, 3)
      .map(([name, likes]) => ({ name, likes }));
    if (topCreators.length > 0) {
      creatorsContainer.innerHTML = topCreators.map(c => `
        <div class="flex items-center justify-between p-2 rounded-2xl bg-slate-50/60 border border-slate-100">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-extrabold text-xs flex items-center justify-center shadow-sm">
              ${c.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h4 class="text-xs font-bold text-slate-900">${c.name}</h4>
              <p class="text-[10px] text-slate-400 font-medium">${formatNumber(c.likes)} likes</p>
            </div>
          </div>
        </div>
      `).join('');
    } else {
      creatorsContainer.innerHTML = `<div class="py-4 text-center text-slate-400"><i data-lucide="users" class="w-6 h-6 mx-auto mb-1"></i><p class="text-xs">No creators yet</p></div>`;
    }
  }

  // 4. & 5. Collections — single cached fetch shared by both sidebars
  const festEl = document.getElementById('sidebar-festival-collections');
  const bizEl = document.getElementById('sidebar-business-collections');
  if (festEl || bizEl) {
    let allCols = getCachedData<any[]>('promptsone_cache_v1_collections_all', CONFIG_CACHE_TTL_MS);
    if (!allCols) {
      try {
        const snap = await getDocs(query(collection(db, 'collections'), orderBy('order', 'asc'), limit(15)));
        allCols = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
        setCachedData('promptsone_cache_v1_collections_all', allCols);
      } catch {
        allCols = [];
      }
    }

    const paintCollectionWidget = (containerEl: HTMLElement | null, categoryFilter: string) => {
      if (!containerEl) return;
      const filtered = (allCols || []).filter(c => c.category === categoryFilter).slice(0, 3);
      if (filtered.length > 0) {
        containerEl.innerHTML = filtered.map(col => {
          const imgHtml = col.imageUrl
            ? `<img src="${optimizeImageUrl(col.imageUrl, 'thumb')}" alt="${col.name || 'Collection'}" width="36" height="36" loading="lazy" decoding="async" class="w-9 h-9 rounded-lg object-cover shrink-0" onerror="this.onerror=null;this.style.display='none';" />`
            : `<div class="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0"><i data-lucide="layers" class="w-4 h-4 text-blue-400"></i></div>`;
          const count = col.promptCount ? `${col.promptCount} Prompts` : '';
          return `
            <div role="button" tabindex="0" aria-label="Search collection ${col.name}" onkeydown="if(event.key==='Enter'||event.key===' ')quickSearch('${(col.name || '').replace(/'/g, "\\'")}')" onclick="quickSearch('${(col.name || '').replace(/'/g, "\\'")}')"
                 class="flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 cursor-pointer transition border border-slate-100">
              ${imgHtml}
              <div>
                <h4 class="text-xs font-bold text-slate-900">${col.name || ''}</h4>
                ${count ? `<p class="text-[10px] text-slate-400 font-medium">${count}</p>` : ''}
              </div>
            </div>
          `;
        }).join('');
      } else {
        containerEl.innerHTML = `<div class="py-4 text-center text-slate-400"><i data-lucide="layers" class="w-6 h-6 mx-auto mb-1"></i><p class="text-xs">No collections yet</p></div>`;
      }
    };

    paintCollectionWidget(festEl, 'Festivals');
    paintCollectionWidget(bizEl, 'Business');
  }

  if (typeof lucide !== 'undefined') lucide.createIcons();
}

// =============================================================================
// WINDOW GLOBAL FUNCTIONS (for inline onclick handlers in index.html)
// =============================================================================

function attachWindowGlobalFunctions() {
  const w = window as any;
  w.quickSearch = quickSearch;
  w.executeSearch = executeSearch;
  w.triggerSearchFilter = triggerSearchFilter;
  w.selectCategoryFilter = selectCategoryFilter;
  w.selectSubcategoryFilter = selectSubcategoryFilter;
  w.filterByTool = filterByTool;
  w.filterBySort = filterBySort;
  w.copyAiAssistPrompt = copyAiAssistPrompt;
  w.openPromptDetail = openPromptDetail;
  w.openPromptModal = openPromptModal;
  w.toggleBookmarkCard = toggleBookmarkCard;
  w.toggleBookmarkCurrentDetail = toggleBookmarkCard;
  w.toggleBookmarkCurrent = toggleBookmarkCurrent;
  w.toggleLikeCard = toggleLikeCard;
  w.toggleLikeCurrent = toggleLikeCurrent;
  w.downloadPrompt = downloadPrompt;
  w.downloadCurrentPrompt = downloadCurrentPrompt;
  w.navigateTo = navigateTo;
  w.navigateToTrending = navigateToTrending;
  w.scrollToSection = scrollToSection;
  w.toggleMobileMenu = toggleMobileMenu;
  w.handleLiveSearchInput = handleLiveSearchInput;
  w.loadMorePrompts = loadMorePrompts;
  w.refreshPromptsFeed = refreshPromptsFeed;
  w.resetSearchFilters = resetSearchFilters;
  w.copyModalPrompt = copyModalPrompt;
  w.openAuthModal = openAuthModal;
  w.switchAuthTab = switchAuthTab;
  w.handleSignInSubmit = handleSignInSubmit;
  w.handleSignUpSubmit = handleSignUpSubmit;
  w.handleGoogleSignIn = handleGoogleSignIn;
  w.handleEmailAuthSubmit = handleEmailAuthSubmit;
  w.handleUserLogout = handleUserLogout;
  w.toggleUserDropdownMenu = toggleUserDropdownMenu;
  w.closeUserDropdownMenu = closeUserDropdownMenu;
  w.closeModal = closeModal;
  w.showToast = showToast;
  w.openUserSubmitModal = openUserSubmitModal;
  w.openAddPromptModal = openAddPromptModal;
  w.handleSavePromptForm = handleSavePromptForm;
  w.handleUserImageUpload = handleUserMultiImageUpload;
  w.uploadUserImageButton = uploadUserMultiImageButton;
  w.handleUserMultiImageUpload = handleUserMultiImageUpload;
  w.uploadUserMultiImageButton = uploadUserMultiImageButton;
  w.addUserImageUrl = addUserImageUrl;
  w.removeUserFormImage = removeUserFormImage;
  w.editUserPrompt = editUserPrompt;
  w.deleteUserPromptConfirm = deleteUserPromptConfirm;
  w.handleContactSubmit = handleContactSubmit;
  w.loadBlogs = loadBlogs;
  w.viewBlogPostDetail = viewBlogPostDetail;
  w.setEventTheme = setEventTheme;

  // Carousel & Image Gallery methods
  w.prevDetailImage = prevDetailImage;
  w.nextDetailImage = nextDetailImage;
  w.setDetailImageIndex = setDetailImageIndex;
  w.openCurrentFullscreenImage = openCurrentFullscreenImage;

  // Copy prompt text from any card — also increments copyCount and copiedToday
  w.copyPromptText = (id: string, e?: Event) => {
    if (e) e.stopPropagation();
    const p = findPromptById(id);
    if (p) {
      navigator.clipboard.writeText(p.prompt);
      p.copyCount = (p.copyCount || 0) + 1;
      p.rankScore = computeBaseScore(p);
      updateDoc(doc(db, 'prompts', p.id), { copyCount: increment(1), rankScore: p.rankScore }).catch(() => {});
      showToast('Prompt copied!');
    }
  };

  // Copy combined Main + Negative prompt (and identity preservation instruction for portrait tools, skipping Midjourney / Midjourney + ChatGPT)
  w.copyFullCombinedPrompt = () => {
    if (!currentSelectedPrompt) return;
    const main = (currentSelectedPrompt.prompt || '').trim();
    const rawNeg = (currentSelectedPrompt.negative || (currentSelectedPrompt as any).negativePrompt || '').trim();
    const hasNegative = rawNeg && !['none', 'none specified', 'n/a', 'no', 'null', 'undefined'].includes(rawNeg.toLowerCase());
    const includeFacialIdentity = !isMidjourneyPromptTool(currentSelectedPrompt.tool);

    let combinedText = `Prompt: ${main}`;
    if (hasNegative) {
      combinedText += `\n\nNegative Prompt: ${rawNeg}`;
    }
    if (includeFacialIdentity) {
      combinedText += `\n\nKeep the exact facial features and identity of the person from the uploaded reference image.`;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(combinedText);
    } else {
      const ta = document.createElement('textarea');
      ta.value = combinedText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    currentSelectedPrompt.copyCount = (currentSelectedPrompt.copyCount || 0) + 1;
    currentSelectedPrompt.rankScore = computeBaseScore(currentSelectedPrompt);
    updateDoc(doc(db, 'prompts', currentSelectedPrompt.id), { copyCount: increment(1), rankScore: currentSelectedPrompt.rankScore }).catch(() => {});
    showToast('Full Prompt + Negative Copied!');
  };

  // Copy full prompt from detail page — also increments copyCount and rankScore
  w.copyCurrentDetailPrompt = () => {
    if (currentSelectedPrompt) {
      navigator.clipboard.writeText(currentSelectedPrompt.prompt);
      currentSelectedPrompt.copyCount = (currentSelectedPrompt.copyCount || 0) + 1;
      currentSelectedPrompt.rankScore = computeBaseScore(currentSelectedPrompt);
      updateDoc(doc(db, 'prompts', currentSelectedPrompt.id), { copyCount: increment(1), rankScore: currentSelectedPrompt.rankScore }).catch(() => {});
      showToast('Prompt copied to clipboard!');
    }
  };

  // 1-Click Blog Prompt Copy Helper
  w.copyBlogPrompt = (btn: HTMLElement) => {
    const container = btn.closest('.prompt-copy-block') || btn.parentElement?.parentElement;
    const codeEl = container?.querySelector('code');
    const text = codeEl ? codeEl.innerText.trim() : (btn.getAttribute('data-prompt') || '');
    if (!text) return;

    const doSuccess = () => {
      const origHtml = btn.innerHTML;
      btn.innerHTML = `<i data-lucide="check" class="w-3.5 h-3.5 text-emerald-600"></i> Copied!`;
      btn.classList.add('bg-emerald-100', 'text-emerald-800');
      showToast('Prompt copied to clipboard!');
      if (typeof (window as any).lucide !== 'undefined') (window as any).lucide.createIcons();
      setTimeout(() => {
        btn.innerHTML = origHtml;
        btn.classList.remove('bg-emerald-100', 'text-emerald-800');
        if (typeof (window as any).lucide !== 'undefined') (window as any).lucide.createIcons();
      }, 2000);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(doSuccess).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      doSuccess();
    }
  };

  // Toggle 2-line prompt expansion (single prompt container)
  w.toggleHeroPromptExpand = () => {
    if (w.toggleDetailPromptExpand) w.toggleDetailPromptExpand();
  };

  // Toggle 2-line prompt expansion in Complete Prompt Container
  w.toggleDetailPromptExpand = () => {
    const el = document.getElementById('detail-full-prompt');
    const textEl = document.getElementById('detail-prompt-toggle-text');
    const iconEl = document.getElementById('detail-prompt-toggle-icon');
    if (!el || !textEl) return;
    isDetailPromptExpanded = !isDetailPromptExpanded;
    if (isDetailPromptExpanded) {
      el.classList.remove('line-clamp-2');
      textEl.textContent = 'Show less';
      if (iconEl) iconEl.setAttribute('data-lucide', 'chevron-up');
    } else {
      el.classList.add('line-clamp-2');
      textEl.textContent = 'See more';
      if (iconEl) iconEl.setAttribute('data-lucide', 'chevron-down');
    }
    if ((window as any).lucide) (window as any).lucide.createIcons();
  };

  w.shareCurrentDetailPrompt = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      showToast('Shareable link copied!');
    }
  };

  w.goBackFromPrompt = goBackFromPrompt;
  w.shareOnWhatsApp = shareOnWhatsApp;
  w.renderGalleryTagPills = renderGalleryTagPills;

  // Deep Link AI Generator with Auto Prompt Copy
  w.generateInAITool = (specificTool?: string) => {
    if (!currentSelectedPrompt) return;
    const targetTool = (specificTool || currentSelectedPrompt.tool || 'chatgpt').toLowerCase().trim();
    const mainPrompt = (currentSelectedPrompt.prompt || '').trim();

    const isChatGPT = targetTool.includes('chatgpt') || targetTool.includes('gpt');
    const isGemini = targetTool.includes('gemini');

    let textToCopy = mainPrompt;
    let url = 'https://chatgpt.com/';
    let toolDisplayName = currentSelectedPrompt.tool || 'AI Tool';

    if (isChatGPT || isGemini) {
      // Combined Main Prompt + Negative Prompt (if available) + optional Facial Identity preservation (skipped for Midjourney / Midjourney + ChatGPT)
      const rawNeg = (currentSelectedPrompt.negative || (currentSelectedPrompt as any).negativePrompt || '').trim();
      const hasNegative = rawNeg && !['none', 'none specified', 'n/a', 'no', 'null', 'undefined'].includes(rawNeg.toLowerCase());
      const includeFacialIdentity = !isMidjourneyPromptTool(currentSelectedPrompt.tool);

      let combinedText = `Prompt: ${mainPrompt}`;
      if (hasNegative) {
        combinedText += `\n\nNegative Prompt: ${rawNeg}`;
      }
      if (includeFacialIdentity) {
        combinedText += `\n\nKeep the exact facial features and identity of the person from the uploaded reference image.`;
      }

      textToCopy = combinedText;

      if (isChatGPT) {
        toolDisplayName = 'ChatGPT';
        url = `https://chatgpt.com/?q=${encodeURIComponent(textToCopy)}`;
      } else {
        toolDisplayName = 'Gemini';
        url = 'https://gemini.google.com/app';
      }
    } else if (targetTool.includes('midjourney')) {
      toolDisplayName = 'Midjourney';
      url = 'https://www.midjourney.com/explore';
    } else if (targetTool.includes('claude')) {
      toolDisplayName = 'Claude';
      url = 'https://claude.ai/new';
    } else if (targetTool.includes('flux')) {
      toolDisplayName = 'Flux';
      url = 'https://flux.ai/generate';
    } else if (targetTool.includes('ideogram')) {
      toolDisplayName = 'Ideogram';
      url = 'https://ideogram.ai/create';
    } else if (targetTool.includes('leonardo')) {
      toolDisplayName = 'Leonardo AI';
      url = 'https://leonardo.ai';
    }

    // Copy formatted prompt to clipboard
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(textToCopy);
    } else {
      const ta = document.createElement('textarea');
      ta.value = textToCopy;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }

    const metricUpdates: Record<string, any> = { copyCount: increment(1) };
    if (isChatGPT) {
      metricUpdates.chatgptClicks = increment(1);
      currentSelectedPrompt.chatgptClicks = (currentSelectedPrompt.chatgptClicks || 0) + 1;
    } else if (isGemini) {
      metricUpdates.geminiClicks = increment(1);
      currentSelectedPrompt.geminiClicks = (currentSelectedPrompt.geminiClicks || 0) + 1;
    }
    currentSelectedPrompt.copyCount = (currentSelectedPrompt.copyCount || 0) + 1;
    currentSelectedPrompt.rankScore = computeBaseScore(currentSelectedPrompt);
    metricUpdates.rankScore = currentSelectedPrompt.rankScore;
    updateDoc(doc(db, 'prompts', currentSelectedPrompt.id), metricUpdates).catch(() => {});

    showToast(`Prompt copied! Opening ${toolDisplayName}...`, 'success');
    window.open(url, '_blank');
  };

  w.tryChatGPT = () => w.generateInAITool('chatgpt');
  w.tryGemini = () => w.generateInAITool('gemini');
  w.navigateToCategories = navigateToCategories;
}

// Attach immediately on module load so inline onclick handlers work before DOMContentLoaded
attachWindowGlobalFunctions();
