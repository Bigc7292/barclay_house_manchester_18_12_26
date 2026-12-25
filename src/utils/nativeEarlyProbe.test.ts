import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createEarlyNativeProbe,createNativeStartupTrace,nativeStartupPerfRequested,nativeStartupTraceRequested} from './nativeEarlyProbe';
import {probeSideRearNativeRangeOnly,sideRearNativeAsset,sideRearNativeIntegrity,preflightNativeAsset} from './nativeReplacement';
import {projectSceneReady} from './nativeStartup';
const full=readFileSync('public'+sideRearNativeAsset.path),r=sideRearNativeAsset.rangeBytes,size=sideRearNativeAsset.bytes;
const url='https://example.test'+sideRearNativeAsset.path;
const rangeResponse=(body:Uint8Array<ArrayBuffer>|ReadableStream<Uint8Array>,header=`bytes 0-${r-1}/${size}`)=>new Response(body,{status:206,headers:{'Content-Range':header}});

test('strict opt-in startup review/trace; malformed and duplicate values off',()=>{
 for(const q of ['', '?nativeStartupPerf=0','?nativeStartupPerf','?nativeStartupPerf=true','?nativeStartupPerf=1&nativeStartupPerf=1','?nativeStartupPerf=1&nativeStartupPerf=0'])assert.equal(nativeStartupPerfRequested(q),false);
 assert.equal(nativeStartupPerfRequested('?nativeStartupPerf=1'),true);
 assert.equal(nativeStartupTraceRequested('?nativeStartupTrace=1'),true);
 assert.equal(nativeStartupTraceRequested('?nativeStartupTrace=1&nativeStartupTrace=1'),false);
 assert.equal(createNativeStartupTrace(false),undefined);
});
test('exact small native probe verifies header, structure and range digest in one request; cannot satisfy native ready',async t=>{
 const f=t.mock.method(globalThis,'fetch',async()=>rangeResponse(Uint8Array.from(full.subarray(0,r))));
 const signal=new AbortController().signal;
 assert.equal(await probeSideRearNativeRangeOnly(url,signal),size);assert.equal(f.mock.callCount(),1);
 assert.deepEqual(f.mock.calls[0].arguments,[url,{signal,headers:{Range:`bytes=0-${r-1}`}}]);
 assert.equal(projectSceneReady({name:url,decodedBodySize:r,initiatorType:'fetch',responseStatus:206,responseEnd:3},url,1,4,size),false);
 // A full native transfer is still accepted only after install and later steady.
 const entry={name:url,decodedBodySize:size,initiatorType:'xmlhttprequest',responseStatus:200,responseEnd:3};
 assert.equal(projectSceneReady(entry,url,1,4,size),true);assert.equal(projectSceneReady(entry,url,4,5,size),false);
});
test('never consumes a speculative full 200 response; cancelled stream and only one request',async t=>{
 let cancelled=false;const body=new ReadableStream<Uint8Array>({cancel(){cancelled=true;}});
 const f=t.mock.method(globalThis,'fetch',async()=>new Response(body,{status:200}));
 assert.equal(await probeSideRearNativeRangeOnly(url,new AbortController().signal),undefined);assert.equal(cancelled,true);assert.equal(f.mock.callCount(),1);
});
test('wrong length/range, digest or oversized response fail closed without full fallback',async t=>{
 let cancelled=false;const badHeader=new ReadableStream<Uint8Array>({cancel(){cancelled=true;}});
 const f=t.mock.method(globalThis,'fetch',async()=>rangeResponse(badHeader,`bytes 0-${r-1}/${size+1}`));
 assert.equal(await probeSideRearNativeRangeOnly(url,new AbortController().signal),undefined);assert.equal(cancelled,true);assert.equal(f.mock.callCount(),1);f.mock.restore();
 const corrupt=Uint8Array.from(full.subarray(0,r));corrupt[r-1]^=1;
 const f2=t.mock.method(globalThis,'fetch',async()=>rangeResponse(corrupt));
 assert.equal(await probeSideRearNativeRangeOnly(url,new AbortController().signal),undefined);assert.equal(f2.mock.callCount(),1);f2.mock.restore();
 let oversizeCancelled=false;const oversize=new ReadableStream<Uint8Array>({start(c){c.enqueue(new Uint8Array(r+1));},cancel(){oversizeCancelled=true;}});
 const f3=t.mock.method(globalThis,'fetch',async()=>rangeResponse(oversize));
 assert.equal(await probeSideRearNativeRangeOnly(url,new AbortController().signal),undefined);assert.equal(oversizeCancelled,true);assert.equal(f3.mock.callCount(),1);f3.mock.restore();
 const f4=t.mock.method(globalThis,'fetch',async()=>rangeResponse(Uint8Array.from(full.subarray(0,r-1))));
 assert.equal(await probeSideRearNativeRangeOnly(url,new AbortController().signal),undefined);assert.equal(f4.mock.callCount(),1);
});
test('shared coordinator starts on actual entry only, dedupes outer/child, and resets after unmount/abort',async()=>{
 let calls=0;const signals:AbortSignal[]=[],resolves:Array<(n:number)=>void>=[];
 const p=createEarlyNativeProbe(url,undefined,async(_url,signal)=>{calls++;signals.push(signal);return await new Promise<number>(resolve=>resolves.push(resolve));});
 assert.equal(calls,0);const first=p.start(),same=p.start();assert.equal(first,same);await Promise.resolve();assert.equal(calls,1);
 p.abort();assert.equal(signals[0].aborted,true);const second=p.start();await Promise.resolve();assert.equal(calls,2);assert.notEqual(second,first);
 resolves[0](size);assert.equal(await first,undefined);resolves[1](size);assert.equal(await second,size);assert.equal(await p.start(),size);assert.equal(calls,2);
 p.abort();assert.equal(signals[1].aborted,true);
});
test('aborted range never starts network; failed early probe retains original authoritative full preflight',async t=>{
 const f=t.mock.method(globalThis,'fetch',async()=>new Response(Uint8Array.from(full),{status:200}));
 const ctrl=new AbortController();ctrl.abort();assert.equal(await probeSideRearNativeRangeOnly(url,ctrl.signal),undefined);assert.equal(f.mock.callCount(),0);f.mock.restore();
 const fail=t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:416}));
 assert.equal(await probeSideRearNativeRangeOnly(url,new AbortController().signal),undefined);assert.equal(fail.mock.callCount(),1);fail.mock.restore();
 const normal=t.mock.method(globalThis,'fetch',async()=>rangeResponse(Uint8Array.from(full.subarray(0,r))));
 assert.equal(await preflightNativeAsset(url,new AbortController().signal,r,sideRearNativeIntegrity),size);assert.equal(normal.mock.callCount(),1);
});

test('optional range deadline aborts stalled probe and resolves to normal preflight fallback',async()=>{
 let signal:AbortSignal|undefined;const phases:string[]=[];
 const p=createEarlyNativeProbe(url,phase=>phases.push(phase),async(_url,s)=>{signal=s;return await new Promise<number>(()=>{});},15);
 assert.equal(await p.start(),undefined);assert.ok(signal?.aborted);assert.deepEqual(phases,['early-range-start','early-range-timeout']);
 p.abort();
});
