import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {LAMP_POSITIONS} from '../data/barclayGeo';
import {makeExactTypicalNativePassPlan,warmExactTypicalNativePasses,nativePreparedKeysReady,makeExactWelcomeCompileVariant} from './typicalProgressiveNativePassWarm';
import {createProgressiveQualityGate} from './typicalProgressivePreview';
import {nativeScreenTopology} from './typicalProgressiveNativeScreen';
const ids=['tb_bed1_lamp_0','tb_bed1_lamp_1','tb_bed2_lamp_0','tb_bed2_lamp_1','tb_dining_pendant','tb_floor_lamp','tb_tv_display'];
const fixture=()=>{
 const source=new T.Scene(),root=new T.Group(),camera=new T.PerspectiveCamera(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight(),geometry=new T.BoxGeometry(),material=new T.MeshStandardMaterial();
 sun.castShadow=true;sun.shadow.map=new T.WebGLRenderTarget(1024,1024);source.add(root,sun,hemi);
 for(const [x,y,z] of LAMP_POSITIONS){const p=new T.PointLight(0xffaa44,0,22,1.45);p.position.set(x,y-.15,z);source.add(p);}
 let pendant!:T.Group;
 for(const id of ids){const slot=new T.Group();slot.name='AssetSlot_'+id;slot.userData.slotId=id;slot.userData.assetKey=id==='tb_tv_display'?'tv_display':id==='tb_dining_pendant'?'dining_pendant':id==='tb_floor_lamp'?'floor_lamp':'bedside_lamp';root.add(slot);const p=new T.PointLight(id==='tb_tv_display'?0xffcc88:0xffbe76,id==='tb_dining_pendant'?4.6:0,id==='tb_tv_display'?3.2:4.2,2);p.userData.interactiveLampLight=id!=='tb_tv_display';slot.add(p);if(id==='tb_dining_pendant'){pendant=slot;slot.visible=false;}}
 const base=new T.Mesh(geometry,material);base.castShadow=true;root.add(base);
 const ceiling=new T.Mesh(new T.BoxGeometry(),material);ceiling.name='Ceiling';ceiling.castShadow=true;ceiling.visible=false;root.add(ceiling);
 const owner=new T.Group();owner.name='AssetSlot_tb_bath_mirror';owner.userData.slotId='tb_bath_mirror';owner.userData.assetKey='wall_mirror_bath';root.add(owner);
 const mirror=new Reflector(new T.PlaneGeometry(),{textureWidth:512,textureHeight:512});mirror.name='MirrorReflectorPane';mirror.userData.isMirrorReflector=true;owner.add(mirror);
 return{source,root,camera,ceiling,pendant,base,sun,mirror};
};
test('both native source mode plans share exact geometry, existing targets, no visible source changes',()=>{
 const f=fixture(),owned=new Set<T.MeshDepthMaterial>(),p=makeExactTypicalNativePassPlan(f.source,f.root,f.ceiling,f.pendant,f.camera,owned)!;
 assert.ok(p);assert.equal(p.pointCurrent,12);assert.equal(p.passes.length,6);
 const orbit=p.passes.find(x=>x.id==='orbit12:screen')!,walk=p.passes.find(x=>x.id==='walk13:screen')!,mirror=p.passes.find(x=>x.id==='orbit12:mirror:tb_bath_mirror')!,depth=p.passes.find(x=>x.id==='orbit12:shadow')!;
 const geos=(x:typeof orbit)=>x.batches.flatMap(b=>b.children.map(o=>(o as T.Mesh).geometry));
 assert.ok(geos(orbit).includes(f.base.geometry));assert.ok(!geos(orbit).includes(f.ceiling.geometry));assert.ok(geos(walk).includes(f.ceiling.geometry));assert.ok(!geos(mirror).includes(f.mirror.geometry));
 assert.equal(mirror.target,f.mirror.getRenderTarget());assert.equal(depth.target,f.sun.shadow.map);assert.ok(geos(depth).includes(f.ceiling.geometry));assert.equal(f.ceiling.visible,false);assert.equal(f.pendant.visible,false);assert.equal(f.base.parent,f.root);assert.ok(owned.size>0);
 const glass=new T.Mesh(new T.BoxGeometry(),new T.MeshPhysicalMaterial({transmission:1}));f.root.add(glass);assert.equal(makeExactTypicalNativePassPlan(f.source,f.root,f.ceiling,f.pendant,f.camera,new Set()),null);
});
test('all exact native passes cached before gate; target restores, cache eviction invalidates',async()=>{
 const f=fixture(),programs:Array<{cacheKey:string;isReady:()=>boolean}>=[],properties=new Map<T.Material,{currentProgram:{cacheKey:string;isReady:()=>boolean}}>();let target:T.WebGLRenderTarget|null=null,calls=0;
 const renderer={getRenderTarget:()=>target,setRenderTarget:(x:T.WebGLRenderTarget|null)=>{target=x;},getViewport:(v:T.Vector4)=>v.set(0,0,1280,720),getScissor:(v:T.Vector4)=>v.set(0,0,1280,720),getScissorTest:()=>false,setViewport:()=>{},setScissor:()=>{},setScissorTest:()=>{},shadowMap:{enabled:true,type:T.PCFShadowMap},info:{programs},properties:{get:(m:T.Material)=>properties.get(m)},compileAsync:async(g:T.Group)=>{calls++;for(const o of g.children){const m=(o as T.Mesh).material;for(const a of Array.isArray(m)?m:[m]){const p={cacheKey:[calls,a.uuid,target?.texture.uuid??'screen'].join(':'),isReady:()=>true};programs.push(p);properties.set(a,{currentProgram:p});}}return g;}} as unknown as Parameters<typeof warmExactTypicalNativePasses>[0]['renderer'];
 const q=await warmExactTypicalNativePasses({...f,renderer,ownedDepth:new Set(),deadline:performance.now()+1000,alive:()=>true,yieldToInput:async()=>{}});
 assert.equal(q.reason,'native-all-contexts-prepared');assert.equal(Object.keys(q.passes).length,6);assert.equal(target,null);assert.ok(nativePreparedKeysReady(renderer,q.keys));assert.equal(q.completed,q.total);
 const gate=createProgressiveQualityGate();gate.previewReturned();gate.preparing();assert.equal(gate.admit(q.proof!,nativeScreenTopology(f.source,f.camera)),true);assert.equal(gate.stage,'preparing');const lost=q.keys[0];for(let i=programs.length-1;i>=0;i--)if(programs[i].cacheKey===lost)programs.splice(i,1);assert.equal(nativePreparedKeysReady(renderer,q.keys),false);gate.revoke('native-cache-stale');assert.equal(gate.stockPermitted,false);
});

test('exact Welcome visual clone only: preserve original Off/channel/texture/light, prewarm both native modes and cross shadow source',()=>{
 const f=fixture(),owner=f.root.children.find(o=>o.name==='AssetSlot_tb_tv_display') as T.Group,light=owner.children.find(o=>(o as T.PointLight).isPointLight) as T.PointLight,mat=new T.MeshPhysicalMaterial(),screen=new T.Mesh(new T.BoxGeometry(),mat);screen.name='TV_ScreenMesh';screen.castShadow=true;owner.userData.tvScreenMat=mat;owner.add(screen);
 const handle={id:'tb_tv_display',unitId:'twobed' as const,label:'TV',screenMat:mat,ledMat:null,bounceLight:light,channel:'off' as const},texture=new T.Texture();
 const fake=(h:import('./interactivePropsThree').InteractiveTvHandle,channel:import('./interactivePropsThree').InteractiveTvHandle['channel'])=>{h.channel=channel;h.screenMat.map=channel==='welcome'?texture:null;h.screenMat.emissiveMap=channel==='welcome'?texture:null;h.bounceLight.intensity=channel==='welcome'?1.75:0;};
 const v=makeExactWelcomeCompileVariant(f.root,handle,fake)!;assert.ok(v);assert.equal(v.alternate,'welcome');assert.equal(v.material.map,texture);assert.equal(mat.map,null);assert.equal(mat.emissiveMap,null);assert.equal(light.intensity,0);assert.equal(handle.channel,'off');
 const plan=makeExactTypicalNativePassPlan(f.source,f.root,f.ceiling,f.pendant,f.camera,new Set(),undefined,handle,fake)!;assert.ok(plan);assert.equal(plan.passes.filter(p=>p.id.includes('tv-visual-welcome')).length,6);assert.equal(mat.map,null);assert.equal(light.intensity,0);
 const orbitDepth=plan.passes.find(p=>p.id==='orbit12:shadow')!;assert.ok(orbitDepth.batches.flatMap(b=>b.children).some(o=>(o as T.Mesh).geometry===f.ceiling.geometry));
});
