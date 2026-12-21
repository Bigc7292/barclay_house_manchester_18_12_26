type Point = Pick<PointerEvent, 'pointerId' | 'clientX' | 'clientY'>;

/** A tap is one uninterrupted pointer that never strays beyond the drag threshold. */
export function createSceneTapTracker(threshold = 6) {
  const pointers = new Set<number>();
  let start: Point | null = null;

  function moved(p: Point) {
    if (start?.pointerId === p.pointerId &&
        Math.hypot(p.clientX - start.clientX, p.clientY - start.clientY) >= threshold) {
      start = null;
    }
  }

  return {
    down(p: Point) {
      if (pointers.has(p.pointerId)) return;
      if (pointers.size === 0) start = { pointerId: p.pointerId, clientX: p.clientX, clientY: p.clientY };
      else start = null;
      pointers.add(p.pointerId);
    },
    move: moved,
    up(p: Point) {
      moved(p);
      const tap = start?.pointerId === p.pointerId;
      pointers.delete(p.pointerId);
      if (tap) start = null;
      return tap;
    },
    cancel(id: number) {
      pointers.delete(id);
      if (start?.pointerId === id) start = null;
    },
    reset() {
      pointers.clear();
      start = null;
    },
  };
}
