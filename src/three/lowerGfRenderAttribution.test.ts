import test from 'node:test';
import assert from 'node:assert/strict';
import type { WebGLRenderer } from 'three';
import type { LowerGfTraceFields } from './lowerGfTrace';
import { beginLowerGfMirrorAttribution, createLowerGfRenderAttribution, shouldAttributeLowerGfRender } from './lowerGfRenderAttribution';

type Entry = {kind: string; fields: LowerGfTraceFields};
function fake(khr = true) {
  const steps: string[] = [], queries: number[] = [], trace: Entry[] = [];
  let clock = 0;
  const a = { ready: true }, b = { ready: false };
  const gl = {
    getExtension: (name: string) => name === 'KHR_parallel_shader_compile' && khr ? { COMPLETION_STATUS_KHR: 0x91B1 } : null,
    getProgramParameter: (program: typeof a, key: number) => { queries.push(key); return program.ready; },
  };
  const raw = {
    info: { programs: [{ program: a }, { program: b }, { program: {} }] },
    getContext: () => gl,
    renderBufferDirect: function (tag: string) { assert.equal(this, raw); steps.push('draw:' + tag); },
    shadowMap: { render: function (tag: string) { assert.equal(this, raw.shadowMap); steps.push('shadow:' + tag); raw.renderBufferDirect(tag + '-shadow'); } },
    render: function (tag: string) {
      assert.equal(this, raw); steps.push('render:' + tag);
      raw.shadowMap.render(tag); raw.renderBufferDirect(tag);
      if (tag === 'outer') {
        const done = beginLowerGfMirrorAttribution(raw as unknown as WebGLRenderer, false);
        try { raw.render('mirror'); } finally { done?.(); }
        assert.equal(beginLowerGfMirrorAttribution(raw as unknown as WebGLRenderer, true), undefined);
      }
    },
  };
  const renderer = raw as unknown as WebGLRenderer;
  const sink = (kind: string, fields: LowerGfTraceFields) => trace.push({kind,fields});
  const now = () => ++clock;
  const originals = [raw.render, raw.shadowMap.render, raw.renderBufferDirect];
  return {raw, renderer, trace, steps, queries, sink, now, originals};
}

test('attribution activation requires exact local dev and two unique opt-ins', () => {
  const q='?lgfTrace=1&lgfRenderTrace=1';
  assert.equal(shouldAttributeLowerGfRender(true, '127.0.0.1', q), true);
  assert.equal(shouldAttributeLowerGfRender(true, 'localhost', q), true);
  for (const [dev, host, search] of [
    [false, '127.0.0.1', q], [true, 'other.invalid', q], [true, '127.0.0.1', '?lgfTrace=1'],
    [true, '127.0.0.1', '?lgfRenderTrace=1'], [true, '127.0.0.1', q+'&lgfRenderTrace=1'],
    [true, '127.0.0.1', q+'&lgfTrace=0'],
  ] as const) assert.equal(shouldAttributeLowerGfRender(dev, host, search), false);
});

test('real call path is unchanged, aggregates nested mirror, shadow and direct groups', () => {
  const f=fake(), {raw,renderer,trace,steps,originals}=f;
  const attribution=createLowerGfRenderAttribution(renderer,f.sink,{clock:f.now});
  assert.equal(beginLowerGfMirrorAttribution(renderer,false), undefined);
  const returnToken={untouched:true};
  assert.equal(attribution.render(1,()=>{raw.render('outer');return returnToken}), returnToken);
  assert.deepEqual(steps, ['render:outer','shadow:outer','draw:outer-shadow','draw:outer','render:mirror','shadow:mirror','draw:mirror-shadow','draw:mirror']);
  assert.deepEqual([raw.render,raw.shadowMap.render,raw.renderBufferDirect], originals);
  assert.equal(beginLowerGfMirrorAttribution(renderer,false), undefined);
  const r=trace.find(x=>x.kind==='render-attribution')!.fields;
  for(const [key,value] of Object.entries({frameId:1,outerCalls:1,nestedCalls:1,shadowMainCalls:1,shadowNestedCalls:1,mirrorCalls:1,mirrorSuppressed:1,directMainCalls:1,directNestedCalls:1,directShadowMainCalls:1,directShadowNestedCalls:1,returned:true}))assert.equal(r[key],value,key);
  assert((r.totalMs as number)>0);
  assert((r.outerSumMs as number)>=(r.nestedSumMs as number));
  assert((r.mirrorSumMs as number)>0);
});

