import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, PerspectiveCamera, PointLight, Vector3 } from 'three';
import { lowerGfDynamicPointLightSlots, createPointLightReservation, isLightInCameraLayers } from './lowerGfLightReservation';

const world = (light: PointLight) => light.getWorldPosition(new Vector3());
test('catalog derives unique 15 existing dynamic slots, no guessing',()=>{
  const slots=lowerGfDynamicPointLightSlots();assert.equal(slots.length,15);assert.equal(new Set(slots).size,15);
  for(const [unit,n] of [['g11',4],['g12',5],['g13',6]] as const) assert.equal(slots.filter(x=>x.startsWith(unit+'_')).length,n);
});
test('reservation preserves actual world pose, controls, logical visibility and ceiling/room hiding',()=>{
  const root=new Group(), ceiling=new Group(), nested=new Group(), camera=new PerspectiveCamera();
  root.position.set(4,1,-2);root.rotation.y=.3;root.scale.set(1.2,1.1,.9);root.add(ceiling);ceiling.add(nested);nested.position.set(-2,.5,4);nested.rotation.y=.5;nested.scale.set(.8,1.3,1.4);
  const reserve=createPointLightReservation(root,['lamp','tv']);assert.equal(reserve.proxies.length,2);assert(reserve.proxies.every(p=>p.intensity===0&&!p.castShadow&&isLightInCameraLayers(p,camera)));
  const light=new PointLight(0xffa745,4.2,5.3,1.7);light.position.set(1,2,3);nested.add(light);assert(reserve.bind('lamp',light));
  const proxy=reserve.proxies[0];assert.equal(light.visible,true);assert(!isLightInCameraLayers(light,camera));assert(isLightInCameraLayers(proxy,camera));assert(world(light).distanceTo(world(proxy))<1e-10);assert.equal(proxy.intensity,light.intensity);assert(proxy.color.equals(light.color));assert.equal(proxy.distance,light.distance);assert.equal(proxy.decay,light.decay);
  light.intensity=0;light.color.setHex(0xabcdef);light.distance=12;light.decay=2.1;assert(reserve.sync());assert.equal(proxy.intensity,0);assert(proxy.color.equals(light.color));assert.equal(proxy.distance,12);assert.equal(proxy.decay,2.1);
  light.intensity=2;ceiling.visible=false;assert(reserve.sync());assert.equal(proxy.intensity,0);assert(isLightInCameraLayers(proxy,camera));assert.equal(light.intensity,2);
  ceiling.visible=true;light.visible=false;assert(reserve.sync());assert.equal(proxy.intensity,0);assert.equal(light.visible,false);
  light.visible=true;nested.position.x=9;assert(reserve.sync());assert.equal(proxy.intensity,2);assert(world(light).distanceTo(world(proxy))<1e-10);assert.equal(reserve.proxies[1].intensity,0);
  reserve.dispose();assert.equal(reserve.proxies.length,0);assert.equal(light.layers.mask,1);assert.equal(light.visible,true);assert(isLightInCameraLayers(light,camera));
});
test('unmapped, duplicate or shadow-casting light aborts to original, late binding cannot re-enable',()=>{
  for(const failure of ['unmapped','duplicate','shadow']){
    const root=new Group(), a=new PointLight(0xffffff,3), b=new PointLight(0xffffff,2);root.add(a,b);const r=createPointLightReservation(root,['a','b']);assert(r.bind('a',a));
    if(failure==='unmapped')assert.equal(r.bind('x',b),false);
    if(failure==='duplicate')assert.equal(r.bind('a',b),false);
    if(failure==='shadow'){b.castShadow=true;assert.equal(r.bind('b',b),false);}
    assert.equal(r.active,false);assert.equal(r.proxies.length,0);assert.equal(a.layers.mask,1);assert.equal(b.layers.mask,1);assert.equal(a.intensity,3);assert.equal(r.bind('b',b),false);
  }
});
