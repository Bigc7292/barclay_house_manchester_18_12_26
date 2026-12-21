// Keep successful finishes shared; cool down after a failed transport/decode so
// a single outage doesn't permanently disable it or cause a retry storm.
export function makeFinishCache<K, V>(
  load: (key: K) => Promise<V | null>,
  retryMs = 15_000,
  now = Date.now,
) {
  const entries = new Map<K, { promise: Promise<V | null>; retryAt: number }>();
  return (key: K): Promise<V | null> => {
    const old = entries.get(key);
    if (old && now() < old.retryAt) return old.promise;
    const entry = {
      retryAt: Infinity,
      promise: Promise.resolve().then(() => load(key)).catch(() => null).then(value => {
        if (value === null) entry.retryAt = now() + retryMs;
        return value;
      }),
    };
    entries.set(key, entry);
    return entry.promise;
  };
}
