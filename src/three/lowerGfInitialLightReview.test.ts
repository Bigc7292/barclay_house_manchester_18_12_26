import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createInitialLightReview,deriveLgfDynamicLightPlan,exactLgfDynamicLightPlan,EXACT_LGF_DYNAMIC_LIGHT_PLAN,initialLightReviewFlags} from './lowerGfInitialLightReview';
import {applyLampState,type InteractiveLampHandle} from './interactivePropsThree';
import {mountFurnishingSlot} from './barclayAssetLoader';

const plan=deriveLgfDynamicLightPlan();
const make=()=>{const light=new THREE.PointLight(0xffaa55,0,3.2,2);light.castShadow=false;return light;};
function setup(enabled=true){let releases=0,t=0;const c=createInitialLightReview({enabled,onRelease:()=>{releases++;},clock:()=>++t});return{c,releases:()=>releases};}
function add(c:ReturnType<typeof createInitialLightReview>,id:string,terminal=true){c.start(id);const l=make();c.register(id,l);if(terminal)c.terminal(id,'loaded');return l;}
function parents(c:ReturnType<typeof createInitialLightReview>){for(const p of new Set(plan.flatMap(x=>x.parent?[x.parent]:[])))c.parentTerminal(p,'loaded');}
test('exact current plan: 15 unique actual IDs incl 3 TVs,6 bedside,3 floor,3 pendants',()=>{
  assert.ok(exactLgfDynamicLightPlan(plan));assert.deepEqual(plan,EXACT_LGF_DYNAMIC_LIGHT_PLAN);
  const count=(asset:string)=>plan.filter(x=>x.asset===asset).length;
  assert.deepEqual([count('tv_display'),count('bedside_lamp'),count('floor_lamp'),count('dining_pendant')],[3,6,3,3]);
  assert.equal(exactLgfDynamicLightPlan([...plan.slice(0,14),plan[0]]),false);
});
test('exact double DEV loopback flags; baseline trace does not activate; malformed/duplicate closed',()=>{
  assert.deepEqual(initialLightReviewFlags(true,'localhost','?lgfLightTrace=1&lgfLightCoalesce=1'),{trace:true,enabled:true});
  assert.deepEqual(initialLightReviewFlags(true,'127.0.0.1','?lgfLightTrace=1'),{trace:true,enabled:false});
  assert.equal(initialLightReviewFlags(false,'localhost','?lgfLightTrace=1&lgfLightCoalesce=1').enabled,false);
  assert.equal(initialLightReviewFlags(true,'site.example','?lgfLightTrace=1&lgfLightCoalesce=1').enabled,false);
  assert.equal(initialLightReviewFlags(true,'localhost','?lgfLightTrace=1&lgfLightCoalesce=1&lgfLightCoalesce=1').enabled,false);
});
test('all real zero lights held until all terminal including parent status; one release restores objects exactly',()=>{
  const {c,releases}=setup(),group=new THREE.Group(),lights=plan.map(p=>add(c,p.id));
  for(const l of lights)group.add(l);
  assert.equal(c.progress().terminal,15);assert.equal(c.progress().allTerminal,false);assert.ok(lights.every(l=>!l.visible&&l.intensity===0&&l.parent===group));
  parents(c);assert.equal(c.progress().allTerminal,true);assert.equal(c.progress().held,0);assert.equal(releases(),1);
  assert.ok(lights.every(l=>l.visible&&l.intensity===0&&l.parent===group));assert.equal(group.children.length,15);
  parents(c);assert.equal(releases(),1);
});
test('early real lamp on restores immediately, off again stays listed; settled real toggle exact',()=>{
  const {c}=setup(),p=plan.find(x=>x.asset==='bedside_lamp')!,l=add(c,p.id);
  const handle={id:p.id,light:l,bulbMat:new THREE.MeshStandardMaterial(),shadeMaterials:[],on:false} as unknown as InteractiveLampHandle;
  assert.equal(l.visible,false);applyLampState(handle,true);c.sync(p.id,l);assert.equal(l.visible,true);assert.equal(l.intensity,3.8);
  applyLampState(handle,false);c.sync(p.id,l);assert.equal(l.visible,true);assert.equal(l.intensity,0);
  for(const x of plan.filter(x=>x.id!==p.id))add(c,x.id);parents(c);
  assert.equal(c.progress().allTerminal,true);applyLampState(handle,true);c.sync(p.id,l);assert.equal(l.visible,true);
  applyLampState(handle,false);c.sync(p.id,l);assert.equal(l.visible,true);
});
test('early TV/nonzero before draw safety restores exact value; no hide after nonzero',()=>{
  const {c}=setup(),l=add(c,plan[0].id);l.intensity=1.75;c.beforeRender();assert.equal(l.visible,true);assert.equal(l.intensity,1.75);
  l.intensity=0;c.sync(plan[0].id,l);assert.equal(l.visible,true);
});
test('duplicate start/registration object/terminal success does not inflate count; conflicting terminal fails open',()=>{
  const {c}=setup(),id=plan[0].id;c.start(id);c.start(id);const l=make();c.register(id,l);c.register(id,l);c.terminal(id,'loaded');c.terminal(id,'loaded');
  assert.equal(c.progress().terminal,1);assert.equal(c.progress().held,1);c.terminal(id,'failed');assert.equal(c.progress().failReason,'conflicting-light-terminal');assert.equal(l.visible,true);assert.equal(c.progress().allTerminal,false);
});
test('failed fixture releases all existing holds immediately, later fixtures remain visible, terminal accounting continues',()=>{
  const {c,releases}=setup(),l=add(c,plan[0].id),p=plan[1];c.start(p.id);c.terminal(p.id,'failed');
  assert.equal(l.visible,true);assert.equal(releases(),1);assert.equal(c.progress().active,false);assert.equal(c.progress().allTerminal,false);
  for(const x of plan.slice(2))assert.equal(add(c,x.id).visible,true);
  parents(c);assert.equal(c.progress().allTerminal,true);assert.equal(c.progress().failReason,'fixture-failed');assert.equal(c.progress().terminal,15);assert.equal(releases(),1);
});
test('parent failure before child mount marks skipped-parent and restores held lights',()=>{
  const {c}=setup(),held=add(c,plan[0].id),p=plan[1];c.parentTerminal(p.parent!,'failed');
  assert.equal(held.visible,true);assert.equal(c.snapshot().slots.find(s=>s.id===p.id)?.terminal,'skipped-parent');assert.equal(c.progress().allTerminal,false);
  for(const x of plan.slice(2))add(c,x.id);
  for(const p2 of new Set(plan.flatMap(x=>x.parent?[x.parent]:[])))if(p2!==p.parent)c.parentTerminal(p2,'loaded');
  assert.equal(c.progress().allTerminal,true);assert.equal(c.progress().terminal,15);assert.equal(c.progress().failReason,'parent-failed');
});
test('parent late exception must not mark already started child skipped',()=>{
  const {c}=setup(),p=plan[0],l=add(c,p.id,false);c.parentTerminal(p.parent!,'failed');
  assert.equal(l.visible,true);assert.equal(c.snapshot().slots[0].terminal,null);c.terminal(p.id,'loaded');assert.equal(c.snapshot().slots[0].terminal,'loaded');
});
test('unmount/context cancel fail-open, no scheduled render, ignore stale callbacks',()=>{
  const {c,releases}=setup(),l=add(c,plan[0].id,false);c.cancel();assert.equal(l.visible,true);assert.equal(c.progress().cancelled,true);
  c.terminal(plan[0].id,'loaded');assert.equal(c.progress().terminal,0);const later=make();c.start(plan[1].id);c.register(plan[1].id,later);assert.equal(later.visible,true);assert.equal(releases(),0);
});
test('baseline no omission; invalid plan and unsupported shadow/registration fail open',()=>{
  const b=setup(false).c;const l=add(b,plan[0].id);assert.equal(l.visible,true);
  const invalid=createInitialLightReview({enabled:true,plan:plan.slice(0,14),onRelease:()=>{}});const u=make();invalid.start(plan[0].id);invalid.register(plan[0].id,u);assert.equal(u.visible,true);assert.equal(invalid.progress().valid,false);
  const {c}=setup(),held=add(c,plan[0].id),bad=make();bad.castShadow=true;c.start(plan[1].id);c.register(plan[1].id,bad);assert.equal(held.visible,true);assert.equal(bad.visible,true);assert.equal(c.progress().failReason,'unsupported-light');
});
test('missing child/loaded without actual light never marks terminal success',()=>{
  const x=setup().c;const held=add(x,plan[0].id);x.parentTerminal(plan[1].parent!,'loaded');assert.equal(x.progress().failReason,'loaded-parent-missing-child');assert.equal(held.visible,true);
  const y=setup().c;const held2=add(y,plan[0].id);y.start(plan[1].id);y.terminal(plan[1].id,'loaded');assert.equal(y.progress().failReason,'loaded-without-light');assert.equal(held2.visible,true);
});
test('nonzero initial real light is never omitted, and failing release observer never breaks original state',()=>{
  const c=createInitialLightReview({enabled:true,onRelease:()=>{throw Error('observer');}});const l=make();l.intensity=2;c.start(plan[0].id);c.register(plan[0].id,l);c.terminal(plan[0].id,'loaded');assert.equal(l.visible,true);
  const held=add(c,plan[1].id);c.fail('external');assert.equal(held.visible,true);assert.equal(l.intensity,2);
});

