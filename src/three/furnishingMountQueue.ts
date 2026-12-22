export type FurnishingInsertion = { slotId: string; insert: () => void };

/** Own only completed in-memory insertions; no new fetches or additional render loop. */
export function createFurnishingMountQueue() {
  const pending: FurnishingInsertion[] = [];
  let cancelled = false;
  let priorityRun = 0;
  return {
    get size() { return pending.length; },
    enqueue(item: FurnishingInsertion): boolean {
      if (cancelled) return false;
      pending.push(item);
      return true;
    },
    takeOne(activeUnit: string): FurnishingInsertion | null {
      if (cancelled || pending.length === 0) return null;
      // Current unit gets priority, but serve oldest after four priority items.
      const index = activeUnit !== 'all' && priorityRun < 4
        ? pending.findIndex(item => item.slotId.startsWith(activeUnit + '_')) : -1;
      if (index >= 0) priorityRun++;
      else priorityRun = 0;
      return pending.splice(index >= 0 ? index : 0, 1)[0];
    },
    cancel() {
      cancelled = true;
      pending.length = 0;
    },
  };
}
