export type NativeTraceDetail=Record<string,number|string|boolean>;
export type NativeTraceMark=(event:string,detail?:NativeTraceDetail)=>void;
export function nativeTraceEnabled(search:string){
 const q=new URLSearchParams(search).getAll('nativeScheduleTrace');
 return q.length===1&&q[0]==='1';
}
let sequence=0;
const noop:NativeTraceMark=()=>{};
/** Opt-in local Performance Timeline, no URL, credentials, geographic data or upload. */
export function createNativeScheduleTrace(enabled:boolean,emit:(name:string,detail?:NativeTraceDetail)=>void=(name,detail)=>performance.mark(name,{detail})){
 const prefix=enabled?'bh-native-schedule:'+String(++sequence)+':':'';
 let count=0;
 const mark:NativeTraceMark=enabled?(event,detail)=>{
  if(count>=160)return;
  count++;
  try{emit(prefix+event,detail);}catch{}
 }:noop;
 const keys=new Set<string>();
 const resource=(entry:PerformanceResourceTiming,modelUrl:string)=>{
  if(!enabled||entry.name!==modelUrl||count>=160)return;
  const key=[entry.startTime,entry.responseEnd,entry.decodedBodySize,entry.initiatorType].join(':');
  if(keys.has(key))return;keys.add(key);
  mark('model-resource-complete',{start:entry.startTime,fetchStart:entry.fetchStart,responseStart:entry.responseStart,end:entry.responseEnd,encoded:entry.encodedBodySize,decoded:entry.decodedBodySize,transfer:entry.transferSize,status:entry.responseStatus??0,initiator:entry.initiatorType});
 };
 return {enabled,mark,resource};
}
