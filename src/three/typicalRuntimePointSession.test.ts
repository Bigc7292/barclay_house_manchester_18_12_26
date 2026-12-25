import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {typicalRuntimePointRequested,createTypicalRuntimePointSession,expectedTypicalRuntimeLightIds} from './typicalRuntimePointSession';
import type {PointSources,RuntimePointNotice} from './typicalRuntimePointGuardedSession';
import {LAMP_POSITIONS} from '../data/barclayGeo';
import {TWOBED_FURNISHING_PLACEMENTS,MASTER_ASSET_CATALOG} from '../data/furnishingManifest';

const orbit='http://127.0.0.1:5480/?space=interior&preset=interior&walk=0&tod=noon&model=project&typicalRuntimePoints=1';
const walk='http://localhost:5480/?space=interior&preset=i_kitchen&walk=1&tod=noon&model=project&typicalRuntimePoints=1';
const orbitCap={isMobile:false,isSoftwareGl:false,uniformVectors:1024,preset:'interior',walk:false},walkCap={...orbitCap,preset:'i_kitchen',walk:true};
test('strict typical standalone desktop Orbit and Walk opt-in, unsupported routes/flags/capabilities fail closed',()=>{
 assert.ok(typicalRuntimePointRequested(orbit,orbitCap));assert.ok(typicalRuntimePointRequested(walk,walkCap));assert.ok(typicalRuntimePointRequested(walk+'&mode=pro',walkCap));
 for(const url of [orbit.replace('Points=1','Points=0'),orbit.replace('Points=1','Points=%31'),orbit+'&typicalRuntimePoints=1',orbit.replace('space=interior','space=lowergf'),orbit.replace('space=interior','space=building'),orbit.replace('127.0.0.1:5480','example.com'),orbit.replace('walk=0','walk=1'),orbit.replace('preset=interior','preset=i_living'),orbit+'&apartmentAssetAdmissionReview=1',orbit+'#x'])assert.equal(typicalRuntimePointRequested(url,orbitCap),false,url);
 for(const c of [{isMobile:true},{isSoftwareGl:true},{uniformVectors:128},{uniformVectors:NaN},{walk:true},{preset:'i_bed1'}])assert.equal(typicalRuntimePointRequested(orbit,{...orbitCap,...c}),false);
});

test('exact authored typical point/mirror source IDs and one native directional direct guard',()=>{
 assert.deepEqual(expectedTypicalRuntimeLightIds(),{lamps:['tb_bed1_lamp_0','tb_bed1_lamp_1','tb_bed2_lamp_0','tb_bed2_lamp_1','tb_dining_pendant','tb_floor_lamp'],tv:['tb_tv_display']});
 assert.equal(LAMP_POSITIONS.length,6);assert.ok(LAMP_POSITIONS.every(p=>p.length===3&&p.every(Number.isFinite)));
 assert.deepEqual(TWOBED_FURNISHING_PLACEMENTS.filter(p=>['wall_mirror_bath','wall_mirror_full'].includes(p.assetKey)).map(p=>p.id).sort(),['tb_bath_mirror','tb_bed1_mirror','tb_bed2_mirror','tb_hall_mirror']);
 assert.equal(T.REVISION,'187');assert.match(T.ShaderChunk.lights_fragment_begin,/NUM_SUN_LIGHTS > 0 \|\| NUM_DIR_LIGHTS > 0 \|\| NUM_POINT_LIGHTS > 0/);
});

