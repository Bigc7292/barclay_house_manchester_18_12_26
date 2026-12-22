import type { Object3D } from 'three';

/** Intentionally opt-in. Malformed or duplicate flags take the existing path. */
export type LowerGfPerfMode = 'trace' | 'visible' | 'mount' | 'lights';
export function lowerGfPerfMode(search: string): LowerGfPerfMode | null {
  const values = new URLSearchParams(search).getAll('lowerGfPerf');
  return values.length === 1 && (values[0] === 'trace' || values[0] === 'visible' || values[0] === 'mount' || values[0] === 'lights') ? values[0] : null;
}

export function isAncestorVisible(object: Object3D): boolean {
  for (let current: Object3D | null = object; current; current = current.parent) {
    if (!current.visible) return false;
  }
  return true;
}

/** Same predicate as existing post-hit test; recompute per moving tick; preserve source array/order. */
export function visibleWalkColliders<T extends Object3D>(objects: readonly T[]): T[] {
  return objects.filter(isAncestorVisible);
}

export type LowerGfFrameSample = {
  at: number; scheduledWaitMs: number; walk: boolean; flying: boolean;
  cpuTickMs: number; cpuRenderMs: number; cpuCollisionMs: number;
  colliders: number; testedColliders: number; rayQueries: number;
  drawCallsLastCounter: number; trianglesLastCounter: number; textures: number; geometries: number;
  pendingMounts?: number; trackedPointLights?: number; visibleTrackedPointLights?: number;
  lampHandles?: number; tvHandles?: number;
  reservedLights?: number; boundReservedLights?: number; reservationActive?: boolean;
  programs: number; // Three's counters may reset during nested mirror draws; not a total GPU cost.
};
export function createLowerGfPerfTrace(mode: LowerGfPerfMode, now = () => performance.now()) {
  const events: {name: string; at: number; value?: string|number|boolean}[] = [];
  const frames: LowerGfFrameSample[] = [];
  const assets: {phase: string; slotId: string; at: number}[] = [];
  const counts: Record<string,number> = {};
  let maxScheduledWaitMs = 0;
  return {
    mode, events, frames, assets, counts,
    get maxScheduledWaitMs() { return maxScheduledWaitMs; },
    now,
    event(name: string, value?: string|number|boolean) {
      counts[name] = (counts[name] ?? 0) + 1;
      if (events.length >= 192) events.shift();
      events.push({name,at:now(),value});
    },
    asset(phase: string, slotId: string) {
      counts['asset:' + phase] = (counts['asset:' + phase] ?? 0) + 1;
      if (assets.length >= 2048) assets.shift();
      assets.push({phase,slotId,at:now()});
    },
    frame(sample: LowerGfFrameSample) {
      if (frames.length >= 300) frames.shift();
      frames.push(sample); maxScheduledWaitMs = Math.max(maxScheduledWaitMs, sample.scheduledWaitMs);
      counts.frames = (counts.frames ?? 0) + 1;
    },
  };
}
