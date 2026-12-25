import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {LAMP_POSITIONS} from '../data/barclayGeo';
import {exactTypicalPointCompileContexts,exactTypicalMirrorTargets,submitNativeTargetCompile,exactPcfDirectionalDepthMaterial} from './typicalProgressiveNativeTargetsProof';
const ids=['tb_bed1_lamp_0','tb_bed1_lamp_1','tb_bed2_lamp_0','tb_bed2_lamp_1','tb_dining_pendant','tb_floor_lamp','tb_tv_display'];
const fixture=()=>{
 const scene=new T.Scene(),root=new T.Group(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();sun.castShadow=true;scene.add(root,sun,hemi);
 for(const [x,y,z] of LAMP_POSITIONS){const p=new T.PointLight(0xffaa44,0,22,1.45);p.position.set(x,y-.15,z);scene.add(p);}
 let pendant!:T.Group;
 for(const id of ids){const slot=new T.Group();slot.name='AssetSlot_'+id;slot.userData.slotId=id;slot.userData.assetKey=id==='tb_tv_display'?'tv_display':id==='tb_dining_pendant'?'dining_pendant':id==='tb_floor_lamp'?'floor_lamp':'bedside_lamp';root.add(slot);const p=new T.PointLight(id==='tb_tv_display'?0xffcc88:0xffbe76,id==='tb_dining_pendant'?4.6:0,id==='tb_tv_display'?3.2:4.2,2);p.userData.interactiveLampLight=id!=='tb_tv_display';slot.add(p);if(id==='tb_dining_pendant'){pendant=slot;slot.visible=false;}}
 return{scene,root,pendant};
};
const count=(s:T.Scene)=>{let n=0;s.traverseVisible(o=>{if((o as T.PointLight).isPointLight)n++;});return n;};
test('compile-only point contexts exact12/13, actual hidden source/owner/lighting untouched',()=>{
 const f=fixture(),p=exactTypicalPointCompileContexts(f.scene,f.root,f.pendant)!;assert.ok(p);assert.equal(p.currentCount,12);assert.equal(count(p.orbit),12);assert.equal(count(p.walk),13);assert.equal(count(f.scene),12);assert.equal(f.pendant.visible,false);assert.equal(p.pendant.intensity,4.6);assert.equal(p.pendant.parent,f.pendant);
 f.scene.add(new T.PointLight());assert.equal(exactTypicalPointCompileContexts(f.scene,f.root,f.pendant),null);
});
test('exact real mirror existing native target/camera identity, unknown owner rejected',()=>{
 const f=fixture(),g=new T.Group(),c=new T.PerspectiveCamera();g.name='AssetSlot_tb_bath_mirror';g.userData.slotId='tb_bath_mirror';g.userData.assetKey='wall_mirror_bath';f.root.add(g);
 const mirror=new Reflector(new T.PlaneGeometry(),{textureWidth:512,textureHeight:512});mirror.name='MirrorReflectorPane';mirror.userData.isMirrorReflector=true;g.add(mirror);const m=exactTypicalMirrorTargets(f.scene,f.root,c)!;assert.equal(m.length,1);assert.equal(m[0].target,mirror.getRenderTarget());assert.equal(m[0].camera,mirror.getReflectionCamera(c));assert.equal(mirror.visible,true);g.userData.slotId='unknown';assert.equal(exactTypicalMirrorTargets(f.scene,f.root,c),null);
});
test('native target compile submit restores exact viewport/scissor even on throw, no render',async()=>{
 const t=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType}),vp=new T.Vector4(1,2,640,360),sc=new T.Vector4(3,4,500,300);let current:T.WebGLRenderTarget|null=null,restored=0,throwing=false;
 const renderer={getRenderTarget:()=>current,setRenderTarget:(x:T.WebGLRenderTarget|null)=>{current=x;},getViewport:(v:T.Vector4)=>v.copy(vp),getScissor:(v:T.Vector4)=>v.copy(sc),getScissorTest:()=>true,setViewport:(v:T.Vector4)=>{assert.deepEqual(v.toArray(),vp.toArray());restored++;},setScissor:(v:T.Vector4)=>{assert.deepEqual(v.toArray(),sc.toArray());restored++;},setScissorTest:(v:boolean)=>{assert.equal(v,true);restored++;},compileAsync:()=>{assert.equal(current,t);if(throwing)throw Error('fail');return Promise.resolve(new T.Group());}} as unknown as Parameters<typeof submitNativeTargetCompile>[0];
 const promise=submitNativeTargetCompile(renderer,t,new T.Group(),new T.PerspectiveCamera(),new T.Scene());assert.equal(current,null);await promise;assert.equal(restored,3);
 throwing=true;assert.throws(()=>submitNativeTargetCompile(renderer,t,new T.Group(),new T.PerspectiveCamera(),new T.Scene()));assert.equal(current,null);assert.equal(restored,6);
});
test('pinned depth fields match native side/alpha/clipping and preserve source map references',()=>{
 const map=new T.Texture(),alphaMap=new T.Texture(),clip=new T.Plane(),m=new T.MeshStandardMaterial({map,alphaMap,side:T.FrontSide,alphaTest:.3,clippingPlanes:[clip],clipShadows:true});m.alphaToCoverage=true;
 const d=exactPcfDirectionalDepthMaterial(m)!;assert.equal(d.depthPacking,T.BasicDepthPacking);assert.equal(d.side,T.BackSide);assert.equal(d.alphaTest,.5);assert.equal(d.map,map);assert.equal(d.alphaMap,alphaMap);assert.equal(d.clippingPlanes,m.clippingPlanes);assert.equal(d.clipShadows,true);assert.equal(m.side,T.FrontSide);assert.equal(m.alphaTest,.3);
});
