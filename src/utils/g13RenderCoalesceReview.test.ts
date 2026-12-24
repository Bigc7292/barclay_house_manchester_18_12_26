import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRenderCoalescePhase, g13RenderCoalesceRequested } from './g13RenderCoalesceReview';

const href='http://127.0.0.1:5173/?space=lowergf&unit=g13&preset=g13_lounge&walk=1&g13RenderCoalesceReview=1';
test('strict local selected G.13 route and dynamic G.13 preset only',()=>{
  assert.equal(g13RenderCoalesceRequested(href,'g13_lounge'),true);
  assert.equal(g13RenderCoalesceRequested(href+'&g13CoffeeStyleReview=1','g13_kitchen'),true);
  for(const x of [
    href.replace('127.0.0.1:5173','example.com'),href.replace('unit=g13','unit=g12'),
    href.replace('preset=g13_lounge','preset=lgf_all'),href.replace('space=lowergf','space=interior'),
    href.replace('g13RenderCoalesceReview=1','g13RenderCoalesceReview=0'),
    href.replace('&g13RenderCoalesceReview=1',''),href+'&g13RenderCoalesceReview=1',
    href.replace('g13RenderCoalesceReview=1','g13RenderCoalesceReview=%31'),href+'#other',
  ]) assert.equal(g13RenderCoalesceRequested(x,'g13_lounge'),false,x);
  assert.equal(g13RenderCoalesceRequested(href,'g12_lounge'),false);
});

/** Exact current busy/dirty/done semantics with a manually controlled RAF queue. */
function fixture(activeInitially: boolean) {
  const phase=createRenderCoalescePhase();
  let active=activeInitially,busy=false,dirty=false,disposed=false;
  let queued=0,draws=0,drawnVersion=-1,version=0;
  function request(){
    if(disposed)return;
    if(busy){if(phase.shouldMarkDirty(active))dirty=true;return}
    busy=true;phase.queued();queued++;
  }
  function mutation(){version++;request()}
  function draw(during?:()=>void){
    assert.ok(queued>0);queued--;phase.begin();draws++;drawnVersion=version;
    during?.();
  }
  function done(keepLooping=false){
    busy=false;phase.idle();
    if(keepLooping||dirty){dirty=false;request()}
  }
  return {
    request,mutation,draw,done,phase,
    setActive:(value:boolean)=>{active=value},
    dispose:()=>{disposed=true;phase.dispose();queued=0;busy=false;dirty=false},
    snapshot:()=>({queued,draws,drawnVersion,version,busy,dirty,count:phase.coalescedCount}),
  };
}
test('exact duplicate fixture: three updates before RAF become one draw versus preserved legacy two',()=>{
  for(const active of [false,true]){
    const f=fixture(active);
    f.mutation();f.mutation();f.mutation();
    assert.equal(f.snapshot().queued,1);
    f.draw();f.done();
    assert.equal(f.snapshot().drawnVersion,3);
    assert.equal(f.snapshot().queued,active?0:1);
    if(!active){f.draw();f.done()}
    assert.equal(f.snapshot().draws,active?1:2);
    assert.equal(f.snapshot().count,active?2:0);
  }
});
test('requests during real tick and deferred software afterDraw retain dirty follow-up',()=>{
  const f=fixture(true);
  f.mutation();
  f.draw(()=>f.mutation());
  // afterDraw has not called done yet; new input/asset still marks dirty.
  f.mutation();
  assert.equal(f.phase.phase,'drawing');
  assert.equal(f.snapshot().dirty,true);
  f.done();
  assert.equal(f.snapshot().queued,1);
  f.draw();f.done();
  assert.equal(f.snapshot().drawnVersion,3);
  assert.equal(f.snapshot().draws,2);
  assert.equal(f.snapshot().queued,0);
});
test('held movement/animation continues every requested frame; first input never deferred',()=>{
  const f=fixture(true);
  f.mutation();assert.equal(f.snapshot().queued,1);
  for(let i=0;i<6;i++){f.draw();f.done(true);assert.equal(f.snapshot().queued,1)}
  f.draw();f.done(false);
  assert.equal(f.snapshot().draws,7);
  assert.equal(f.snapshot().queued,0);
  f.mutation();assert.equal(f.snapshot().queued,1);
});
test('exit G.13 while RAF queued restores legacy dirty behavior; late cleanup cannot draw',()=>{
  const f=fixture(true);
  f.mutation();f.mutation();assert.equal(f.snapshot().count,1);
  f.setActive(false);f.mutation();
  assert.equal(f.snapshot().dirty,true);
  f.draw();f.done();assert.equal(f.snapshot().queued,1);
  f.dispose();f.request();f.done(true);
  assert.equal(f.phase.phase,'disposed');
  assert.equal(f.snapshot().queued,0);
});
test('source wires phases around actual RAF/tick/afterDraw and keeps loader/input requests',()=>{
  const s=readFileSync(new URL('../components/ThreeLowerGfViewer.tsx',import.meta.url),'utf8').replace(/^\s*\/\/.*$/gm,'');
  assert.match(s,/if \(renderBusy\) \{\s*if \(renderCoalescePhase.shouldMarkDirty\(renderCoalesceActive\(\)\)\) renderDirty = true/);
  assert.match(s,/renderBusy = true;\s*renderCoalescePhase.queued\(\)/);
  assert.match(s,/rafId = requestAnimationFrame\(\(now\) => \{[\s\S]*?renderCoalescePhase.begin\(\)[\s\S]*?needMore = tickFrame\(now\)/);
  assert.match(s,/const done = \(\) => \{\s*renderBusy = false;\s*renderCoalescePhase.idle\(\)/);
  assert.match(s,/if \(isSoftwareGl\) afterDraw\(done\)/);
  assert.match(s,/onAsyncAssetLoaded: \(\) => \{ seatObstacleRevision\+\+; requestRenderWhenReady\(\); \}/);
  assert.match(s,/onTextureLoad: requestRenderWhenReady/);
  assert.match(s,/renderCoalescePhase.dispose\(\)/);
});
