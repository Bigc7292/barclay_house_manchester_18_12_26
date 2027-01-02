import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { G11_SOFA_NORMAL_URL, g11SofaNormalRequested, upgradeG11SofaNormal, upgradeG12SofaNormal } from './g11SofaNormalTrial';
import {createLowerGfRuntimePointSession} from './lowerGfRuntimePointSession';

const data = (size:number, name:string) => {
  const texture = new THREE.Texture({width:size, height:size});
  texture.name = name; texture.flipY=false;
  return texture;
};
function fixture(owner='g11') {
  const group = new THREE.Group(), scene = new THREE.Group();
  group.name = `AssetSlot_${owner}_sofa`;
  group.userData={slotId:`${owner}_sofa`, assetKey:'sofa_main', roomLabel:`${owner}_living`};
  scene.add(group);
  const meshGeometry=new THREE.BufferGeometry();
  for(const key of ['position','normal','uv'])meshGeometry.setAttribute(key,new THREE.BufferAttribute(new Float32Array(2708*(key==='uv'?2:3)),key==='uv'?2:3));
  meshGeometry.setIndex(new THREE.BufferAttribute(new Uint16Array(12303),1));
  const original=new THREE.MeshStandardMaterial({
    map:data(1024,'Sofa_01_diff'),normalMap:data(1024,'Sofa_01_nor_gl'),
    roughnessMap:data(1024,'Sofa_01_metallic-Sofa_01_roughness'),
    normalScale:new THREE.Vector2(1,-1),roughness:.85,metalness:.05,
    opacity:.73,transparent:true, alphaTest:.02, side:THREE.DoubleSide,
    clippingPlanes:[new THREE.Plane(new THREE.Vector3(0,-1,0),5)],
    clipShadows:true, color:'#eeeeee',envMapIntensity:.48
  });
  original.name='Sofa_01';original.metalnessMap=original.roughnessMap;
  const normal=original.normalMap!;
  normal.anisotropy=2;normal.wrapS=normal.wrapT=THREE.RepeatWrapping;
  normal.repeat.set(2,3);normal.offset.set(.1,.2);normal.rotation=.03;normal.channel=0;
  normal.updateMatrix();
  const mesh=new THREE.Mesh(meshGeometry,original);
  mesh.name='Sofa_01';mesh.userData={...group.userData};mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  return {group,scene,mesh,meshGeometry,original,normal};
}

