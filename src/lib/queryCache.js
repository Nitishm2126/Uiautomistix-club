/**
 * Lightweight in-memory request deduplication + short-TTL cache for
 * public read-only Supabase queries. Never caches error responses.
 */
const cacheStore = new Map()
const inFlightStore = new Map()

const DEFAULT_TTL_MS = 30_000

export async function cachedPublicQuery(key, fetcher, ttlMs = DEFAULT_TTL_MS) {
  const now = Date.now()
  const cached = cacheStore.get(key)
  if (cached && cached.expiresAt > now) {
    return cached.value
  }

  const pending = inFlightStore.get(key)
  if (pending) {
    return pending
  }

  const promise = (async () => {
    try {
      const result = await fetcher()
      if (result && !result.error) {
        cacheStore.set(key, {
          value: result,
          expiresAt: Date.now() + ttlMs,
        })
      }
      return result
    } finally {
      inFlightStore.delete(key)
    }
  })()

  inFlightStore.set(key, promise)
  return promise
}

export function invalidatePublicCache(prefix = '') {
  if (!prefix) {
    cacheStore.clear()
    return
  }
  for (const key of cacheStore.keys()) {
    if (key.startsWith(prefix)) {
      cacheStore.delete(key)
    }
  }
}