test('PMREM one phase, render frames bounded, direct samples capped across scopes', ()=>{
  const f=fake(),a=createLowerGfRenderAttribution(f.renderer,f.sink,{clock:f.now,maxFrames:1,maxDirectSamples:2});
  assert.equal(a.pmrem(()=>{f.raw.render('pmrem');return 42}),42);a.pmrem(()=>f.raw.render('pmrem'));
  a.render(1,()=>{f.raw.render('outer');f.raw.renderBufferDirect('extra')});
  a.render(2,()=>f.raw.render('outer'));
  const m=f.trace.filter(x=>x.kind==='render-attribution');
  assert.equal(m.length,2);assert.equal(m[0].fields.stage,'pmrem');
  const r=m[1].fields;
  const groups=['directMain','directNested','directShadowMain','directShadowNested'];
  assert.equal(groups.reduce((v,k)=>v+Number(r[k+'Calls']),0),5);
  assert.equal(groups.reduce((v,k)=>v+Number(r[k+'Timed']),0),2);
  assert.equal(r.remainingDirectBudget,0);
  assert.equal(f.steps.filter(x=>x==='render:outer').length,2);
});

test('KHR nonblocking completion only; capped aggregate counts and no queries without extension', ()=>{
  const f=fake(true),a=createLowerGfRenderAttribution(f.renderer,f.sink,{clock:f.now,maxProgramSamples:2});
  a.samplePrograms('compile-before');
  const r=f.trace.at(-1)!.fields;
  assert.equal(r.khrParallel,true);assert.equal(r.total,3);assert.equal(r.ready,1);assert.equal(r.pending,1);assert.equal(r.unobserved,1);
  assert.deepEqual(f.queries,[0x91B1,0x91B1]);
  for(let i=0;i<20;i++)a.samplePrograms('bounded');
  assert.equal(f.trace.filter(x=>x.kind==='render-program-readiness').length,12);
  assert.equal(f.queries.length,24);
  const g=fake(false),b=createLowerGfRenderAttribution(g.renderer,g.sink,{clock:g.now});
  b.samplePrograms('compile-after');
  assert.deepEqual(g.queries,[]);assert.equal(g.trace[0].fields.khrParallel,false);assert.equal(g.trace[0].fields.unknown,3);assert.equal(g.trace[0].fields.ready,0);
});

test('unchanged exception identity, restoration and diagnostic sink errors cannot mask rendering', ()=>{
  const f=fake(),cause=new Error('original renderer exception');
  const original=f.raw.render;
  f.raw.render=function(){throw cause};
  const a=createLowerGfRenderAttribution(f.renderer,()=>{throw Error('ignored sink failure')},{clock:f.now});
  const fn=f.raw.render;
  assert.throws(()=>a.render(1,()=>f.raw.render('outer')),e=>e===cause);
  assert.equal(f.raw.render,fn);
  assert.equal(f.raw.shadowMap.render,f.originals[1]);assert.equal(f.raw.renderBufferDirect,f.originals[2]);
  assert.equal(beginLowerGfMirrorAttribution(f.renderer,false),undefined);
  f.raw.render=original;
  assert.doesNotThrow(()=>a.render(2,()=>f.raw.render('outer')));
});

import { Object3D } from 'three';
import { limitMirrorPasses } from './mirrorPass';

test('existing mirror recursion guard stays identical and records suppressed nested hook when opt-in active',()=>{
  const f=fake(),a=new Object3D(),b=new Object3D();
  const args=[f.renderer] as unknown as Parameters<Object3D['onBeforeRender']>;
  let outer=0,inner=0;
  a.onBeforeRender=()=>{outer++;b.onBeforeRender(...args)};
  b.onBeforeRender=()=>{inner++};
  limitMirrorPasses(a);limitMirrorPasses(b);
  const profiler=createLowerGfRenderAttribution(f.renderer,f.sink,{clock:f.now});
  profiler.render(1,()=>a.onBeforeRender(...args));
  assert.equal(outer,1);assert.equal(inner,0);
  const r=f.trace.find(x=>x.kind==='render-attribution')!.fields;
  assert.equal(r.mirrorCalls,1);assert.equal(r.mirrorSuppressed,1);
  b.onBeforeRender(...args);assert.equal(inner,1);
});