test('only literal opt-in enables review; duplicates, encoded keys/values and malformed/default fail closed',()=>{
  for(const q of ['','?g11SofaNormalReview','?g11SofaNormalReview=0','?g11SofaNormalReview=1x','?g11SofaNormalReview=1&g11SofaNormalReview=0','?g11SofaNormalReview=1&g11SofaNormalReview=1','?%67'+'11SofaNormalReview=1','?g11SofaNormalReview=%31'])assert.equal(g11SofaNormalRequested(q),false,q);
  assert(g11SofaNormalRequested('?unit=g11&g11SofaNormalReview=1'));
});
test('the same G11 donor mesh gets a single isolated normal-map material; donor textures/source versions, clip plane, geometry, transform, picking and other units untouched',async()=>{
  const x=fixture(),other=fixture('g12');other.mesh.material=x.original;
  const loaded=data(2048,'source candidate'),source=loaded.source,donorSource=x.normal.source,donorVersion=donorSource.version;
  const resources:{dispose:()=>void}[]=[];let requested='';
  const meshTransform=x.mesh.matrix.clone();
  assert(await upgradeG11SofaNormal(x.group,{load:async u=>{requested=u;return loaded},isDisposed:()=>false,track:r=>resources.push(r)}));
  const updated=x.mesh.material;
  assert.equal(requested,G11_SOFA_NORMAL_URL);
  assert.equal(x.mesh.geometry,x.meshGeometry);assert.equal(x.mesh.matrix.equals(meshTransform),true);
  assert.equal(x.group.children[0],x.mesh);assert.equal(x.mesh.userData.roomLabel,'g11_living');assert(x.mesh.castShadow&&x.mesh.receiveShadow);
  assert.equal(other.mesh.material,x.original);assert.notEqual(updated,x.original);
  assert.equal(updated.map,x.original.map);assert.equal(updated.roughnessMap,x.original.roughnessMap);assert.equal(updated.metalnessMap,x.original.metalnessMap);
  assert.equal(updated.normalMap,loaded);assert.equal(x.original.normalMap,x.normal);assert.equal(loaded.source,source);assert.equal(x.normal.source,donorSource);assert.equal(donorSource.version,donorVersion);
  assert.equal(loaded.flipY,false);assert.equal(loaded.colorSpace,THREE.NoColorSpace);assert.equal(loaded.wrapS,x.normal.wrapS);assert.equal(loaded.wrapT,x.normal.wrapT);
  assert.equal(loaded.anisotropy,x.normal.anisotropy);assert(loaded.matrix.equals(x.normal.matrix));assert(loaded.repeat.equals(x.normal.repeat));
  assert(updated.normalScale.equals(x.original.normalScale));assert(updated.color.equals(x.original.color));
  for(const key of ['roughness','metalness','opacity','transparent','alphaTest','side','clipShadows','envMapIntensity'] as const)assert.equal(updated[key],x.original[key],key);
  assert.equal(updated.clippingPlanes,x.original.clippingPlanes);assert.equal(updated.clippingPlanes![0],x.original.clippingPlanes![0]);
  assert.deepEqual(resources,[loaded,updated]);
  assert.equal(await upgradeG11SofaNormal(x.group,{load:async()=>{throw Error('must not load again')},isDisposed:()=>false,track:()=>{throw Error('must not track')}}),false);
});
test('owner, mesh identity, UV topology, exact donor atlas identity and stock fallback gate before any network request',async()=>{
  for(const owner of ['g12','g13','tb']){
    const x=fixture(owner);let loads=0;
    assert.equal(await upgradeG11SofaNormal(x.group,{load:async()=>{loads++;return data(2048,'candidate')},isDisposed:()=>false,track:()=>{}}),false);
    assert.equal(loads,0);assert.equal(x.mesh.material,x.original);
  }
  for(const change of [(x:ReturnType<typeof fixture>)=>x.mesh.name='sofa',(x:ReturnType<typeof fixture>)=>x.normal.name='alternate',(x:ReturnType<typeof fixture>)=>x.mesh.geometry.setIndex([0,1,2]),(x:ReturnType<typeof fixture>)=>(x.mesh as THREE.Mesh).material=new THREE.MeshBasicMaterial(),(x:ReturnType<typeof fixture>)=>x.original.map!.image={width:512,height:512},(x:ReturnType<typeof fixture>)=>x.group.userData.slotId='g12_sofa',(x:ReturnType<typeof fixture>)=>x.group.add(new THREE.Mesh(new THREE.BoxGeometry()))]){
    const x=fixture();change(x);let loads=0;
    assert.equal(await upgradeG11SofaNormal(x.group,{load:async()=>{loads++;return data(2048,'candidate')},isDisposed:()=>false,track:()=>{}}),false);
    assert.equal(loads,0);
  }
});
test('failure, bad dimensions, disposal, owner removed, and material changed during load retain exact originals and dispose only owned candidate',async()=>{
  for(const mode of ['failure','size','disposed','removed','replacement']){
    const x=fixture();let gone=false,disposed=0,tracked=0;
    const loaded=data(mode==='size'?1024:2048,'candidate');
    loaded.addEventListener('dispose',()=>disposed++);
    const now=await upgradeG11SofaNormal(x.group,{load:async()=>{
      if(mode==='failure')throw Error('network');
      if(mode==='disposed')gone=true;
      if(mode==='removed')x.group.removeFromParent();
      if(mode==='replacement')x.mesh.material=new THREE.MeshStandardMaterial();
      return loaded;
    },isDisposed:()=>gone,track:()=>{tracked++}});
    assert.equal(now,false);assert.equal(disposed,mode==='failure'?0:1);assert.equal(tracked,0);
    if(mode!=='replacement')assert.equal(x.mesh.material,x.original);
  }
});

