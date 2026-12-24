export const isG13RenderPreset = (preset: string) => /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset);

/** Strict local G.13 selected route; flag can coexist with the approved G.13 style studies. */
export function g13RenderCoalesceRequested(href: string, currentPreset: string) {
  try {
    const url = new URL(href), q = url.searchParams;
    const one = (key: string, value: string) => q.getAll(key).length === 1 && q.get(key) === value;
    return url.protocol === 'http:' && ['127.0.0.1','localhost'].includes(url.hostname) &&
      url.pathname === '/' && !url.username && !url.password && !url.hash &&
      one('space','lowergf') && one('unit','g13') &&
      q.getAll('preset').length === 1 && isG13RenderPreset(q.get('preset') ?? '') &&
      isG13RenderPreset(currentPreset) && one('g13RenderCoalesceReview','1') &&
      url.search.slice(1).split('&').includes('g13RenderCoalesceReview=1');
  } catch { return false; }
}

type Phase = 'idle' | 'scheduled' | 'drawing' | 'disposed';

/** Track the actual RAF phase beside the existing busy/dirty scheduler.
 * Only invalidations before a not-yet-started render are already included in
 * that draw. During tick or software afterDraw, keep the original dirty bit.
 */
export function createRenderCoalescePhase() {
  let phase: Phase = 'idle';
  let coalesced = 0;
  return {
    queued() { if (phase !== 'disposed') phase = 'scheduled'; },
    begin() { if (phase === 'scheduled') phase = 'drawing'; },
    idle() { if (phase !== 'disposed') phase = 'idle'; },
    dispose() { phase = 'disposed'; },
    shouldMarkDirty(active: boolean) {
      // The legacy busy branch always marks dirty outside the scoped canary.
      if (phase === 'disposed') return false;
      if (active && phase === 'scheduled') { coalesced++; return false; }
      return true;
    },
    get coalescedCount() { return coalesced; },
    get phase() { return phase; },
  };
}
