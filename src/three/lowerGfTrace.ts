/** Bounded local-only diagnostics; activation belongs exclusively to a loopback dev caller. */
export type LowerGfTraceFields = Record<string, string | number | boolean | null>;
export type LowerGfTraceEvent = LowerGfTraceFields & { id: number; kind: string; t: number };

export function createLowerGfTrace(capacity = 2048, clock = () => performance.now()) {
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 8192) throw Error('Invalid LowerGF trace capacity');
  const entries: (LowerGfTraceEvent | undefined)[] = new Array(capacity);
  let total = 0;
  const createdAt = clock();
  return {
    event(kind: string, fields: LowerGfTraceFields = {}) {
      const entry = { ...fields, id: ++total, kind, t: clock() };
      entries[(total - 1) % capacity] = entry;
    },
    snapshot() {
      const count = Math.min(total, capacity);
      const events: LowerGfTraceEvent[] = [];
      for (let i = 0; i < count; i++) {
        const entry = entries[(total - count + i) % capacity];
        if (entry) events.push({ ...entry });
      }
      return { createdAt, total, dropped: total - count, events };
    },
  };
}