function setup(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),mirrorCam=new T.PerspectiveCamera();
 const sun=new T.DirectionalLight(0xfff4e0,1.1),hemi=new T.HemisphereLight(0xffdcb8,0x8f7458,.44);sun.castShadow=true;scene.add(sun,hemi);
 const exterior=LAMP_POSITIONS.map(p=>{const l=new T.PointLight(0xffaa44,0,22,1.45);l.position.set(p[0],p[1]-.15,p[2]);scene.add(l);return l;});
 const tvGroup=new T.Group();scene.add(tvGroup);const tv=new T.PointLight(0xffcc88,0,3.2,2);tv.position.set(0,.36,.28);tvGroup.add(tv);
 const sources:PointSources={pointLights:[],exteriorLights:exterior,lampHandles:[],tvHandles:[{id:'tb_tv_display',bounceLight:tv}],directionalLights:[sun],hemisphereLights:[hemi]};
 const addLamp=(id:string)=>{const group=new T.Group(),l=new T.PointLight(0xffbe76,0,4.2,2);group.add(l);scene.add(group);sources.lampHandles=[...sources.lampHandles,{id,light:l}];return {group,l};};
 const material=new T.MeshStandardMaterial(),physical=new T.MeshPhysicalMaterial({clearcoat:.9,transmission:.11});
 let originalCalls=0,beforeCalls=0;material.onBeforeCompile=s=>{originalCalls++;s.fragmentShader='// source hook\n'+s.fragmentShader;};material.customProgramCacheKey=()=> 'TYPICAL_PRIOR';material.onBeforeRender=()=>{beforeCalls++;};
 const mesh=new T.Mesh(new T.BoxGeometry(1,1,1),material),physMesh=new T.Mesh(new T.BoxGeometry(),physical);
 const unlit=new T.MeshBasicMaterial(),unlitMesh=new T.Mesh(new T.BoxGeometry(),unlit);unlit.onBeforeCompile=s=>{s.fragmentShader='// unchanged baked unlit shader\n'+s.fragmentShader;};unlit.customProgramCacheKey=()=> 'BAKE-UNCHANGED';
 const reflectionMaterial=new T.ShaderMaterial({lights:false});scene.add(mesh,physMesh,unlitMesh,new T.Mesh(new T.PlaneGeometry(),reflectionMaterial));
 const notices:RuntimePointNotice[]=[];const session=createTypicalRuntimePointSession(n=>notices.push(n));
 const renderer={debug:{onShaderError:null},info:{programs:[]}} as unknown as T.WebGLRenderer;
 const all=()=>[...sources.pointLights,...sources.exteriorLights,...sources.lampHandles.map(x=>x.light),...sources.tvHandles.map(x=>x.bounceLight)];
 return {scene,cam,mirrorCam,sun,hemi,tv,sources,exterior,addLamp,material,physical,mesh,physMesh,unlit,reflectionMaterial,notices,session,renderer,all,originalCalls:()=>originalCalls,beforeCalls:()=>beforeCalls};
}

test('one directional real native source, zero active Orbit points, dynamic Walk/ceiling/night/TV without changing point shader key; actual shader callbacks chain and mirror cameras use layer1',()=>{
 const x=setup(),old=x.material.onBeforeCompile,oldKey=x.material.customProgramCacheKey,oldBefore=x.material.onBeforeRender,unlitCompile=x.unlit.onBeforeCompile,mirrorCompile=x.reflectionMaterial.onBeforeCompile;
 const ids=expectedTypicalRuntimeLightIds().lamps;
 const first=x.addLamp('tb_floor_lamp');
 const render=()=>{
  assert.ok(x.all().every(p=>p.layers.mask===0));assert.equal(x.sun.layers.mask,1);assert.equal(x.hemi.layers.mask,1);assert.equal(x.sun.castShadow,true);
  assert.equal(x.material.customProgramCacheKey(),'TYPICAL_PRIOR|BH-typical-runtime-points-v1');
  const shader={fragmentShader:'#include <lights_pars_begin>\n#include <lights_fragment_begin>',uniforms:{}} as any;
  x.material.onBeforeCompile(shader,x.renderer);assert.match(shader.fragmentShader,/source hook/);assert.match(shader.fragmentShader,/for \( int bhIndex = 0; bhIndex < bhPointCount; bhIndex \+\+ \)/);
  x.material.onBeforeRender(x.renderer,x.scene,x.cam,x.mesh.geometry,x.mesh,null as any);
  x.material.onBeforeRender(x.renderer,x.scene,x.mirrorCam,x.mesh.geometry,x.mesh,null as any);
  assert.equal(x.unlit.onBeforeCompile,unlitCompile);assert.equal(x.reflectionMaterial.onBeforeCompile,mirrorCompile);assert.equal(x.unlit.customProgramCacheKey(),'BAKE-UNCHANGED');
 };
 x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',render);
 assert.equal(x.notices[0].stats?.sourcePoints,8);assert.equal(x.notices[0].stats?.pointCount,0);assert.equal(x.notices[0].stats?.cameraCount,2);assert.equal(x.notices[0].stats?.patchedMaterials,2);
 const late=new T.MeshPhysicalMaterial({roughness:.43});x.scene.add(new T.Mesh(new T.BoxGeometry(),late));
 let pendant:ReturnType<typeof x.addLamp>|undefined;
 for(const id of ids.filter(i=>i!=='tb_floor_lamp')){const h=x.addLamp(id);if(id==='tb_dining_pendant'){pendant=h;h.group.visible=false;}}
 assert.ok(pendant); x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',render);
 assert.equal(x.notices[1].stats?.sourcePoints,13);assert.equal(x.notices[1].stats?.visiblePoints,12);assert.equal(x.notices[1].stats?.pointCount,0);assert.equal(x.notices[1].stats?.patchedMaterials,3);
 // Ceiling appears in Walk. Original Main circuit enables only pendant.
 pendant.group.visible=true;pendant.l.intensity=4.6;x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',render);
 assert.equal(x.notices[2].stats?.visiblePoints,13);assert.equal(x.notices[2].stats?.pointCount,1);
 // Night exterior and accent lamps + TV on, all 13 exact logical sources emit.
 x.exterior.forEach(l=>l.intensity=18);x.sources.lampHandles.forEach(h=>h.light.intensity=3.6);x.tv.intensity=2.2;x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',render);
 assert.equal(x.notices[3].stats?.pointCount,13);assert.equal(x.originalCalls(),4);assert.equal(x.beforeCalls(),8);assert.ok(x.all().every(p=>p.layers.mask===1));assert.equal(first.l.intensity,3.6);
 x.session.dispose();assert.equal(x.material.onBeforeCompile,old);assert.equal(x.material.customProgramCacheKey,oldKey);assert.equal(x.material.onBeforeRender,oldBefore);assert.ok(x.all().every(p=>p.layers.mask===1));
});

