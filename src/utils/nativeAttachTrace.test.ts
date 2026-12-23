import test from 'node:test';
import assert from 'node:assert/strict';
import {createNativeAttachTrace,traceNativeResource,type NativeAttachSink} from './nativeAttachTrace';
import {attachReplacement} from './nativeReplacement';

test('trace disabled by default; exact model resource only and no URL or credential in events',()=>{
  assert.equal(createNativeAttachTrace({}),undefined);
  const events:Parameters<NativeAttachSink>[0][]=[];
  const mark=createNativeAttachTrace({__bhNativeAttachTrace:e=>events.push(e)})!;
  const exact='https://example.test/canonical.glb';
  const entry={name:exact,startTime:3,responseEnd:7,decodedBodySize:22511836,responseStatus:200,initiatorType:'xmlhttprequest'} as PerformanceResourceTiming;
  traceNativeResource(mark,{...entry,name:'https://example.test/unrelated?secret=redacted'},exact);
  traceNativeResource(mark,entry,exact);
  assert.equal(events.length,1);
  assert.equal(events[0].bytes,22511836);
  assert.equal(events[0].start,3);
  assert.equal(events[0].end,7);
  assert.equal(events[0].xhr,true);
  assert.ok(Number.isFinite(events[0].t));
  assert.ok(!JSON.stringify(events).includes('https'));
  const next=createNativeAttachTrace({__bhNativeAttachTrace:e=>events.push(e)})!;
  next('effect');
  assert.notEqual(events[1].instance,events[0].instance);
  assert.doesNotThrow(()=>createNativeAttachTrace({__bhNativeAttachTrace:()=>{throw Error('sink failed')}})!('effect'));
});

test('trace preserves exactly one model constructor src and one append with identical options/order',()=>{
  class Element extends EventTarget{constructor(public options:unknown){super()} remove(){}}
  function run(trace:boolean){
    const calls:string[]=[]; const children:Element[]=[];
    const lib={FlattenerElement:Element,Model3DElement:Element,Polygon3DElement:Element} as unknown as google.maps.Maps3DLibrary;
    const map={append:(...els:Element[])=>{calls.push('actual-append');children.push(...els)}} as unknown as HTMLElement;
    const mark=trace?createNativeAttachTrace({__bhNativeAttachTrace:e=>calls.push(e.kind)}):undefined;
    const detach=attachReplacement(map,lib,'https://example.test/a.glb',()=>assert.fail('unexpected failure'),'clean','full',true,true,false,mark);
    detach();
    return {calls,children:children.map(x=>x.options)};
  }
  const off=run(false), on=run(true);
  assert.deepEqual(off.children,on.children);
  assert.equal(on.children.filter(x=>(x as {src?:string}).src!==undefined).length,1);
  assert.deepEqual(on.calls,['model-constructor-src-start','model-constructor-src-return','elements-prepared','append-start','actual-append','append-return']);
  assert.deepEqual(off.calls,['actual-append']);
});
