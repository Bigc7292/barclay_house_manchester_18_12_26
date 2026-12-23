import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {northFacadeZ} from '../data/lowerGfPlan';
import {createEarlyExteriorSlotExchange} from './lowerGfEarlyLightSlotExchange';
import {createInitialLightReview,deriveLgfDynamicLightPlan,initialLightExchangeRequested} from './lowerGfInitialLightReview';

const plan=deriveLgfDynamicLightPlan(), tvId='g13_tv_prop_0';
function sceneSetup(){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,.1,100),root=new THREE.Group();scene.add(root);
  scene.add(new THREE.HemisphereLight(),new THREE.DirectionalLight());
  const tow=new THREE.Group();tow.position.set(-1,-.82,northFacadeZ(-1)-.95);tow.rotation.y=-Math.atan2(northFacadeZ(10)-northFacadeZ(-12),22);root.add(tow);
  const makeExterior=(parent:THREE.Group,p:[number,number,number],rot:number)=>{const g=new THREE.Group();g.position.fromArray(p);g.rotation.y=rot;parent.add(g);const l=new THREE.PointLight(0xffa648,0,15.5,1.4);l.position.set(0,2.98,.48);g.add(l);return l;};
  const donor=makeExterior(tow,[0,.07,-.68],0),east=makeExterior(root,[14.35,-.14,3.65],-Math.PI*.68);
  const interior=[[-6.2,2.22,-.1],[1.8,2.22,.1],[7.5,2.22,-.6]].map(p=>{const l=new THREE.PointLight(0xffb060,3.4,11.5,1.35);l.position.fromArray(p);root.add(l);return l;});
  const ext=[donor,east],makeExchange=()=>createEarlyExteriorSlotExchange({scene,camera,root,exterior:ext,interior});
  const visible=()=>{const a:THREE.PointLight[]=[];scene.traverseVisible(o=>{if((o as THREE.PointLight).isPointLight&&o.layers.test(camera.layers))a.push(o as THREE.PointLight);});return a;};
  const tv=()=>{const slot=new THREE.Group();slot.userData.slotId=tvId;slot.userData.assetKey='tv_display';root.add(slot);const l=new THREE.PointLight(0xffcc88,0,3.2,2);l.position.set(0,.36,.28);slot.add(l);return l;};
  return{scene,camera,root,donor,east,interior,ext,makeExchange,visible,tv};
}
test('exact independent opt-in flags: no production/no malformed/no coalescing means no exchange',()=>{
  const q='?lgfLightTrace=1&lgfLightCoalesce=1&lgfLightExchange=1';
  assert.equal(initialLightExchangeRequested(true,'localhost',q),true);
  assert.equal(initialLightExchangeRequested(true,'127.0.0.1',q),true);
  assert.equal(initialLightExchangeRequested(false,'localhost',q),false);
  assert.equal(initialLightExchangeRequested(true,'example.com',q),false);
  assert.equal(initialLightExchangeRequested(true,'localhost','?lgfLightTrace=1&lgfLightExchange=1'),false);
  assert.equal(initialLightExchangeRequested(true,'localhost',q+'&lgfLightExchange=1'),false);
});
test('exact real donor identity, atomic same 5-point swap, no extra light and no nonzero hidden',()=>{
  const x=sceneSetup(),e=x.makeExchange();assert.equal(e.configured,true);e.setTimeOfDay('noon');
  const tv=x.tv();tv.visible=false;tv.intensity=1.75;assert.equal(x.visible().length,5);
  const donorParent=x.donor.parent,tvParent=tv.parent;
  assert.equal(e.borrow(tv),true);assert.equal(x.visible().length,5);assert.deepEqual({...e.snapshot().events.at(-1),t:0},{t:0,kind:'borrow',reason:undefined,before:5,after:5,donorIntensity:0,donorVisible:false,targetIntensity:1.75,targetVisible:true});assert.ok(x.visible().includes(tv));assert.ok(!x.visible().includes(x.donor));
  assert.equal(x.donor.intensity,0);assert.equal(x.donor.parent,donorParent);assert.equal(tv.intensity,1.75);assert.equal(tv.parent,tvParent);
  tv.intensity=0;assert.equal(e.returnSlot(tv),true);assert.equal(x.visible().length,5);assert.equal(tv.visible,false);assert.equal(x.donor.visible,true);
  tv.intensity=1.75;assert.equal(e.borrow(tv),true);e.validate();assert.equal(e.snapshot().borrows,2);assert.equal(e.snapshot().returns,1);
});
test('Morning eligible, Golden/Night nonzero restores before draw and disables future swap',()=>{
  const x=sceneSetup(),e=x.makeExchange();e.setTimeOfDay('morning');const tv=x.tv();tv.visible=false;tv.intensity=1.75;
  assert.equal(e.borrow(tv),true);x.donor.intensity=6.5;x.east.intensity=6.5;e.setTimeOfDay('golden');
  assert.equal(x.donor.visible,true);assert.equal(tv.visible,true);assert.equal(x.visible().length,6);assert.equal(e.snapshot().disabledReason,'tod-nonzero-or-unsupported');
  e.setTimeOfDay('noon');assert.equal(e.borrow(tv),false);
});
test('identity/unknown point/shadow/layer state fail open, no arbitrary donor',()=>{
  const a=sceneSetup();a.donor.position.x=.01;const e=a.makeExchange();assert.equal(e.configured,false);
  const b=sceneSetup();const x=b.makeExchange();x.setTimeOfDay('noon');const tv=b.tv();tv.visible=false;tv.intensity=1.75;b.root.add(new THREE.PointLight());
  assert.equal(x.borrow(tv),false);assert.equal(b.donor.visible,true);
  const c=sceneSetup();const y=c.makeExchange();y.setTimeOfDay('noon');const t=c.tv();t.visible=false;t.intensity=1.75;assert.equal(y.borrow(t),true);
  c.camera.layers.enable(2);y.validate();assert.equal(c.donor.visible,true);assert.equal(t.visible,true);
  const d=sceneSetup();const z=d.makeExchange();z.setTimeOfDay('noon');const u=d.tv();u.visible=false;u.intensity=1.75;assert.equal(z.borrow(u),true);
  d.scene.add(new THREE.DirectionalLight());z.validate();assert.equal(d.donor.visible,true);
});
test('donor unexpectedly nonzero even without TOD callback restores on pre-render',()=>{
  const x=sceneSetup(),e=x.makeExchange();e.setTimeOfDay('noon');const tv=x.tv();tv.visible=false;tv.intensity=1.75;assert.ok(e.borrow(tv));
  x.donor.intensity=.01;e.validate();assert.equal(x.donor.visible,true);assert.equal(tv.visible,true);
});
function reviewSetup(){const x=sceneSetup(),e=x.makeExchange(),c=createInitialLightReview({enabled:true,onRelease:()=>{}});c.configureExchange(e);c.setExchangeTimeOfDay('noon');const tv=x.tv();c.start(tvId);c.register(tvId,tv);c.terminal(tvId,'loaded');c.parentTerminal('g13_tv','loaded');return{x,e,c,tv};}
test('coalescer early G13 TV exact borrow/return/reborrow, beforeRender maintains same 5; other real toggle fail-open',()=>{
  const{x,e,c,tv}=reviewSetup();assert.equal(tv.visible,false);tv.intensity=1.75;c.sync(tvId,tv);assert.equal(x.visible().length,5);assert.equal(e.snapshot().borrowed,true);
  tv.intensity=0;c.sync(tvId,tv);assert.equal(x.visible().length,5);assert.equal(x.donor.visible,true);assert.equal(tv.visible,false);
  tv.intensity=1.75;c.beforeRender();assert.equal(e.snapshot().borrowed,true);assert.equal(x.visible().length,5);
  const lampId=plan.find(p=>p.asset==='bedside_lamp')!.id,lamp=new THREE.PointLight(0xffbe76,0);x.root.add(lamp);c.start(lampId);c.register(lampId,lamp);
  lamp.intensity=3.8;c.sync(lampId,lamp);assert.equal(x.donor.visible,true);assert.equal(tv.visible,true);assert.equal(lamp.visible,true);assert.equal(x.visible().length,7);
  assert.equal(e.snapshot().disabledReason,'other-fixture-active');
});
test('true all-terminal restores actual donor and exact final 20 point identities',()=>{
  const{x,e,c,tv}=reviewSetup();tv.intensity=1.75;c.sync(tvId,tv);
  const dynamic=[tv];
  for(const p of plan.filter(p=>p.id!==tvId)){const l=new THREE.PointLight(0xffaa55,0);x.root.add(l);dynamic.push(l);c.start(p.id);c.register(p.id,l);c.terminal(p.id,'loaded');}
  for(const p of new Set(plan.flatMap(x=>x.parent?[x.parent]:[])))c.parentTerminal(p,'loaded');
  assert.equal(c.progress().allTerminal,true);assert.equal(e.snapshot().borrowed,false);assert.equal(x.donor.visible,true);assert.equal(x.visible().length,20);
  assert.ok(dynamic.every(l=>l.visible));assert.equal(tv.intensity,1.75);
});
test('cancel, actual fixture failure, and unknown target restore donor and stop further swaps',()=>{
  for(const stop of ['cancel','failure','unknown'] as const){
    const{x,e,c,tv}=reviewSetup();tv.intensity=1.75;c.sync(tvId,tv);assert.ok(e.snapshot().borrowed);
    if(stop==='cancel')c.cancel();
    if(stop==='failure'){const p=plan[1];c.start(p.id);c.terminal(p.id,'failed');}
    if(stop==='unknown')c.fail('unknown-state');
    assert.equal(x.donor.visible,true);assert.equal(tv.visible,true);assert.equal(e.snapshot().borrowed,false);assert.equal(c.progress().held,0);
  }
});

 test('same-daylight lighting update while borrowed fails open before render',()=>{const x=sceneSetup(),e=x.makeExchange();e.setTimeOfDay('noon');const t=x.tv();t.visible=false;t.intensity=1.75;assert.ok(e.borrow(t));e.setTimeOfDay('noon');assert.equal(x.donor.visible,true);assert.equal(t.visible,true);assert.equal(e.snapshot().disabledReason,'lighting-update-during-exchange');});
