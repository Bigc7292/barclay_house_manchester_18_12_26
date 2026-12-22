import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeReadinessGate} from './nativeStartup';
import {createNativeScheduleTrace,nativeScheduleOptions,prepareNativeModel} from './nativeScheduleTrace';
function deferred<T>(){
 let resolve!:(v:T)=>void,reject!:(e:unknown)=>void;
 const promise=new Promise<T>((r,j)=>{resolve=r;reject=j;});return {promise,resolve,reject};
}
async function flush(){await Promise.resolve();await Promise.resolve();}
test('native scheduling is explicit opt-in; no trace or invalid/duplicate trial preserves sequential default',()=>{
 for(const q of ['', '?nativeScheduleTrial=parallel','?nativeScheduleTrace=0&nativeScheduleTrial=parallel','?nativeScheduleTrace=1&nativeScheduleTrace=1&nativeScheduleTrial=parallel'])assert.deepEqual(nativeScheduleOptions(q),{trace:false,parallel:false});
 for(const q of ['?nativeScheduleTrace=1','?nativeScheduleTrace=1&nativeScheduleTrial=PARALLEL','?nativeScheduleTrace=1&nativeScheduleTrial=parallel&nativeScheduleTrial=parallel'])assert.deepEqual(nativeScheduleOptions(q),{trace:true,parallel:false});
 assert.deepEqual(nativeScheduleOptions('?nativeScheduleTrace=1&nativeScheduleTrial=parallel'),{trace:true,parallel:true});
});
test('default waits for successful preflight before cached SDK import; parallel begins both but cannot resolve early',async()=>{
 for(const parallel of [false,true]){
  const pre=deferred<number>(), sdk=deferred<string>(), events:string[]=[];
  let prepared=false;
  const run=prepareNativeModel(parallel,new AbortController().signal,()=>pre.promise,()=>sdk.promise,e=>events.push(e)).then(r=>{prepared=true;return r;});
  assert.deepEqual(events,parallel?['preflight-start','sdk-import-start']:['preflight-start']);
  sdk.resolve('mock-library');await flush();assert.equal(prepared,false);
  pre.resolve(20_245_304);const result=await run;
  assert.deepEqual(result,{bytes:20_245_304,lib:'mock-library'});
  assert.deepEqual(events,parallel?['preflight-start','sdk-import-start','sdk-import-end','preflight-end']:['preflight-start','preflight-end','sdk-import-start','sdk-import-end']);
 }
});
test('failed or aborted preparation in either mode cannot produce an attachable result',async()=>{
 for(const parallel of [false,true]){
  const pre=deferred<number>(),sdk=deferred<string>(),controller=new AbortController();
  let attached=0, imports=0;
  const pending=prepareNativeModel(parallel,controller.signal,()=>pre.promise,()=>{imports++;return sdk.promise;}).then(()=>attached++);
  pre.reject(new Error('preflight failed'));sdk.resolve('mock');
  await assert.rejects(pending,/preflight failed/);assert.equal(attached,0);assert.equal(imports,parallel?1:0);
  const p2=deferred<number>(),s2=deferred<string>(),c2=new AbortController();
  const pending2=prepareNativeModel(parallel,c2.signal,()=>p2.promise,()=>s2.promise).then(()=>attached++);
  c2.abort();p2.resolve(20_245_304);s2.resolve('mock');
  await assert.rejects(pending2);assert.equal(attached,0);
 }
});
test('mock timing trace separates completed transfer from append, preserves readiness and excludes duplicate/other resources',()=>{
 const events:{name:string;detail?:Record<string,number|string|boolean>}[]=[];
 const trace=createNativeScheduleTrace(true,(name,detail)=>events.push({name,detail}));
 const url='https://example.test/model.glb',size=20245304;
 const r={name:url,startTime:20_096,fetchStart:20_096,responseStart:20_110,responseEnd:22_639,encodedBodySize:size,decodedBodySize:size,transferSize:size+1024,responseStatus:200,initiatorType:'fetch'} as PerformanceResourceTiming;
 trace.mark('map-append-end');trace.resource({...r,name:'https://example.test/other'},url);trace.resource(r,url);trace.resource(r,url);
 assert.equal(events.length,2);
 assert.match(events[0].name,/map-append-end$/);assert.match(events[1].name,/model-resource-complete$/);
 assert.equal(events[1].detail?.start,20_096);assert.equal(events[1].detail?.end,22_639);
 const gate=createNativeReadinessGate(url,2130,size);
 assert.equal(gate.observeSteady(true,20_000),false);
 assert.equal(gate.observeTransfer({...r,responseStatus:206,decodedBodySize:131072}),false);
 assert.equal(gate.observeTransfer(r),false);assert.equal(gate.observeSteady(true,26_798),true);
 // Trace is local, bounded, and an instrumentation failure cannot escape.
 for(let i=0;i<300;i++)trace.mark('noise');assert.equal(events.length,160);
 const disabled=createNativeScheduleTrace(false,()=>assert.fail('disabled trace emitted'));disabled.mark('x');disabled.resource(r,url);
 const broken=createNativeScheduleTrace(true,()=>{throw new Error('observer unavailable');});assert.doesNotThrow(()=>broken.mark('x'));
});
