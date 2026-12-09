/** Caché en memoria con vencimiento y deduplicación de cargas simultáneas. */
interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export interface TtlCache<T> {
  get: (key: string) => T | undefined;
  has: (key: string) => boolean;
  set: (key: string, value: T) => void;
  clear: () => void;
  readonly id: number;
}

export function createTtlCache<T>(ttlMs: number, now: () => number = Date.now): TtlCache<T> {
  const entries = new Map<string, CacheEntry<T>>();
  return {
    id: nextCacheId++,
    has(key) {
      const entry = entries.get(key);
      if (entry === undefined) return false;
      if (entry.expiresAt <= now()) {
        entries.delete(key);
        return false;
      }
      return true;
    },
    get(key) {
      const entry = entries.get(key);
      if (entry === undefined) return undefined;
      if (entry.expiresAt <= now()) {
        entries.delete(key);
        return undefined;
      }
      return entry.value;
    },
    set(key, value) {
      if (entries.size >= 500 && !entries.has(key)) {
        const oldest = entries.keys().next().value;
        if (oldest !== undefined) entries.delete(oldest);
      }
      entries.delete(key);
      entries.set(key, { value, expiresAt: now() + ttlMs });
    },
    clear() {
      entries.clear();
    },
  };
}

/** Reutiliza el valor o la carga en curso; las fallas se pueden volver a intentar. */
export async function cached<T>(cache: TtlCache<T>, key: string, loader: () => Promise<T>): Promise<T> {
  if (cache.has(key)) return cache.get(key) as T;
  const flightKey = `${cache.id}:${key}`;
  const pending = inFlight.get(flightKey) as Promise<T> | undefined;
  if (pending !== undefined) return pending;
  const promise = loader().then((loaded) => {
    cache.set(key, loaded);
    return loaded;
  }).finally(() => {
    inFlight.delete(flightKey);
  });
  inFlight.set(flightKey, promise);
  return promise;
}

const inFlight = new Map<string, Promise<unknown>>();
let nextCacheId = 0;
