import { buildCloudinaryUrl } from '../shared/cloudinaryUrl.mjs';

export interface CFContext {
  request: Request;
  params: Record<string, string>;
  env: {
    ASSETS: {
      fetch: (input: RequestInfo | URL) => Promise<Response>;
    };
  };
  next: () => Promise<Response>;
  waitUntil?: (promise: Promise<unknown>) => void;
}

const PROJECT_ID = 'promptsverse-ai';
const FIRESTORE_BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents`;
export const SITE_ORIGIN = 'https://promptsone.com';
export const FALLBACK_OG_IMAGE = 'https://promptsone.com/logo.png';

export function escapeHtml(str: string): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Format prompt/blog image as JPEG for maximum compatibility with Instagram DM,
 * WhatsApp, Facebook, and X link preview scrapers (many reject WebP og:image).
 */
export function optimizeOgImageUrl(url?: string): string {
  if (!url || typeof url !== 'string') return FALLBACK_OG_IMAGE;
  let clean = url.trim();
  if (
    !clean ||
    clean === '/' ||
    clean === SITE_ORIGIN ||
    clean === `${SITE_ORIGIN}/` ||
    clean === 'http://promptsone.com' ||
    clean === 'http://promptsone.com/'
  ) {
    return FALLBACK_OG_IMAGE;
  }
  if (clean.startsWith('http://')) {
    clean = clean.replace('http://', 'https://');
  }
  if (clean.startsWith('/')) {
    clean = `${SITE_ORIGIN}${clean}`;
  }
  return buildCloudinaryUrl(clean, 'hero');
}

function decodeValue(val: any): any {
  if (!val || typeof val !== 'object') return undefined;
  if ('stringValue' in val) return val.stringValue;
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('nullValue' in val) return null;
  if ('timestampValue' in val) {
    const ms = Date.parse(val.timestampValue);
    return Number.isNaN(ms) ? null : { seconds: Math.floor(ms / 1000) };
  }
  if ('arrayValue' in val) {
    const arr = val.arrayValue?.values || [];
    return arr.map(decodeValue);
  }
  if ('mapValue' in val) {
    const out: Record<string, any> = {};
    const fields = val.mapValue?.fields || {};
    for (const k of Object.keys(fields)) {
      out[k] = decodeValue(fields[k]);
    }
    return out;
  }
  return undefined;
}

export function decodeDocument(doc: any): Record<string, any> | null {
  if (!doc || !doc.name) return null;
  const id = String(doc.name).split('/').pop() || '';
  const out: Record<string, any> = { id };
  const fields = doc.fields || {};
  for (const k of Object.keys(fields)) {
    out[k] = decodeValue(fields[k]);
  }
  return out;
}

async function runSingleFieldQuery(
  collectionId: string,
  fieldPath: string,
  value: string
): Promise<Record<string, any> | null> {
  try {
    const resp = await fetch(`${FIRESTORE_BASE}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId }],
          where: {
            fieldFilter: {
              field: { fieldPath },
              op: 'EQUAL',
              value: { stringValue: value }
            }
          },
          limit: 1
        }
      })
    });
    if (!resp.ok) return null;
    const rows = (await resp.json()) as any[];
    if (!Array.isArray(rows)) return null;
    for (const row of rows) {
      if (row.document) {
        return decodeDocument(row.document);
      }
    }
  } catch {
    return null;
  }
  return null;
}

async function getDocumentById(collectionId: string, docId: string): Promise<Record<string, any> | null> {
  try {
    const resp = await fetch(`${FIRESTORE_BASE}/${collectionId}/${encodeURIComponent(docId)}`);
    if (!resp.ok) return null;
    const doc = await resp.json();
    return decodeDocument(doc);
  } catch {
    return null;
  }
}

export async function fetchPromptBySlugOrId(rawLookup: string): Promise<Record<string, any> | null> {
  const clean = decodeURIComponent(rawLookup || '').replace(/\/+$/, '').trim();
  if (!clean) return null;

  // 1. Try direct document ID
  let prompt = await getDocumentById('prompts', clean);
  if (!prompt) {
    // 2. Try slug query (lowercase normalized)
    prompt = await runSingleFieldQuery('prompts', 'slug', clean.toLowerCase());
  }
  if (!prompt && clean !== clean.toLowerCase()) {
    prompt = await runSingleFieldQuery('prompts', 'slug', clean);
  }
  if (!prompt) return null;
  // Never expose unapproved/draft prompts on public routes
  if (prompt.status && prompt.status !== 'approved') return null;
  return prompt;
}

