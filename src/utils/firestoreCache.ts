// =============================================================================
// FIRESTORE CLIENT CACHE UTILITY
// Reduces Spark-plan Firestore reads by caching static configs, taxonomies,
// lists, and detail lookups in localStorage / sessionStorage with a strict TTL.
// Safe in private browsing & restricted In-App WebViews (no uncaught throws).
// =============================================================================

export const CONFIG_CACHE_TTL_MS = 30 * 60 * 1000;   // 30 minutes
export const PROMPTS_CACHE_TTL_MS = 20 * 60 * 1000;  // 20 minutes
export const USER_CACHE_TTL_MS = 15 * 60 * 1000;     // 15 minutes

interface CacheEnvelope<T> {
  ts: number;
  data: T;
}

const memoryCache = new Map<string, CacheEnvelope<unknown>>();

function getStorage(useSession: boolean): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return useSession ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

export function getCachedData<T>(
  key: string,
  ttlMs: number = PROMPTS_CACHE_TTL_MS,
  useSession = false
): T | null {
  const now = Date.now();

  const memHit = memoryCache.get(key);
  if (memHit && now - memHit.ts < ttlMs) {
    return memHit.data as T;
  }

  const storage = getStorage(useSession);
  if (!storage) return null;

  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEnvelope<T>;
    if (!parsed || typeof parsed.ts !== 'number' || !('data' in parsed)) {
      storage.removeItem(key);
      return null;
    }
    if (now - parsed.ts >= ttlMs) {
      return null;
    }
    memoryCache.set(key, parsed);
    return parsed.data;
  } catch {
    return null;
  }
}

export function setCachedData<T>(key: string, data: T, useSession = false): void {
  const envelope: CacheEnvelope<T> = { ts: Date.now(), data };
  memoryCache.set(key, envelope);

  const storage = getStorage(useSession);
  if (!storage) return;

  try {
    storage.setItem(key, JSON.stringify(envelope));
  } catch {
    // Ignore QuotaExceededError or restricted WebView storage errors
  }
}

export function removeCachedData(key: string, useSession = false): void {
  memoryCache.delete(key);
  const storage = getStorage(useSession);
  if (!storage) return;
  try {
    storage.removeItem(key);
  } catch {
    // ignore
  }
}

export function clearCacheByPrefix(prefix: string, useSession = false): void {
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) memoryCache.delete(key);
  }
  const storage = getStorage(useSession);
  if (!storage) return;
  try {
    const keysToDelete: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && k.startsWith(prefix)) keysToDelete.push(k);
    }
    keysToDelete.forEach((k) => storage.removeItem(k));
  } catch {
    // ignore
  }
}

export function invalidateAllFeedCaches(): void {
  clearCacheByPrefix('promptsone_feed_v2_', false);
  clearCacheByPrefix('promptsone_rel_v1_', false);
  clearCacheByPrefix('promptsone_prompt_v1_', false);
  removeCachedData('promptsone_cached_prompts', false);
  removeCachedData('promptsone_cache_v1_trending', false);
  removeCachedData('promptsone_cache_v1_search_pool', false);
}