test('unexpected donor point/other native light/identity rejects before stock draw; wrong virtual camera or draw exception restores all hooks and masks',()=>{
 for(const issue of ['extra-point','sun-identity','ambient','point-shadow','lit-shader'] as const){
  const x=setup(),old=x.material.onBeforeCompile; x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{});
  if(issue==='extra-point')x.scene.add(new T.PointLight(0xffffff,1,3,2));
  if(issue==='sun-identity')x.sources.directionalLights=[new T.DirectionalLight()];
  if(issue==='ambient')x.scene.add(new T.AmbientLight());
  if(issue==='point-shadow')x.exterior[0].castShadow=true;
  if(issue==='lit-shader')x.scene.add(new T.Mesh(new T.BoxGeometry(),new T.ShaderMaterial({lights:true})));
  let drawn=false;x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{drawn=true;assert.ok(x.all().every(p=>p.layers.mask===1));assert.equal(x.material.onBeforeCompile,old);});
  assert.equal(drawn,true);assert.equal(x.notices[1].status,'rejected');assert.equal(x.session.enabled,false);
 }
 const x=setup(),old=x.material.onBeforeCompile;x.mirrorCam.layers.enable(2);
 assert.throws(()=>x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>x.material.onBeforeRender(x.renderer,x.scene,x.mirrorCam,x.mesh.geometry,x.mesh,null as any)),/camera layer/);
 assert.equal(x.notices[0].status,'failed');assert.ok(x.all().every(p=>p.layers.mask===1));assert.equal(x.renderer.debug.onShaderError,null);assert.equal(x.material.onBeforeCompile,old);
});

