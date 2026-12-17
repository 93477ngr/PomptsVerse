export type InAppBrowserType = 'instagram' | 'facebook' | 'messenger' | null;
export type MobileOsType = 'android' | 'ios' | 'other';

export interface InAppDetectionResult {
  isBot: boolean;
  isInApp: boolean;
  app: InAppBrowserType;
  os: MobileOsType;
}

const BOT_UA_PATTERN =
  /Googlebot|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|Sogou|Exabot|ia_archiver|Applebot|AdsBot-Google|Mediapartners-Google|Google-InspectionTool|Lighthouse|HeadlessChrome|facebookexternalhit|Facebot|Twitterbot|LinkedInBot|Pinterestbot/i;

const INSTAGRAM_UA_PATTERN = /\bInstagram\b|InstagramWebView/i;
const MESSENGER_UA_PATTERN = /FB_IAB\/MESSENGER|FBAN\/Messenger|\bMessengerForiOS\b|\bMessenger\b/i;
const FACEBOOK_UA_PATTERN = /\bFBAN\b|\bFBAV\b|\bFB_IAB\b|\bFBIOS\b|\bFB4A\b/i;

const ATTEMPT_STORAGE_KEY = 'promptsone_iab_attempted_v1';
const DISMISS_STORAGE_KEY = 'promptsone_iab_dismissed_v1';
const BANNER_ID = 'promptsone-iab-banner';

let initialized = false;

/**
 * Pure UA detector for Instagram, Facebook, and Messenger in-app browsers.
 * Never classifies crawlers/bots or standard browsers as in-app browsers.
 */
export function detectInAppBrowser(
  userAgent?: string,
  maxTouchPoints?: number,
  platform?: string
): InAppDetectionResult {
  const ua = userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const touchPoints = maxTouchPoints ?? (typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0);
  const plat = platform ?? (typeof navigator !== 'undefined' ? navigator.platform : '');

  if (!ua || BOT_UA_PATTERN.test(ua)) {
    return { isBot: true, isInApp: false, app: null, os: 'other' };
  }

  let app: InAppBrowserType = null;
  if (INSTAGRAM_UA_PATTERN.test(ua)) {
    app = 'instagram';
  } else if (MESSENGER_UA_PATTERN.test(ua)) {
    app = 'messenger';
  } else if (FACEBOOK_UA_PATTERN.test(ua)) {
    app = 'facebook';
  }

  let os: MobileOsType = 'other';
  if (/Android/i.test(ua)) {
    os = 'android';
  } else if (/iPhone|iPad|iPod/i.test(ua) || (plat === 'MacIntel' && touchPoints > 1)) {
    os = 'ios';
  }

  return {
    isBot: false,
    isInApp: app !== null,
    app,
    os
  };
}

/**
 * Builds an Android Chrome Intent URL preserving full path, query params, and hash fragment,
 * with a properly URI-encoded HTTPS fallback URL.
 */
