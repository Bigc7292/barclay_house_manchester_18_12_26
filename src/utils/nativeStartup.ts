export const MAP_STARTUP_SLOW_MS = 30_000;

type Timing = Pick<PerformanceResourceTiming,'name'|'initiatorType'|'startTime'|'responseEnd'|'decodedBodySize'|'responseStatus'>;

/** Require the validated full GLB and later steady, not preflight/range/old responses. */
export function projectSceneReady(entry:Timing, modelUrl:string, installedAt:number, steadyAt:number, expectedBytes:number) {
  return entry.name===modelUrl && (entry.initiatorType==='xmlhttprequest'||entry.initiatorType==='fetch') &&
    (entry.responseStatus===200||entry.responseStatus===304||entry.responseStatus===0||entry.responseStatus===undefined) &&
    Number.isSafeInteger(expectedBytes)&&expectedBytes>131_072&&entry.decodedBodySize===expectedBytes &&
    Number.isFinite(entry.startTime)&&Number.isFinite(entry.responseEnd)&&entry.startTime>=installedAt&&entry.responseEnd>=entry.startTime&&steadyAt>=entry.responseEnd;
}

/** Associate events independent of observer delivery order; never reuse a previous attempt. */
export function createNativeReadinessGate(modelUrl:string,installedAt:number,expectedBytes:number){
  let transfer:Timing|undefined;
  let steadyAt=-Infinity;
  const ready=()=>Boolean(transfer&&projectSceneReady(transfer,modelUrl,installedAt,steadyAt,expectedBytes));
  return {
    observeTransfer(entry:Timing){
      if(projectSceneReady(entry,modelUrl,installedAt,Infinity,expectedBytes)&&(!transfer||entry.responseEnd<transfer.responseEnd))transfer=entry;
      return ready();
    },
    observeSteady(isSteady:boolean,at:number){steadyAt=isSteady?at:-Infinity;return ready();},
    ready,
  };
}

export type NativeProjectPhase='loading'|'slow'|'ready';
export type NativeProjectStartup={attempt:object;phase:NativeProjectPhase}|null;
export const nativeProjectPhase=(record:NativeProjectStartup,attempt:object|null):NativeProjectPhase|'idle'=>
  !attempt?'idle':record?.attempt===attempt?record.phase:'loading';

/** The only events that may update the status belong to the currently selected project attachment. */
export function recordNativeProjectPhase(record:NativeProjectStartup,active:object|null,attempt:object|null,phase:NativeProjectPhase):NativeProjectStartup {
  if(!attempt||attempt!==active)return record;
  if(record?.attempt===attempt&&record.phase==='ready')return record;
  return {attempt,phase};
}