export async function fetchBlogBySlugOrId(rawLookup: string): Promise<Record<string, any> | null> {
  const clean = decodeURIComponent(rawLookup || '').replace(/\/+$/, '').trim();
  if (!clean) return null;

  let blog = await getDocumentById('blogs', clean);
  if (!blog) {
    blog = await runSingleFieldQuery('blogs', 'slug', clean.toLowerCase());
  }
  if (!blog && clean !== clean.toLowerCase()) {
    blog = await runSingleFieldQuery('blogs', 'slug', clean);
  }
  if (!blog) return null;
  if (blog.status !== 'published') return null;
  return blog;
}

export async function runCollectionListQuery(
  collectionId: string,
  limitCount = 1000,
  equalFilter?: { field: string; value: string }
): Promise<Record<string, any>[]> {
  try {
    const structuredQuery: any = {
      from: [{ collectionId }],
      limit: limitCount
    };
    if (equalFilter) {
      structuredQuery.where = {
        fieldFilter: {
          field: { fieldPath: equalFilter.field },
          op: 'EQUAL',
          value: { stringValue: equalFilter.value }
        }
      };
    }
    const resp = await fetch(`${FIRESTORE_BASE}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ structuredQuery })
    });
    if (!resp.ok) return [];
    const rows = (await resp.json()) as any[];
    if (!Array.isArray(rows)) return [];
    const results: Record<string, any>[] = [];
    for (const row of rows) {
      if (row.document) {
        const decoded = decodeDocument(row.document);
        if (decoded) results.push(decoded);
      }
    }
    return results;
  } catch {
    return [];
  }
}

export function injectPromptMetadataIntoHtml(baseHtml: string, p: Record<string, any>, requestSlug: string): string {
  const slug = (p.slug || p.id || requestSlug).trim();
  const promptUrl = `${SITE_ORIGIN}/prompt/${encodeURIComponent(slug)}`;
  const toolName = p.tool || 'AI';
  const variantMatch = String(slug).match(/-(\d+)$/);
  const title = variantMatch
    ? `${p.title} (${toolName} Edition #${variantMatch[1]}) – Free AI Prompt | PromptsOne`
    : `${p.title} – Free AI Prompt | PromptsOne`;

  const cleanSnippet = String(p.prompt || '').replace(/\s+/g, ' ').replace(/"/g, "'").trim();
  let description = `Free ${toolName} prompt for ${p.title}. ${cleanSnippet}`;
  if (description.length > 155) {
    description = description.slice(0, 152) + '...';
  }

  const ogImage = p.image
    ? `${SITE_ORIGIN}/images/${encodeURIComponent(slug)}.jpg`
    : FALLBACK_OG_IMAGE;
  const ogImageType = ogImage.endsWith('.png') ? 'image/png' : 'image/jpeg';

  let html = baseHtml;
  html = html.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(/<meta name="description" content=".*?" \/>/i, `<meta name="description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta name="robots" content=".*?" \/>/i, '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />');
  html = html.replace(/<link id="canonical-url" rel="canonical" href=".*?" \/>/i, `<link id="canonical-url" rel="canonical" href="${promptUrl}" />`);

  html = html.replace(/<meta property="og:type" content=".*?" \/>/i, '<meta property="og:type" content="article" />');
  html = html.replace(/<meta property="og:title" content=".*?" \/>/i, `<meta property="og:title" content="${escapeHtml(title)}" />`);
  html = html.replace(/<meta property="og:description" content=".*?" \/>/i, `<meta property="og:description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta property="og:url" content=".*?" \/>/i, `<meta property="og:url" content="${promptUrl}" />`);
  html = html.replace(/<meta property="og:image" content=".*?" \/>/i, `<meta property="og:image" content="${escapeHtml(ogImage)}" />`);
  html = html.replace(/<meta property="og:image:secure_url" content=".*?" \/>/i, `<meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" />`);
  html = html.replace(/<meta property="og:image:type" content=".*?" \/>/i, `<meta property="og:image:type" content="${ogImageType}" />`);
  html = html.replace(/<meta property="og:image:alt" content=".*?" \/>/i, `<meta property="og:image:alt" content="${escapeHtml(p.title)} – ${escapeHtml(toolName)} AI Prompt" />`);

  html = html.replace(/<meta name="twitter:card" content=".*?" \/>/i, '<meta name="twitter:card" content="summary_large_image" />');
  html = html.replace(/<meta name="twitter:url" content=".*?" \/>/i, `<meta name="twitter:url" content="${promptUrl}" />`);
  html = html.replace(/<meta name="twitter:title" content=".*?" \/>/i, `<meta name="twitter:title" content="${escapeHtml(title)}" />`);
  html = html.replace(/<meta name="twitter:description" content=".*?" \/>/i, `<meta name="twitter:description" content="${escapeHtml(description)}" />`);
  html = html.replace(/<meta name="twitter:image" content=".*?" \/>/i, `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`);

  // Activate #view-details and populate initial SSR prompt content for crawlers & zero-FOUC hydration
  html = html.replace('id="view-home" class="view-panel"', 'id="view-home" class="view-panel hidden" hidden aria-hidden="true"');
  html = html.replace(/id="view-details"\s+class="view-panel\s+hidden([^"]*)"(?:\s+hidden)?(?:\s+aria-hidden="true")?/i, 'id="view-details" class="view-panel$1"');
  html = html.replace(/<h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">.*?<\/h1>/i, '<div class="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Free AI Prompts &amp; Image Inspiration Gallery</div>');
  html = html.replace(/<h2 id="detail-title"[^>]*>.*?<\/h2>/i, `<h1 id="detail-title" class="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">${escapeHtml(p.title || 'AI Prompt')}</h1>`);

  const fullPrompt = String(p.prompt || '');
  html = html.replace(/<div id="detail-full-prompt"[^>]*>.*?<\/div>/is, `<div id="detail-full-prompt" class="p-4 sm:p-5 rounded-2xl bg-slate-950 text-slate-100 font-mono text-xs sm:text-sm leading-relaxed border border-slate-800 shadow-inner select-all relative overflow-x-auto whitespace-pre-wrap break-words line-clamp-2 transition-all duration-300">${escapeHtml(fullPrompt)}</div>`);
  html = html.replace(/<span id="detail-char-count"[^>]*>.*?<\/span>/i, `<span id="detail-char-count" class="text-xs font-mono text-slate-400">${fullPrompt.length} chars</span>`);
  const pKey = `${p.id || slug || requestSlug}_var_0`;
  html = html.replace(/<div id="detail-image-skeleton"[^>]*>.*?<\/div>/is, `<div id="detail-image-skeleton" aria-hidden="true" class="hidden img-skeleton absolute inset-0 flex items-center justify-center z-10 pointer-events-none"></div>`);
  html = html.replace(/<img id="detail-image" src="[^"]*" alt="[^"]*"/i, `<img id="detail-image" data-prompt-key="${escapeHtml(pKey)}" src="${escapeHtml(ogImage)}" alt="${escapeHtml(p.title)} – Free AI Prompt Reference Image"`);
  html = html.replace(/(id="detail-image"[^>]*class="[^"]*)\bopacity-0\b/i, '$1opacity-100');
  html = html.replace(/<span id="detail-tool-text">.*?<\/span>/i, `<span id="detail-tool-text">${escapeHtml(toolName)}</span>`);
  html = html.replace(/<span id="detail-category-badge"[^>]*>.*?<\/span>/i, `<span id="detail-category-badge" class="px-3 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700">${escapeHtml(p.category || 'Prompts')}</span>`);

  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        '@id': `${promptUrl}#creativework`,
        name: p.title,
        headline: `${p.title} – Free AI Prompt`,
        description,
        image: ogImage,
        url: promptUrl,
        author: { '@type': 'Person', name: p.creator || 'PromptsOne Creator' },
        publisher: {
          '@type': 'Organization',
          name: 'PromptsOne',
          url: `${SITE_ORIGIN}/`,
          logo: { '@type': 'ImageObject', url: FALLBACK_OG_IMAGE }
        },
        keywords: [toolName, p.category, ...(Array.isArray(p.tags) ? p.tags : [])].filter(Boolean).join(', ')
      }
    ]
  };
  html = html.replace('</head>', `<script type="application/ld+json">\n${JSON.stringify(structuredData)}\n</script>\n</head>`);
  return html;
}