export function buildAndroidChromeIntentUrl(fullUrl: string): string | null {
  try {
    const parsed = new URL(fullUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const scheme = parsed.protocol.replace(':', '');
    const hostAndPath = `${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
    const fallbackUrl = encodeURIComponent(parsed.href);
    return `intent://${hostAndPath}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${fallbackUrl};end;`;
  } catch {
    return null;
  }
}

/**
 * Builds an iOS Chrome scheme URL when requested explicitly by an iOS user.
 */
export function buildIosChromeSchemeUrl(fullUrl: string): string | null {
  try {
    const parsed = new URL(fullUrl);
    if (parsed.protocol === 'https:') {
      return `googlechromes://${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    if (parsed.protocol === 'http:') {
      return `googlechrome://${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
    return null;
  } catch {
    return null;
  }
}

function getSafeStorage(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function setSafeStorage(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in restricted webviews
  }
}

function normalizeUrlForAttemptKey(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const cleanPath = parsed.pathname.replace(/\/+$/, '') || '/';
    return `${parsed.origin}${cleanPath}${parsed.search}`;
  } catch {
    return rawUrl;
  }
}

function hasAlreadyAttemptedUrl(currentUrl: string): boolean {
  const raw = getSafeStorage(ATTEMPT_STORAGE_KEY);
  if (!raw) return false;
  const normalizedCurrent = normalizeUrlForAttemptKey(currentUrl);
  try {
    const parsed = JSON.parse(raw);
    return parsed?.url === currentUrl || parsed?.normalized === normalizedCurrent;
  } catch {
    return raw === currentUrl || normalizeUrlForAttemptKey(raw) === normalizedCurrent;
  }
}

function markAttemptedUrl(currentUrl: string): void {
  setSafeStorage(
    ATTEMPT_STORAGE_KEY,
    JSON.stringify({
      url: currentUrl,
      normalized: normalizeUrlForAttemptKey(currentUrl),
      ts: Date.now()
    })
  );
}

function isBannerDismissed(): boolean {
  return getSafeStorage(DISMISS_STORAGE_KEY) === '1';
}

function renderBanner(detection: InAppDetectionResult): void {
  if (typeof document === 'undefined' || !document.body) return;
  if (isBannerDismissed() || document.getElementById(BANNER_ID)) return;

  const currentUrl = window.location.href;
  const isAndroid = detection.os === 'android';
  const isIos = detection.os === 'ios';

  const instructionText = isIos
    ? 'iPhone: Tap the menu/share option and select "Open in Safari".'
    : isAndroid
      ? 'Android: Tap the three-dot menu (⋮) and select "Open in Chrome" or "Open in Browser".'
      : 'Open this page in your device browser (Chrome or Safari) for full features.';

  const banner = document.createElement('div');
  banner.id = BANNER_ID;
  banner.setAttribute('role', 'region');
  banner.setAttribute('aria-label', 'Open PromptsOne in external browser');
  banner.className =
    'fixed bottom-20 sm:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-md z-[60] rounded-2xl bg-white border border-[#16A34A]/30 shadow-2xl p-3.5 sm:p-4 text-slate-800';

  const wrapper = document.createElement('div');
  wrapper.className = 'flex items-start gap-3';

  const badge = document.createElement('div');
  badge.className = 'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 text-white shadow-sm';
  badge.style.backgroundColor = '#16A34A';
  badge.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" x2="21" y1="14" y2="3"/></svg>';

  const content = document.createElement('div');
  content.className = 'flex-1 min-w-0 space-y-1.5';

  const titleRow = document.createElement('div');
  titleRow.className = 'flex items-start justify-between gap-2';

  const titleEl = document.createElement('p');
  titleEl.className = 'text-xs sm:text-sm font-extrabold text-slate-900 leading-snug';
  titleEl.textContent = 'Best experience: Open PromptsOne in your browser.';

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Close browser banner');
  closeBtn.className =
    'p-1 -mt-1 -mr-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition shrink-0';
  closeBtn.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  closeBtn.addEventListener('click', () => {
    setSafeStorage(DISMISS_STORAGE_KEY, '1');
    banner.remove();
  });

  titleRow.appendChild(titleEl);
  titleRow.appendChild(closeBtn);

  const descEl = document.createElement('p');
  descEl.className = 'text-[11px] sm:text-xs text-slate-600 leading-relaxed';
  descEl.textContent = instructionText;

  const actions = document.createElement('div');
  actions.className = 'flex flex-wrap items-center gap-2 pt-1';

  const externalTarget = isAndroid
    ? buildAndroidChromeIntentUrl(currentUrl)
    : isIos
      ? buildIosChromeSchemeUrl(currentUrl)
      : null;

  if (externalTarget) {
    const openBtn = document.createElement('a');
    openBtn.href = externalTarget;
    openBtn.className =
      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold text-white shadow-xs transition hover:opacity-95';
    openBtn.style.backgroundColor = '#16A34A';
    openBtn.textContent = isAndroid ? 'Open in Chrome' : 'Open in Chrome App';
    openBtn.addEventListener('click', () => {
      markAttemptedUrl(currentUrl);
    });
    actions.appendChild(openBtn);
  }

  const copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className =
    'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition';
  copyBtn.textContent = 'Copy Link';
  copyBtn.addEventListener('click', async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(window.location.href);
        copyBtn.textContent = 'Copied!';
        setTimeout(() => {
          copyBtn.textContent = 'Copy Link';
        }, 2000);
      }
    } catch {
      // Ignore clipboard failure in restricted webviews
    }
  });
  actions.appendChild(copyBtn);

  content.appendChild(titleRow);
  content.appendChild(descEl);
  content.appendChild(actions);

  wrapper.appendChild(badge);
  wrapper.appendChild(content);
  banner.appendChild(wrapper);

  document.body.appendChild(banner);
}

function scheduleBannerRender(detection: InAppDetectionResult): void {
  if (typeof document === 'undefined') return;
  if (document.body) {
    renderBanner(detection);
  } else {
    document.addEventListener('DOMContentLoaded', () => renderBanner(detection), { once: true });
  }
}

/**
 * Safely detects Instagram/Facebook/Messenger in-app browsers on client load.
 * Attempts an external Chrome Intent launch once per URL on Android while avoiding redirect loops,
 * and shows a responsive PromptsOne fallback instruction banner on Android failures & iOS.
 */
export function initInAppBrowserHandler(): void {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return;
  if (initialized) return;
  initialized = true;

  const detection = detectInAppBrowser();
  if (detection.isBot || !detection.isInApp) return;

  const currentUrl = window.location.href;

  if (detection.os === 'android') {
    const intentUrl = buildAndroidChromeIntentUrl(currentUrl);

    // Prevent redirect loops across refreshes, history back, or failed fallback returns
    if (!intentUrl || hasAlreadyAttemptedUrl(currentUrl)) {
      scheduleBannerRender(detection);
      return;
    }

    let leftToExternalBrowser = false;
    let fallbackTimer: number | null = null;

    const cleanup = () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', onPageHide);
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
    };

    const onPageHide = () => {
      leftToExternalBrowser = true;
      cleanup();
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        leftToExternalBrowser = true;
        cleanup();
      } else if (document.visibilityState === 'visible' && hasAlreadyAttemptedUrl(currentUrl)) {
        // User came back to the in-app WebView; keep the instruction banner handy without re-redirecting
        scheduleBannerRender(detection);
      }
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', onPageHide);

    markAttemptedUrl(currentUrl);

    try {
      window.location.href = intentUrl;
    } catch {
      scheduleBannerRender(detection);
      return;
    }

    // Never assume Chrome or system default browser opened automatically; show banner if still visible
    fallbackTimer = window.setTimeout(() => {
      if (!leftToExternalBrowser && document.visibilityState !== 'hidden') {
        scheduleBannerRender(detection);
      }
    }, 1200);
    return;
  }

  // On iOS (and other in-app webviews): do not force broken Safari URL schemes or reload loops.
  // Show clear non-blocking instruction banner immediately.
  scheduleBannerRender(detection);
}
