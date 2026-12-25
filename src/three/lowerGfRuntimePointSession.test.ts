import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createLowerGfRuntimePointSession,expectedRuntimeLightIds,lowerGfRuntimePointRequested,type RuntimePointNotice} from './lowerGfRuntimePointSession';
const cap={isMobile:false,isSoftwareGl:false,uniformVectors:1024,overview:true};
test('strict desktop all-floor opt-in only, malformed and rollback off',()=>{
 for(const q of ['', '?lgfRuntimePoints=0','?lgfRuntimePoints=1&lgfRuntimePoints=1','?lgfRuntimePoints=01','?lgfRuntimePoints=%31'])assert.equal(lowerGfRuntimePointRequested(q,cap),false);
 assert.equal(lowerGfRuntimePointRequested('?space=lowergf&lgfRuntimePoints=1',cap),true);
 for(const d of [{isMobile:true},{isSoftwareGl:true},{uniformVectors:128},{overview:false}])assert.equal(lowerGfRuntimePointRequested('?lgfRuntimePoints=1',{...cap,...d}),false);
});
function setup(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),mirrorCam=new T.PerspectiveCamera();
 const make=()=>{const l=new T.PointLight(0xffffff,1,4.2,2);scene.add(l);return l;};
 scene.add(new T.DirectionalLight(0xffffff,1),new T.DirectionalLight(0xffffff,1));
 const ids=expectedRuntimeLightIds();
 assert.equal(ids.lamps.length,12);assert.equal(ids.tv.length,3);
 const sources={pointLights:[make(),make(),make()],exteriorLights:[make(),make()],lampHandles:[{id:ids.lamps[0],light:make()}],tvHandles:[] as {id:string;bounceLight:T.PointLight}[]};
 const original=new T.MeshStandardMaterial();let prior=0;
 original.onBeforeCompile=shader=>{prior++;shader.fragmentShader='// original sofa hook\n'+shader.fragmentShader;};
 original.customProgramCacheKey=()=> 'ORIGINAL';
 const mesh=new T.Mesh(new T.BoxGeometry(1,1,1),original);scene.add(mesh);
 const renderer={debug:{onShaderError:null},info:{programs:[]}} as unknown as T.WebGLRenderer;
 const notices:RuntimePointNotice[]=[];const q=createLowerGfRuntimePointSession(n=>notices.push(n));
 const sourcesAll=()=>[...sources.pointLights,...sources.exteriorLights,...sources.lampHandles.map(x=>x.light),...sources.tvHandles.map(x=>x.bounceLight)];
 return {scene,cam,mirrorCam,mesh,original,renderer,notices,q,sources,sourcesAll,make,ids,priorCalls:()=>prior};
}
test('real THREE objects: scoped masks only, actual previous hook retained, main and mirror camera, late assets, stable program key, disposal restores',()=>{
 const x=setup(),oldCompile=x.original.onBeforeCompile,oldCache=x.original.customProgramCacheKey;
 const draw=()=>{
  assert.ok(x.sourcesAll().every(l=>l.layers.mask===0));
  assert.equal(x.original.customProgramCacheKey(),'ORIGINAL|BH-LGF-runtime-points-v1');
  const shader={fragmentShader:'#include <lights_pars_begin>\n#include <lights_fragment_begin>',uniforms:{}} as any;
  x.original.onBeforeCompile(shader,x.renderer);
  assert.match(shader.fragmentShader,/original sofa hook/);assert.match(shader.fragmentShader,/bhPointCount/);assert.equal(shader.uniforms.bhPointCount.value,x.sourcesAll().filter(l=>l.visible&&l.intensity!==0).length);
  x.original.onBeforeRender(x.renderer,x.scene,x.cam,x.mesh.geometry,x.mesh,null as any);
  x.original.onBeforeRender(x.renderer,x.scene,x.mirrorCam,x.mesh.geometry,x.mesh,null as any);
 };
 x.q.scope(x.renderer,x.scene,x.cam,x.sources,'render',draw);
 assert.ok(x.sourcesAll().every(l=>l.layers.mask===1));assert.equal(x.priorCalls(),1);assert.equal(x.notices[0].stats?.cameraCount,2);
 const late=new T.MeshPhysicalMaterial({clearcoat:.9});x.scene.add(new T.Mesh(new T.BoxGeometry(1,1,1),late));
 x.sources.lampHandles.push({id:x.ids.lamps[1],light:x.make()});x.sources.tvHandles.push({id:x.ids.tv[0],bounceLight:x.make()});
 x.sources.lampHandles[0].light.intensity=0;
 x.q.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{
  draw();assert.notEqual(late.customProgramCacheKey(),T.Material.prototype.customProgramCacheKey.call(new T.MeshPhysicalMaterial()));
 });
 assert.equal(x.notices[1].stats?.patchedMaterials,2);assert.equal(x.notices[1].stats?.sourcePoints,8);
 assert.equal(x.notices[1].stats?.pointCount,7);
 x.q.dispose();assert.equal(x.original.onBeforeCompile,oldCompile);assert.equal(x.original.customProgramCacheKey,oldCache);assert.ok(x.sourcesAll().every(l=>l.layers.mask===1));
});
test('unknown point and unsupported material reject before draw, callbacks and original masks restored before stock fallback',()=>{
 const x=setup(),old=x.original.onBeforeCompile;x.q.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{});
 const unknown=x.make();x.q.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{
  assert.ok(x.sourcesAll().every(l=>l.layers.mask===1));assert.equal(unknown.layers.mask,1);assert.equal(x.original.onBeforeCompile,old);
 });
 assert.equal(x.notices[1].status,'rejected');assert.equal(x.q.enabled,false);
 const y=setup();y.scene.add(new T.Mesh(new T.BoxGeometry(),new T.MeshPhongMaterial()));y.q.scope(y.renderer,y.scene,y.cam,y.sources,'render',()=>assert.ok(y.sourcesAll().every(l=>l.layers.mask===1)));assert.equal(y.notices[0].status,'rejected');
});
test('draw exception or unexpected virtual-camera layer never leaves masks, shader handler or material hooks changed',()=>{
 const x=setup(),old=x.original.onBeforeCompile;x.mirrorCam.layers.enable(2);
 assert.throws(()=>x.q.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>x.original.onBeforeRender(x.renderer,x.scene,x.mirrorCam,x.mesh.geometry,x.mesh,null as any)),/camera layer/);
 assert.equal(x.notices[0].status,'failed');assert.ok(x.sourcesAll().every(l=>l.layers.mask===1));assert.equal(x.renderer.debug.onShaderError,null);assert.equal(x.original.onBeforeCompile,old);
});
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {blueG13DonorSofa} from './g13BlueDonorSofa';
test('actual output registry only receives exact default or audited source shader hooks and stock reflector, late arrivals rescanned',()=>{
 const x=setup();const standard=new T.MeshStandardMaterial(),basic=new T.MeshBasicMaterial(),unknown=new T.MeshBasicMaterial();
 unknown.onBeforeCompile=s=>{s.fragmentShader+='\n// unknown';};
 x.scene.add(new T.Mesh(new T.BoxGeometry(),standard),new T.Mesh(new T.BoxGeometry(),basic),new T.Mesh(new T.BoxGeometry(),unknown));
 const group=new T.Group();group.name='AssetSlot_g13_sofa';const donor=new T.MeshStandardMaterial({map:new T.Texture()});donor.name='Sofa_01';const donorMesh=new T.Mesh(new T.BoxGeometry(),donor);group.add(donorMesh);x.scene.add(group);
 assert.equal(blueG13DonorSofa(group,()=>{}),1);
 const mirror=new Reflector(new T.PlaneGeometry(1,1),{textureWidth:512,textureHeight:512});mirror.name='MirrorReflectorPane';mirror.userData.isMirrorReflector=true;x.scene.add(mirror);
 const fakeMirror=new Reflector(new T.PlaneGeometry(1,1),{textureWidth:512,textureHeight:512});fakeMirror.name='NotApproved';x.scene.add(fakeMirror);
 let draws=0;
 x.q.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>draws++,({materials,reflectors},draw)=>{
  assert.deepEqual(new Set(materials),new Set([standard,basic,donorMesh.material]));assert.deepEqual(reflectors,[mirror]);draw();
 });
 const late=new T.MeshPhysicalMaterial({clearcoat:.9});x.scene.add(new T.Mesh(new T.BoxGeometry(),late));
 x.q.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>draws++,({materials},draw)=>{assert.ok(materials.includes(late));assert.ok(!materials.includes(x.original));draw();});
 assert.equal(draws,2);x.q.dispose();mirror.dispose();fakeMirror.dispose();
});
test('runtime point source guard rejects before unified scope, original stock draw preserved',()=>{
 const x=setup();x.scene.add(new T.PointLight());let collected=0,draws=0;
 x.q.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>draws++,(_p,draw)=>{collected++;draw();});
 assert.equal(collected,0);assert.equal(draws,1);assert.equal(x.q.enabled,false);
});
test('strict released session validates audited default hooks and late transmission fails closed without changing source',()=>{
 const x=setup();x.original.onBeforeCompile=T.Material.prototype.onBeforeCompile;x.original.customProgramCacheKey=T.Material.prototype.customProgramCacheKey;
 const notices:RuntimePointNotice[]=[];const q=createLowerGfRuntimePointSession(n=>notices.push(n),{strictRelease:true});
 const original=x.original.onBeforeCompile,originalKey=x.original.customProgramCacheKey;
 let draws=0;q.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{draws++;assert.ok(x.sourcesAll().every(l=>l.layers.mask===0));});
 assert.equal(q.enabled,true);assert.equal(notices.at(-1)?.status,'active');
 const transmissive=new T.MeshPhysicalMaterial({transmission:.7});x.scene.add(new T.Mesh(new T.BoxGeometry(),transmissive));
 q.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{draws++;assert.ok(x.sourcesAll().every(l=>l.layers.mask===1));});
 assert.equal(q.enabled,false);assert.equal(notices.at(-1)?.status,'rejected');assert.match(notices.at(-1)?.reason??'',/transmissive/);
 assert.equal(x.original.onBeforeCompile,original);assert.equal(x.original.customProgramCacheKey,originalKey);assert.equal(transmissive.transmission,.7);assert.equal(draws,2);
});
test('strict released session refuses unknown original or mutated hook without fake ready',()=>{
 const x=setup(),notices:RuntimePointNotice[]=[];const q=createLowerGfRuntimePointSession(n=>notices.push(n),{strictRelease:true});
 let draws=0;q.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{draws++;assert.ok(x.sourcesAll().every(l=>l.layers.mask===1));});
 assert.equal(q.enabled,false);assert.match(notices.at(-1)?.reason??'',/Unknown material hook/);assert.equal(draws,1);
 const y=setup();y.original.onBeforeCompile=T.Material.prototype.onBeforeCompile;y.original.customProgramCacheKey=T.Material.prototype.customProgramCacheKey;
 const next=createLowerGfRuntimePointSession(n=>notices.push(n),{strictRelease:true});
 next.scope(y.renderer,y.scene,y.cam,y.sources,'render',()=>{});
 y.original.onBeforeCompile=()=>{};next.scope(y.renderer,y.scene,y.cam,y.sources,'render',()=>assert.ok(y.sourcesAll().every(l=>l.layers.mask===1)));
 assert.equal(next.enabled,false);assert.match(notices.at(-1)?.reason??'',/hook changed/);
});