test('actual source GLB and every potential donor has no additional punctual light: exact desktop/mobile hashes',()=>{
 const root=process.env.TYPICAL_RUNTIME_ASSET_ROOT??'public';const glb=(file:string)=>{
  const raw=readFileSync(path.join(root,file.replace(/^\//,'')));const json=raw.subarray(0,4).toString()==='glTF'?JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString()):JSON.parse(raw.toString());return {json,sha:createHash('sha256').update(raw).digest('hex')};
 };
 const desktop=glb('twobed_v5.glb'),mobile=glb('twobed_v5_m.glb');assert.equal(desktop.sha,'d194ffc13e586ec1bd8e44d36a5b3bbeeb804c417a9b627ba4320a016ed93ac0');assert.equal(mobile.sha,'c54c7e11985aeb0806a284e3a7339a85800750c30863791a46b1d20b281a89e4');
 const urls=[...new Set(TWOBED_FURNISHING_PLACEMENTS.flatMap(p=>{const s=MASTER_ASSET_CATALOG[p.assetKey];return [s.url,...(s.alternateUrls??[])].filter((x):x is string=>!!x);} ))];assert.equal(urls.length,63);
 for(const [name,j] of [['desktop',desktop.json],['mobile',mobile.json],...urls.map(u=>[u,glb(u).json])]){
  assert.equal(j.extensions?.KHR_lights_punctual?.lights?.length??0,0,name);assert.ok((j.nodes??[]).every((n:any)=>!n.extensions?.KHR_lights_punctual),name);
 }
});

test('actual typical viewer keeps sole main render path, mirror renderer and stock readiness; opt-in readiness only after actual mounted-model draw returns',()=>{
 const viewer=readFileSync(new URL('../components/ThreeBarclayViewer.tsx',import.meta.url),'utf8'),loader=readFileSync(new URL('./barclayAssetLoader.ts',import.meta.url),'utf8');
 assert.match(viewer,/typicalRuntimePointRequested\(window.location.href/);assert.match(viewer,/runtimePointSession\.scope\(renderer,scene,camera,\{pointLights,exteriorLights:streetLights,lampHandles,tvHandles,directionalLights:\[sunLight\],hemisphereLights:\[hemi\]\},'render',\(\)=>renderer\.render\(scene,camera\),outputScope\)/);
 assert.match(viewer,/if\(modelMounted&&!firstModelDrawComplete\)\{[\s\S]*?setModelsReady\(true\)/);assert.match(viewer,/if\(!runtimePointSession\)\{setModelsReady\(true\);setLoadMsg\(''\);\}/);
 assert.match(viewer,/else renderer\.render\(scene, camera\);/);assert.match(viewer,/if\s*\(disposed\|\|runtimeRenderFailed\) return;/);assert.match(viewer,/runtimePointSession\?\.dispose\(\);\s*disposeMirrorReflectors\(scene\);/);
 assert.match(viewer,/renderer\.shadowMap\.type = THREE\.PCFShadowMap/);assert.match(viewer,/pmrem\.fromScene\(new RoomEnvironment\(\), 0\.04\)/);
 assert.match(loader,/textureWidth: 512,\s*textureHeight: 512/);assert.match(loader,/limitMirrorPasses\(reflector\)/);
 assert.equal([...viewer.matchAll(/renderer\.compileAsync\(|renderer\.compile\(/g)].length,0);
});


test('strict build and route composition: combined query requires exact transformed build, no stock/mobile/software or duplicate admission',()=>{
 const yes={...orbitCap,unifiedOutputBuild:true};const combined=orbit+'&typicalUnifiedOutput=1';
 assert.equal(typicalRuntimePointRequested(combined,orbitCap),false);assert.ok(typicalRuntimePointRequested(combined,yes));assert.ok(typicalRuntimePointRequested(orbit,yes));
 assert.ok(typicalRuntimePointRequested(walk+'&typicalUnifiedOutput=1',{...walkCap,unifiedOutputBuild:true}));
 for(const url of [combined+'&typicalUnifiedOutput=1',combined.replace('Output=1','Output=%31'),combined.replace('Output=1','Output=0'),combined.replace('&typicalRuntimePoints=1',''),combined.replace('127.0.0.1:5480','example.com')])assert.equal(typicalRuntimePointRequested(url,yes),false,url);
 assert.equal(typicalRuntimePointRequested(combined,{...yes,isMobile:true}),false);assert.equal(typicalRuntimePointRequested(combined,{...yes,isSoftwareGl:true}),false);
});

test('actual point scope approves only default-source hooks and native authored reflector identity; late assets included, changed hooks/spoof excluded, failures restore',()=>{
 const x=setup(),standard=new T.MeshStandardMaterial(),basic=new T.MeshBasicMaterial(),physical=new T.MeshPhysicalMaterial({transmission:.7});
 x.scene.add(new T.Mesh(new T.BoxGeometry(),standard),new T.Mesh(new T.BoxGeometry(),basic),new T.Mesh(new T.BoxGeometry(),physical));
 function mir(slotId:string){const slot=new T.Group();slot.userData.slotId=slotId;slot.name=`AssetSlot_${slotId}`;slot.userData.assetKey=slotId==='tb_bath_mirror'?'wall_mirror_bath':'wall_mirror_full';const m=new Reflector(new T.PlaneGeometry(),{textureWidth:512,textureHeight:512});m.name='MirrorReflectorPane';m.userData.isMirrorReflector=true;slot.add(m);x.scene.add(slot);return m;}
 const valid=mir('tb_bath_mirror'),unknown=mir('foreign_slot'),changed=mir('tb_hall_mirror');(changed.material as T.ShaderMaterial).fragmentShader+='\n// custom';
 const echo=(inputs:{materials:readonly T.Material[];reflectors:readonly T.Object3D[]},draw:()=>void)=>{assert.ok(inputs.materials.includes(standard));assert.ok(inputs.materials.includes(basic));assert.ok(inputs.materials.includes(physical));assert.ok(!inputs.materials.includes(x.material));assert.ok(!inputs.materials.includes(x.unlit));assert.deepEqual(inputs.reflectors,[valid]);assert.ok(x.all().every(p=>p.layers.mask===0));draw();};
 x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{},echo);
 const late=new T.MeshStandardMaterial();x.scene.add(new T.Mesh(new T.BoxGeometry(),late));x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{},(inputs,draw)=>{echo(inputs,()=>{assert.ok(inputs.materials.includes(late));draw();});});
 basic.onBeforeCompile=()=>{};x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{},(inputs,draw)=>{assert.ok(!inputs.materials.includes(basic));draw();});
 assert.throws(()=>x.session.scope(x.renderer,x.scene,x.cam,x.sources,'render',()=>{},()=>{throw Error('guard draw exception');}),/guard draw exception/);assert.ok(x.all().every(p=>p.layers.mask===1));assert.equal(standard.onBeforeCompile,T.Material.prototype.onBeforeCompile);
 for(const m of [valid,unknown,changed])m.dispose();
});


test('actual nested opt-in requires both explicit builds, combined URL, exact local desktop only',()=>{
 const yes={...orbitCap,unifiedOutputBuild:true,nestedOutputBuild:true},combined=orbit+'&typicalUnifiedOutput=1',nested=combined+'&typicalNestedOutput=1';
 assert.ok(typicalRuntimePointRequested(nested,yes));assert.ok(typicalRuntimePointRequested(combined,yes));assert.ok(typicalRuntimePointRequested(orbit,yes));
 assert.equal(typicalRuntimePointRequested(nested,{...yes,nestedOutputBuild:false}),false);assert.equal(typicalRuntimePointRequested(nested,{...yes,unifiedOutputBuild:false}),false);
 for(const u of [nested.replace('&typicalUnifiedOutput=1',''),nested+'&typicalNestedOutput=1',nested.replace('NestedOutput=1','NestedOutput=%31'),nested.replace('NestedOutput=1','NestedOutput=0'),nested.replace('127.0.0.1:5480','example.com')])assert.equal(typicalRuntimePointRequested(u,yes),false,u);
 assert.equal(typicalRuntimePointRequested(nested,{...yes,isMobile:true}),false);assert.equal(typicalRuntimePointRequested(nested,{...yes,isSoftwareGl:true}),false);
});


test('native opaque output only on exact three-option localhost opt-in with all build gates',()=>{
 const nested=orbit+'&typicalUnifiedOutput=1&typicalNestedOutput=1',opaque=nested+'&typicalOpaqueOutput=1',cap={...orbitCap,unifiedOutputBuild:true,nestedOutputBuild:true,opaqueOutputBuild:true};
 assert.equal(typicalRuntimePointRequested(opaque,cap),true);
 assert.equal(typicalRuntimePointRequested(nested,cap),true);
 for(const c of [{opaqueOutputBuild:false},{nestedOutputBuild:false},{unifiedOutputBuild:false},{isMobile:true},{isSoftwareGl:true}])assert.equal(typicalRuntimePointRequested(opaque,{...cap,...c}),false);
 for(const url of [orbit+'&typicalOpaqueOutput=1',opaque.replace('&typicalNestedOutput=1',''),opaque+'&typicalOpaqueOutput=1',opaque.replace('OpaqueOutput=1','OpaqueOutput=0'),opaque.replace('OpaqueOutput=1','OpaqueOutput=%31'),opaque.replace('127.0.0.1:5480','example.com'),opaque.replace('space=interior','space=lowergf')])assert.equal(typicalRuntimePointRequested(url,cap),false,url);
});
