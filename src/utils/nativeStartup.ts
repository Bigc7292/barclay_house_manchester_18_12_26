export const MAP_STARTUP_SLOW_MS = 30_000;

/**
 * A completed range preflight or a map steady event before the model download
 * can both happen while the old footprint is still on screen. Require a full
 * native transfer (including cached entries) and a subsequent steady scene.
 */
export function projectSceneReady(
  entry: Pick<PerformanceResourceTiming, 'name' | 'initiatorType' | 'responseEnd' | 'decodedBodySize' | 'responseStatus'>,
  modelUrl: string,
  installedAt: number,
  steadyAt: number,
  expectedCanonicalBytes?: number,
) {
  if(expectedCanonicalBytes!==undefined){
    // The canonical GLB needs an exact complete transfer, not a prefix probe.
    return entry.name===modelUrl && (entry.initiatorType==='xmlhttprequest'||entry.initiatorType==='fetch') &&
      (entry.responseStatus===200 || entry.responseStatus===0 || entry.responseStatus===undefined) &&
      Number.isSafeInteger(expectedCanonicalBytes) && expectedCanonicalBytes>196_608 &&
      entry.decodedBodySize===expectedCanonicalBytes && entry.responseEnd>=installedAt && steadyAt>=entry.responseEnd;
  }
  return entry.name === modelUrl && entry.initiatorType === 'xmlhttprequest' &&
    entry.responseStatus !== 206 && entry.decodedBodySize > 131_072 &&
    entry.responseEnd >= installedAt && steadyAt >= entry.responseEnd;
}
// Event.timeStamp is normally relative to performance.timeOrigin. Accept the
// legacy epoch form only when it maps into this same document's elapsed time.
// Invalid timestamps stay invalid: substituting delivery time could let a
// true event created before the transfer masquerade as a subsequent steady.
export function nativeSteadyTime(stamp: number, now: number, origin: number) {
  if (!Number.isFinite(stamp) || !Number.isFinite(now) || now < 0) return NaN;
  if (stamp >= 0 && stamp <= now) return stamp;
  const relative = stamp - origin;
  return Number.isFinite(origin) && origin > 0 && relative >= 0 &&
    relative <= now ? relative : NaN;
}

type NativeStartupResource = Parameters<typeof projectSceneReady>[0] &
  Pick<PerformanceResourceTiming, 'startTime'>;

interface NativeStartupGateOptions {
  modelUrl: string;
  expectedCanonicalBytes?: number;
  requestFrame: (callback: () => void) => number;
  cancelFrame: (handle: number) => void;
  onReady: () => void;
}

/**
 * Join independent native steady events and resource timing deliveries for one
 * attached model. Observer callbacks may arrive after the corresponding steady
 * event; the resource's responseEnd (not its delivery time) is authoritative.
 * Only the latest genuine steady=true can authorize a visible frame.
 */
export function createNativeStartupGate({modelUrl, expectedCanonicalBytes,
  requestFrame, cancelFrame, onReady}: NativeStartupGateOptions) {
  let installedAt = Infinity;
  let transfer: NativeStartupResource | undefined;
  let steadyAt: number | null = null;
  let frame: number | null = null;
  let generation = 0;
  let active = true;
  let revealed = false;

  const invalidateFrame = () => {
    generation++;
    if (frame !== null) cancelFrame(frame);
    frame = null;
  };
  const qualifies = (entry: NativeStartupResource, at: number) =>
    // An earlier same-URL request still in flight on a departed canonical
    // instance must not qualify for this instance when it finally completes.
    (expectedCanonicalBytes === undefined || (Number.isFinite(entry.startTime) &&
      entry.startTime >= installedAt && entry.startTime <= entry.responseEnd)) &&
    projectSceneReady(entry, modelUrl, installedAt, at, expectedCanonicalBytes);

  const tryFrame = () => {
    if (!active || revealed || frame !== null || steadyAt === null ||
        !transfer || !qualifies(transfer, steadyAt)) return;
    const currentGeneration = ++generation;
    frame = requestFrame(() => {
      // A cancelled callback may already have been queued. Never clear a newer
      // frame handle or reveal from an invalidated instance.
      if (!active || currentGeneration !== generation) return;
      frame = null;
      if (revealed || steadyAt === null || !transfer || !qualifies(transfer, steadyAt)) return;
      revealed = true;
      onReady();
    });
  };
  const rememberResource = (entry: NativeStartupResource) => {
    if (!active || revealed || !qualifies(entry, Infinity)) return;
    // Keep the earliest qualifying current full response. A redundant later
    // entry cannot invalidate a valid true event that followed the first.
    if (!transfer || entry.responseEnd < transfer.responseEnd) transfer = entry;
  };

  return {
    install(at: number) {
      if (!active || revealed || !Number.isFinite(at)) return;
      invalidateFrame();
      installedAt = at;
      transfer = undefined;
      steadyAt = null;
    },
    resource(entry: NativeStartupResource) {
      rememberResource(entry);
      tryFrame();
    },
    steady(isSteady: boolean, at: number, entries: NativeStartupResource[] = []) {
      if (!active || revealed) return;
      invalidateFrame();
      steadyAt = isSteady && Number.isFinite(at) && at >= installedAt ? at : null;
      if (steadyAt !== null) entries.forEach(rememberResource);
      tryFrame();
    },
    cancel() {
      active = false;
      invalidateFrame();
      transfer = undefined;
      steadyAt = null;
    },
  };
}
