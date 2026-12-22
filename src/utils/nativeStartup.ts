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
