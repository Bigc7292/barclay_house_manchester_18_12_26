/** Lower GF-only opt-in. The unflagged and malformed routes retain the exact stable layout. */
export function lowerGfDockLayoutRequested(search: string): boolean {
  const flags = new URLSearchParams(search).getAll('lowerGfDock');
  return flags.length === 1 && flags[0] === '1';
}

/** Dock and controls share a clipped main viewport. Gap allows pointer targeting. */
export function lowerGfDockClearance(viewportBottom: number, dockTop: number): number {
  return Number.isFinite(viewportBottom) && Number.isFinite(dockTop)
    ? Math.max(0, Math.ceil(viewportBottom - dockTop) + 8)
    : 0;
}
