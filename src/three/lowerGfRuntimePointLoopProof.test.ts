import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Group,PointLight,PerspectiveCamera,Vector3,ShaderChunk,REVISION} from 'three';
import {captureShadowlessPointRows,patchShadowlessPointLoop,MAX_REVIEW_POINTS} from './lowerGfRuntimePointLoopProof';
test('guarded r187 patch replaces only compile-time point block; all other lighting and shadow chunks exactly retained',()=>{
 assert.equal(REVISION,'187');
 const fragment='prefix\n#include <lights_pars_begin>\ncustom previous material hook\n#include <lights_fragment_begin>\nsuffix';
 const patched=patchShadowlessPointLoop(fragment),chunk=ShaderChunk.lights_fragment_begin;
 const p='#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )',q='#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )';
 assert.ok(patched.includes(chunk.slice(0,chunk.indexOf(p))));
 assert.ok(patched.includes(chunk.slice(chunk.indexOf(q))));
 assert.ok(patched.includes('custom previous material hook'));
 assert.match(patched,/for \( int bhIndex = 0; bhIndex < bhPointCount; bhIndex \+\+ \)/);
 assert.match(patched,/viewMatrix \* vec4\( bhPosition.xyz, 1.0 \)/);
 assert.match(patched,/getDistanceAttenuation\( bhDistance, bhPosition.w, bhRadiance.w \)/);
 assert.doesNotMatch(patched,/for \( int i = 0; i < NUM_POINT_LIGHTS/);
 assert.match(ShaderChunk.lights_pars_begin,/distanceFalloff \*= pow2\( saturate\( 1.0 - pow4\( lightDistance \/ cutoffDistance \) \) \)/);
 assert.throws(()=>patchShadowlessPointLoop('wrong'),/Unsupported/);
 assert.throws(()=>patchShadowlessPointLoop(fragment+'\n#include <lights_fragment_begin>'),/Unsupported/);
});
test('exact source world radiometry and visibility; capture neither mutates world geometry nor masks',()=>{
 const s=new Scene(),g=new Group(),camera=new PerspectiveCamera(45,1,.01,100);
 g.position.set(2,1,3);g.rotation.y=.6;s.add(g);
 const on=new PointLight(0xffbb77,4.2,11.5,1.35);on.position.set(.9,.4,-.7);g.add(on);
 const off=new PointLight(0xffffff,0,4.2,2);s.add(off);
 const hidden=new Group();hidden.visible=false;hidden.add(new PointLight(0xffffff,1,4,2));s.add(hidden);
 const expected=on.getWorldPosition(new Vector3());
 const originalMask=on.layers.mask,originalColor=on.color.clone(),originalIntensity=on.intensity,originalPos=on.position.clone();
 const result=captureShadowlessPointRows(s,camera);
 assert.equal(result.count,1);assert.equal(result.visibleSourceCount,2);
 const exp=[expected.x,expected.y,expected.z,on.distance,on.color.r*on.intensity,on.color.g*on.intensity,on.color.b*on.intensity,on.decay].map(Math.fround);
 assert.deepEqual([...result.worldRange.slice(0,4),...result.colorDecay.slice(0,4)],exp);
 assert.equal(on.layers.mask,originalMask);assert.equal(on.intensity,originalIntensity);assert.ok(on.position.equals(originalPos));assert.ok(on.color.equals(originalColor));assert.equal(hidden.visible,false);
 off.intensity=1.75;assert.equal(captureShadowlessPointRows(s,camera).count,2);hidden.visible=true;assert.equal(captureShadowlessPointRows(s,camera).count,3);
});
test('same exact finite attenuation over 500 deterministic fragments and main/reflected camera view matrices',()=>{
 const s=new Scene(),l=new PointLight(0xffcc88,3.4,4.2,2);l.position.set(2.1,.9,-1.2);s.add(l);
 const cameras=[new PerspectiveCamera(),new PerspectiveCamera()];
 cameras[0].position.set(0,17.8,14.8);cameras[0].lookAt(0,-.35,-.55);
 cameras[1].position.set(4.3,1.5,-.7);cameras[1].lookAt(-2,1,0);
 for(const camera of cameras){
  camera.updateMatrixWorld(true);
  const p=l.getWorldPosition(new Vector3()).applyMatrix4(camera.matrixWorldInverse);
  const a=captureShadowlessPointRows(s,camera);
  const q=new Vector3(...a.worldRange.slice(0,3) as unknown as [number,number,number]).applyMatrix4(camera.matrixWorldInverse);
  function att(d:number,range:number,decay:number){let w=1/Math.max(d**decay,.01);if(range>0)w*=Math.max(0,Math.min(1,1-(d/range)**4))**2;return w;}
  for(let i=0;i<500;i++){
   const w=new Vector3(Math.sin(i*73.1)*8,Math.cos(i*57.2)*4,Math.sin(i*43.9)*7).applyMatrix4(camera.matrixWorldInverse);
   const d=p.distanceTo(w),e=q.distanceTo(w);
   for(let k=0;k<3;k++){
    const original=l.color.toArray()[k]*l.intensity*att(d,l.distance,l.decay);
    const candidate=a.colorDecay[k]*att(e,a.worldRange[3],a.colorDecay[3]);
    assert.ok(Math.abs(candidate-original)<1e-5);
   }
  }
 }
});
test('point shadow or unsupported topology cannot silently fall through',()=>{
 const s=new Scene(),camera=new PerspectiveCamera(),p=new PointLight(0xffffff,1,4.2,2);s.add(p);
 p.castShadow=true;assert.throws(()=>captureShadowlessPointRows(s,camera),/Unsupported/);
 p.castShadow=false;p.layers.enable(1);assert.throws(()=>captureShadowlessPointRows(s,camera),/Unsupported/);
 p.layers.set(0);p.intensity=-1;assert.throws(()=>captureShadowlessPointRows(s,camera),/Invalid/);
 p.intensity=1;p.distance=NaN;assert.throws(()=>captureShadowlessPointRows(s,camera),/Invalid/);
 p.distance=4.2;
 for(let i=0;i<MAX_REVIEW_POINTS;i++)s.add(new PointLight(0xffffff,0,4,2));
 assert.throws(()=>captureShadowlessPointRows(s,camera),/Unsupported/);
});
