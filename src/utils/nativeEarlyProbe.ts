import { probeSideRearNativeRangeOnly } from './nativeReplacement';

// Review only. Invalid/duplicate inputs never start an early request.
function exactFlag(search:string,name:string){const v=new URLSearchParams(search).getAll(name);return v.length===1&&v[0]==='1';}
export const nativeStartupPerfRequested=(search:string)=>exactFlag(search,'nativeStartupPerf');
export const nativeStartupTraceRequested=(search:string)=>exactFlag(search,'nativeStartupTrace');
export type NativeStartupTrace=(phase:string,detail?:Record<string,string|number|boolean>)=>void;
let nextTrace=0;
export function createNativeStartupTrace(enabled:boolean):NativeStartupTrace|undefined{
 if(!enabled)return;
 const id=++nextTrace;
 // Local navigation time only, no URLs/credentials/user-identifiers. Trace is
 // optional and never blocks or changes rendering/preflight state.
 return (phase,detail)=>{try{performance.mark(`bh-native-start:${id}:${phase}`,detail?{detail}:undefined);}catch{}};
}
export type EarlyNativeProbe={start:()=>Promise<number|undefined>;abort:()=>void};
/** One request per active Maps/custom mount. The outer API-loading view and
 * child native renderer share one bounded request, even if either one starts
 * first. Abort clears the record so StrictMode and mode changes cannot reuse
 * an aborted result. No work in constructor or during inactive Building. */
export function createEarlyNativeProbe(url:string,trace?:NativeStartupTrace,probe=probeSideRearNativeRangeOnly,deadlineMs=4000):EarlyNativeProbe{
 let pending:Promise<number|undefined>|undefined,cancel:(()=>void)|undefined;
 return {
  start(){
   if(!pending){
    const request=new AbortController();trace?.('early-range-start');
    pending=new Promise(resolve=>{
     let finished=false;
     const finish=(bytes:number|undefined,phase:string)=>{
      if(finished)return;finished=true;clearTimeout(timer);trace?.(phase,bytes===undefined?undefined:{bytes});resolve(bytes);
     };
     // Never let the optional early request add an unbounded wait before SDK
     // attachment; normal preflight is still the authoritative fallback.
     const timer=setTimeout(()=>{request.abort();finish(undefined,'early-range-timeout');},deadlineMs);
     cancel=()=>{request.abort();finish(undefined,'early-range-cancel');};
     void Promise.resolve().then(()=>probe(url,request.signal)).then(bytes=>{
      if(request.signal.aborted)return;
      finish(bytes,bytes===undefined?'early-range-rejected':'early-range-verified');
     },()=>finish(undefined,'early-range-rejected'));
    });
   }
   return pending;
  },
  abort(){cancel?.();cancel=undefined;pending=undefined;}
 };
}
