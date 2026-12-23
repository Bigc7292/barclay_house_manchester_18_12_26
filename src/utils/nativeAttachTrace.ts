// Diagnostic review only. No trace is allocated or emitted unless an external
// test harness has explicitly installed a sink before the app loads.
type TraceValue = number | boolean;
export type NativeAttachMark = (kind: string, details?: Readonly<Record<string, TraceValue>>) => void;
export type NativeAttachSink = (event: Readonly<{instance: number; kind: string; t: number} & Record<string, TraceValue|string>>) => void;
let nextInstance = 0;
export function createNativeAttachTrace(host: {__bhNativeAttachTrace?: NativeAttachSink}): NativeAttachMark | undefined {
  const sink=host.__bhNativeAttachTrace;
  if(typeof sink!=='function') return;
  const instance=++nextInstance;
  return (kind, details={})=>{
    // Diagnostics never own the application lifecycle, even if a sink fails.
    try {sink({...details,instance,kind,t:performance.now()});} catch {/* no-op */}
  };
}
export function traceNativeResource(mark: NativeAttachMark|undefined, entry: PerformanceResourceTiming, exactModelUrl: string) {
  if(!mark||entry.name!==exactModelUrl)return;
  mark('resource-observed',{
    start:entry.startTime,end:entry.responseEnd,bytes:entry.decodedBodySize,status:entry.responseStatus??0,
    xhr:entry.initiatorType==='xmlhttprequest',fetch:entry.initiatorType==='fetch'
  });
}