test('exact repository Sofa_01 glTF+bin decode satisfies runtime gate; only image requests stubbed', async()=>{
  const fs=await import('node:fs');
  const path=await import('node:path');
  const {GLTFLoader}=await import('three/examples/jsm/loaders/GLTFLoader.js');
  if(typeof globalThis.self==='undefined')Object.assign(globalThis,{self:globalThis});
  if(typeof globalThis.ProgressEvent==='undefined')Object.assign(globalThis,{ProgressEvent:class extends Event {loaded:number;total:number;lengthComputable:boolean;constructor(type:string,i:any={}){super(type);this.loaded=i.loaded??0;this.total=i.total??0;this.lengthComputable=!!i.lengthComputable}}});
  const fixtureDir=process.env.BARCLAY_SOFA_FIXTURE_DIR??path.join(process.cwd(),'public/models/barclay-house/living-dining/polyhaven/Sofa_01');
  const gltf=JSON.parse(fs.readFileSync(path.join(fixtureDir,'Sofa_01_1k.gltf'),'utf8'));
  gltf.buffers[0].uri='data:application/octet-stream;base64,'+fs.readFileSync(path.join(fixtureDir,'Sofa_01.bin')).toString('base64');
  const manager=new THREE.LoadingManager();
  manager.addHandler(/\.jpg$/,{
    setCrossOrigin(){return this},setRequestHeader(){return this},
    load(_url:string,onLoad:(tex:THREE.Texture)=>void){const t=data(1024,'placeholder');queueMicrotask(()=>onLoad(t));return t}
  } as any);
  const parsed=await new GLTFLoader(manager).parseAsync(JSON.stringify(gltf),'https://example.invalid/');
  const scene=new THREE.Group(),slot=new THREE.Group();
  slot.name='AssetSlot_g11_sofa';slot.userData={slotId:'g11_sofa',assetKey:'sofa_main',roomLabel:'g11_living'};
  scene.add(slot);slot.add(parsed.scene);
  let mesh!:THREE.Mesh;
  parsed.scene.traverse(o=>{o.userData={...slot.userData};if(o instanceof THREE.Mesh)mesh=o});
  assert.equal(mesh.name,'Sofa_01');assert.equal(mesh.geometry.attributes.position.count,2708);
  assert.equal((mesh.material as THREE.MeshStandardMaterial).normalMap!.name,'Sofa_01_nor_gl');
  assert.equal((mesh.material as THREE.MeshStandardMaterial).map!.name,'Sofa_01_diff');
  assert.equal((mesh.material as THREE.MeshStandardMaterial).roughnessMap!.name,'Sofa_01_metallic-Sofa_01_roughness');
  const original=mesh.material as THREE.MeshStandardMaterial;
  assert(await upgradeG11SofaNormal(slot,{load:async()=>data(2048,'candidate'),isDisposed:()=>false,track:()=>{}}));
  assert.equal((mesh.material as THREE.MeshStandardMaterial).map,original.map);
});

