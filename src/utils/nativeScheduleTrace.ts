export type NativeTraceDetail = Record<string,number|string|boolean>;
export type NativeTraceMark = (event:string,detail?:NativeTraceDetail)=>void;
export type NativeScheduleOptions = {trace:boolean;parallel:boolean};

export function nativeScheduleOptions(search:string):NativeScheduleOptions{
  const q=new URLSearchParams(search), trace=q.getAll('nativeScheduleTrace'),trial=q.getAll('nativeScheduleTrial');
  const enabled=trace.length===1&&trace[0]==='1';
  return {trace:enabled,parallel:enabled&&trial.length===1&&trial[0]==='parallel'};
}

let sequence=0;
const noop:NativeTraceMark=()=>{};
/** Opt-in local Performance Timeline only. No URL, credentials, remote data, or telemetry uploads. */
export function createNativeScheduleTrace(enabled:boolean,emit:(name:string,detail?:NativeTraceDetail)=>void=(name,detail)=>performance.mark(name,{detail})){
  const prefix=enabled?'bh-native-schedule:'+String(++sequence)+':':'';
  let count=0;
  const mark:NativeTraceMark=enabled?(event,detail)=>{
    if(count>=160)return;
    count++;
    // Diagnostics cannot block or alter actual render/attach.
    try{emit(prefix+event,detail);}catch{}
  }:noop;
  const keys=new Set<string>();
  const resource=(entry:PerformanceResourceTiming,modelUrl:string)=>{
    if(!enabled||entry.name!==modelUrl||count>=160)return;
    const key=[entry.startTime,entry.responseEnd,entry.decodedBodySize,entry.initiatorType].join(':');
    if(keys.has(key))return;keys.add(key);
    mark('model-resource-complete',{
      start:entry.startTime,fetchStart:entry.fetchStart,responseStart:entry.responseStart,
      end:entry.responseEnd,encoded:entry.encodedBodySize,decoded:entry.decodedBodySize,
      transfer:entry.transferSize,status:entry.responseStatus??0,initiator:entry.initiatorType
    });
  };
  return {mark,resource};
}

/** Keep default sequential path intact. Experiment can overlap only independent prerequisites;
 * no attach or reveal happens until both are validated and this attempt is still active. */
export async function prepareNativeModel<T>(
  parallel:boolean,signal:AbortSignal,preflight:()=>Promise<number>,loadLibrary:()=>Promise<T>,mark:NativeTraceMark=noop
):Promise<{bytes:number;lib:T}>{
  signal.throwIfAborted();
  const validate=async()=>{
    mark('preflight-start');
    const bytes=await preflight();
    signal.throwIfAborted();
    mark('preflight-end',{bytes});
    return bytes;
  };
  const load=async()=>{
    mark('sdk-import-start');
    const lib=await loadLibrary();
    signal.throwIfAborted();
    mark('sdk-import-end');
    return lib;
  };
  if(parallel){
    const [bytes,lib]=await Promise.all([validate(),load()]);
    signal.throwIfAborted();
    return {bytes,lib};
  }
  const bytes=await validate();
  const lib=await load();
  signal.throwIfAborted();
  return {bytes,lib};
}