test('hosted no-diagnostics exchange still borrows real 5, cancels to exact20 without trace or rearm',()=>{
 const x=sceneSetup(),e=createEarlyExteriorSlotExchange({scene:x.scene,camera:x.camera,root:x.root,exterior:x.ext,interior:x.interior,diagnostics:false});
 const c=createInitialLightReview({enabled:true,diagnostics:false,trackAssetCompletion:true,onRelease:()=>{}});c.configureExchange(e);c.setExchangeTimeOfDay('noon');
 const tv=x.tv();for(const f of plan){const l=f.id===tvId?tv:new THREE.PointLight(0xffffff,0,3.2,2);if(f.id!==tvId)x.root.add(l);c.start(f.id);c.register(f.id,l);}
 assert.equal(x.visible().length,5);tv.intensity=1.75;c.sync(tvId,tv);c.beforeRender();assert.equal(x.visible().length,5);assert.ok(tv.visible);assert.equal(x.donor.visible,false);
 c.cancel();assert.equal(x.visible().length,20);assert.ok(x.donor.visible);assert.ok(tv.visible);assert.equal(tv.intensity,1.75);tv.intensity=0;c.sync(tvId,tv);c.beforeRender();assert.equal(x.visible().length,20);assert.deepEqual(e.snapshot().events,[]);assert.equal(e.snapshot().borrows,0);assert.deepEqual(c.snapshot().renders,[]);
});
