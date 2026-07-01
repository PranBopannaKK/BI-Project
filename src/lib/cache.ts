// File: src/lib/cache.ts
// 🚀 ENTERPRISE MEMORY CACHING ENGINE

type CacheEntry<T> = {
  data: T;
  timestamp: number;
};

const cache = new Map<string, CacheEntry<any>>();
const TTL = 1000 * 60 * 5; // 5 minute default TTL

/**
 * 💡 STRATEGY: Reduce API Latency by caching heavy aggregations.
 */
export async function getCachedData<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const cached = cache.get(key);
  const now = Date.now();

  if (cached && (now - cached.timestamp < TTL)) {
    console.log(`[CACHE HIT] Key: ${key}`);
    return cached.data;
  }

  console.log(`[CACHE MISS] Key: ${key}. Hydrating...`);
  const data = await fetcher();
  cache.set(key, { data, timestamp: now });
  return data;
}

export function clearCache(key?: string) {
  if (key) cache.delete(key);
  else cache.clear();
}
