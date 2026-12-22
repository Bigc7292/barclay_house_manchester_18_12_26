export const MAP_STARTUP_SLOW_MS = 30_000;
export const MAP_STARTUP_HARD_MS = 60_000;
export type MapStartupPhase = 'loading' | 'slow' | 'failed' | 'ready';

type TimerClock = { setTimeout: (fn:()=>void,ms:number)=>unknown; clearTimeout:(id:unknown)=>void };
/** One attempt owns its deadlines. Late callbacks after ready/unmount cannot switch a newer view. */
export function startMapStartupDeadline(onSlow:()=>void, onHard:()=>void, clock:TimerClock = {
  setTimeout:(fn,ms)=>setTimeout(fn,ms), clearTimeout:id=>clearTimeout(id as ReturnType<typeof setTimeout>),
}) {
  let active=true;
  const slow=clock.setTimeout(()=>{if(active)onSlow();},MAP_STARTUP_SLOW_MS);
  const hard=clock.setTimeout(()=>{if(active){cancel();onHard();}},MAP_STARTUP_HARD_MS);
  function cancel(){if(!active)return;active=false;clock.clearTimeout(slow);clock.clearTimeout(hard);}
  return { cancel };
}

type Timing = Pick<PerformanceResourceTiming, 'name' | 'initiatorType' | 'responseEnd' | 'decodedBodySize' | 'responseStatus'>;
/** Require the validated entire GLB after installation; preflight and partial/cross-origin entries are never proof. */
export function projectSceneReady(entry:Timing, modelUrl:string, installedAt:number, steadyAt:number, expectedBytes:number) {
  return entry.name===modelUrl && (entry.initiatorType==='xmlhttprequest'||entry.initiatorType==='fetch') &&
    (entry.responseStatus===200 || entry.responseStatus===0 || entry.responseStatus===undefined) &&
    Number.isSafeInteger(expectedBytes) && expectedBytes>131_072 && entry.decodedBodySize===expectedBytes &&
    entry.responseEnd>=installedAt && steadyAt>=entry.responseEnd;
}
/** An asynchronous performance observer may deliver a completed transfer after its subsequent steady event. */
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
