/**
 * Optimized in-memory cache with LRU eviction and request deduplication
 * Provides fast access to frequently requested data with pending request coalescing
 */

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  lastAccessed: number;
}

/** Maximum number of entries before LRU eviction */
const MAX_CACHE_SIZE = 1000; // Increased from 500

/** Default TTL: 2 minutes (increased from 60 seconds) */
const DEFAULT_TTL = 120000;

/** Short TTL for frequently changing data */
export const SHORT_TTL = 30000;

/** Long TTL for rarely changing data (categories, etc.) */
export const LONG_TTL = 300000; // 5 minutes

class OptimizedCache {
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private pendingRequests: Map<string, Promise<unknown>> = new Map();
  private hits = 0;
  private misses = 0;

  set<T>(key: string, data: T, ttl: number = DEFAULT_TTL): void {
    // LRU eviction if cache is full
    if (this.cache.size >= MAX_CACHE_SIZE) {
      this.evictLRU();
    }

    const now = Date.now();
    this.cache.set(key, {
      data,
      expiresAt: now + ttl,
      lastAccessed: now,
    });
  }

  get<T>(key: string): T | null {
    const entry = this.cache.get(key);

    if (!entry) {
      this.misses++;
      return null;
    }

    const now = Date.now();

    // Check if expired
    if (now > entry.expiresAt) {
      this.cache.delete(key);
      this.misses++;
      return null;
    }

    // Update last accessed time for LRU
    entry.lastAccessed = now;
    this.hits++;
    return entry.data as T;
  }

  /** Evict least recently used entries - more aggressive eviction */
  private evictLRU(): void {
    const entriesToEvict = Math.ceil(MAX_CACHE_SIZE * 0.3); // Evict 30% (was 20%)
    const sortedEntries = [...this.cache.entries()].sort(
      (a, b) => a[1].lastAccessed - b[1].lastAccessed
    );

    for (let i = 0; i < entriesToEvict && i < sortedEntries.length; i++) {
      this.cache.delete(sortedEntries[i][0]);
    }
  }

  invalidate(pattern?: string): void {
    if (!pattern) {
      this.cache.clear();
      this.pendingRequests.clear();
      return;
    }

    // Clear keys matching pattern (optimized with startsWith for common case)
    if (!pattern.includes("*") && !pattern.includes("[")) {
      // Simple prefix match - much faster
      for (const key of this.cache.keys()) {
        if (key.startsWith(pattern)) {
          this.cache.delete(key);
        }
      }
      for (const key of this.pendingRequests.keys()) {
        if (key.startsWith(pattern)) {
          this.pendingRequests.delete(key);
        }
      }
    } else {
      // Regex match for complex patterns
      const regex = new RegExp(pattern);
      for (const key of this.cache.keys()) {
        if (regex.test(key)) {
          this.cache.delete(key);
        }
      }
    }
  }

  /** Invalidate a single key */
  delete(key: string): void {
    this.cache.delete(key);
    this.pendingRequests.delete(key);
  }

  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) return false;

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }

    return true;
  }

  /** Check if a request is already pending for this key */
  hasPending(key: string): boolean {
    return this.pendingRequests.has(key);
  }

  /** Get pending request promise */
  getPending<T>(key: string): Promise<T> | null {
    return this.pendingRequests.get(key) as Promise<T> | null;
  }

  /** Set a pending request (for request deduplication) */
  setPending<T>(key: string, promise: Promise<T>): void {
    this.pendingRequests.set(key, promise);
    // Auto-cleanup after promise resolves or rejects
    promise.finally(() => {
      this.pendingRequests.delete(key);
    });
  }

  /** Get cache statistics for monitoring */
  getStats(): {
    size: number;
    hits: number;
    misses: number;
    hitRate: string;
    pendingRequests: number;
  } {
    const total = this.hits + this.misses;
    return {
      size: this.cache.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: total > 0 ? `${((this.hits / total) * 100).toFixed(1)}%` : "0%",
      pendingRequests: this.pendingRequests.size,
    };
  }

  /** Cleanup expired entries (call periodically) */
  cleanup(): number {
    const now = Date.now();
    let removed = 0;
    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt) {
        this.cache.delete(key);
        removed++;
      }
    }
    return removed;
  }
}

// Global cache instance
export const cache = new OptimizedCache();

// Auto-cleanup every 2 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => cache.cleanup(), 120000);
}

/**
 * Helper function to wrap database queries with caching and request deduplication
 * Prevents duplicate concurrent requests for the same data
 */
export async function withCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttl: number = DEFAULT_TTL
): Promise<T> {
  // Check cache first (fastest path)
  const cached = cache.get<T>(key);
  if (cached !== null) {
    return cached;
  }

  // Check if there's already a pending request for this key (request deduplication)
  const pending = cache.getPending<T>(key);
  if (pending) {
    return pending;
  }

  // Create new request and track it
  const fetchPromise = fetcher().then((data) => {
    cache.set(key, data, ttl);
    return data;
  });

  cache.setPending(key, fetchPromise);

  return fetchPromise;
}

/**
 * Batch cache get - retrieve multiple keys at once
 */
export function batchGet<T>(keys: string[]): Map<string, T> {
  const results = new Map<string, T>();
  for (const key of keys) {
    const value = cache.get<T>(key);
    if (value !== null) {
      results.set(key, value);
    }
  }
  return results;
}

/**
 * Batch cache set - store multiple values at once
 */
export function batchSet<T>(
  entries: Array<{ key: string; value: T; ttl?: number }>
): void {
  for (const { key, value, ttl } of entries) {
    cache.set(key, value, ttl);
  }
}