function runtimeFixture(){
 const a=fixture('g11'),b=fixture('g12'),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();scene.add(a.scene,b.scene);b.mesh.material=a.original;
 scene.add(new THREE.DirectionalLight(),new THREE.DirectionalLight());
 const make=()=>{const p=new THREE.PointLight(0xffffff,1,4,2);scene.add(p);return p;};
 const sources={pointLights:[make(),make(),make()],exteriorLights:[make(),make()],lampHandles:[],tvHandles:[]};
 const renderer={debug:{onShaderError:null},info:{programs:[]}} as unknown as THREE.WebGLRenderer;
 const q=createLowerGfRuntimePointSession(()=>{},{strictRelease:true});
 const scope=()=>q.scope(renderer,scene,camera,sources,'render',()=>{});
 return {a,b,q,scope};
}
test('session-owned stock hook attestation preserves both exact sofa upgrades across asynchronous draw',async()=>{
 const {a,b,q,scope}=runtimeFixture(),donor=a.original,old=donor.normalMap!,beforeVersion=old.source.version;
 const geometry=[a.mesh.geometry,b.mesh.geometry],transforms=[a.mesh.matrix.clone(),b.mesh.matrix.clone()];
 const loadedA=data(2048,'a'),loadedB=data(2048,'b');let ra!:(t:THREE.Texture)=>void,rb!:(t:THREE.Texture)=>void;
 const p1=upgradeG11SofaNormal(a.group,{load:()=>new Promise(r=>ra=r),isDisposed:()=>false,track:()=>{},ownsStockMaterialHooks:q.ownsStockMaterialHooks});
 scope();assert.equal(q.ownsStockMaterialHooks(donor),true);
 // G12 starts after the actual runtime hook installation; G11 was already waiting.
 const p2=upgradeG12SofaNormal(b.group,{load:()=>new Promise(r=>rb=r),isDisposed:()=>false,track:()=>{},ownsStockMaterialHooks:q.ownsStockMaterialHooks});
 ra(loadedA);rb(loadedB);assert.deepEqual(await Promise.all([p1,p2]),[true,true]);
 for(const [i,x] of [a,b].entries()){
  const m=x.mesh.material;assert.notEqual(m,donor);assert.equal(m.normalMap,i?loadedB:loadedA);assert.equal(m.map,donor.map);assert.equal(m.roughnessMap,donor.roughnessMap);assert.equal(m.metalnessMap,donor.metalnessMap);
  assert.equal(x.mesh.geometry,geometry[i]);assert(x.mesh.matrix.equals(transforms[i]));assert(m.normalScale.equals(donor.normalScale));assert.equal(m.clippingPlanes,donor.clippingPlanes);assert.equal(m.onBeforeCompile,THREE.Material.prototype.onBeforeCompile);
 }
 assert.equal(donor.normalMap,old);assert.equal(old.source.version,beforeVersion);assert.equal(q.ownsStockMaterialHooks(donor),true);
 scope();assert.equal(q.ownsStockMaterialHooks(a.mesh.material),true);assert.equal(q.ownsStockMaterialHooks(b.mesh.material),true);
 q.dispose();for(const m of [donor,a.mesh.material,b.mesh.material]){assert.equal(m.onBeforeCompile,THREE.Material.prototype.onBeforeCompile);assert.equal(m.customProgramCacheKey,THREE.Material.prototype.customProgramCacheKey);assert.equal(m.onBeforeRender,THREE.Material.prototype.onBeforeRender);assert.equal(q.ownsStockMaterialHooks(m),false);}
});
test('foreign or mutated runtime hooks cannot authorize material replacement; source candidate disposed',async()=>{
 const {a,b,q,scope}=runtimeFixture();scope();const donor=a.original;
 assert.equal(await upgradeG11SofaNormal(a.group,{load:async()=>{throw Error('must not request')},isDisposed:()=>false,track:()=>{}}),false);
 const foreign=new THREE.MeshStandardMaterial();foreign.onBeforeCompile=donor.onBeforeCompile;foreign.customProgramCacheKey=donor.customProgramCacheKey;assert.equal(q.ownsStockMaterialHooks(foreign),false);
 let resolve!:(t:THREE.Texture)=>void;const map=data(2048,'candidate');let disposed=0;map.addEventListener('dispose',()=>disposed++);
 const p=upgradeG12SofaNormal(b.group,{load:()=>new Promise(r=>resolve=r),isDisposed:()=>false,track:()=>{throw Error('must not track')},ownsStockMaterialHooks:q.ownsStockMaterialHooks});
 donor.onBeforeRender=()=>{};assert.equal(q.ownsStockMaterialHooks(donor),false);resolve(map);assert.equal(await p,false);assert.equal(disposed,1);assert.equal(b.mesh.material,donor);q.dispose();assert.equal(donor.onBeforeRender,THREE.Material.prototype.onBeforeRender);
});