test('actual procedural non-model slot emits skipped once; observer error cannot change slot or onLoaded behavior',()=>{
  const parent=new THREE.Group(),seen:string[]=[];let loaded=0;
  const slot=mountFurnishingSlot({slotId:'review-test-procedural',assetKey:'area_rug_living',parent,position:[0,0,0],rotY:0,
    onLoaded:()=>{loaded++;},onTerminal:status=>{seen.push(status);throw Error('observer');}});
  assert.deepEqual(seen,['skipped']);assert.equal(loaded,0);assert.equal(slot.parent,parent);assert.equal(parent.children.length,1);
});test('periodic latest actual render is a read-only copy and never invents a render',()=>{
 const {c}=setup(false);assert.equal(c.latestRender(),null);c.asset();c.recordRender({t:4,ms:3,points:5,programs:2,calls:9,triangles:10,textures:1});const r=c.latestRender()!;assert.equal(r.assets,1);r.points=99;assert.equal(c.latestRender()?.points,5);assert.equal(c.progress().renderTotal,1);
});
test('hosted readiness counters stay private; diagnostic events/render trace absent, all lights restored',()=>{
 const c=createInitialLightReview({enabled:true,onRelease:()=>{},diagnostics:false,trackAssetCompletion:true});
 for(const fixture of plan){const l=add(c,fixture.id);assert.equal(l.intensity,0);}
 parents(c);for(let i=0;i<177;i++)c.asset();c.texture();c.recordRender({t:1,ms:2,points:20,programs:1,calls:1,triangles:1,textures:1});
 const snap=c.snapshot();assert.equal(snap.assets,177);assert.equal(snap.allTerminal,true);assert.equal(snap.slots.length,15);assert.ok(snap.slots.every(x=>x.visible&&x.terminal==='loaded'));assert.equal(snap.events.length,0);assert.equal(snap.renders.length,0);assert.equal(snap.textureCallbacks,0);
});
