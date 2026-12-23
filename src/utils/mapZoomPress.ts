/** Accepted zoom press must emit a discrete step before the delayed hold.
 * A timer firing before the renderer's first RAF must never erase the tap.
 * Ownership is rechecked when the timer fires to ignore released/cancelled input.
 */
export function startMapZoomPress(
  rate: number, owns: () => boolean,
  dispatchStep: (factor: number) => void,
  scheduleHold: (callback: () => void) => void,
  activateHold: (rate: number) => void,
): boolean {
  if (!Number.isFinite(rate) || rate === 0 || !owns()) return false;
  dispatchStep(rate < 0 ? .86 : 1.16);
  scheduleHold(() => { if (owns()) activateHold(rate); });
  return true;
}

// Keyboard/accessibility click without a pointer press. Do not double-dispatch
// a touch/mouse click even on a browser reporting detail 0.
export function isMapZoomKeyboardClick(detail: number, pointerType?: string): boolean {
  return detail === 0 && !pointerType;
}
