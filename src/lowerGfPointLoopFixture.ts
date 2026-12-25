import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import {loadNormalizedMasterAsset,mountFurnishingSlot} from './three/barclayAssetLoader';
import {blueG13DonorSofa} from './three/g13BlueDonorSofa';
import {createProceduralPlasterTextures,createPlasterNormalTexture} from './three/lowerGfTextures';
import {MASTER_ASSET_CATALOG} from './data/furnishingManifest';
import {LOWER_GF_FURNITURE,northFacadeZ} from './data/lowerGfPlan';
import {limitMirrorPasses} from './three/mirrorPass';
import {captureShadowlessPointRows,patchShadowlessPointLoop} from './three/lowerGfRuntimePointLoopProof';
const W=512,H=384;
type PixelStats={max:number;mean:number;rmse:number;channels:number;changed:number;over1:number;over2:number};
type StateResult={name:string;visible:number;active:number;dispatch:number;poll:number;render:number;gpuReadback:number;programs:number;calls:number;triangles:number;mirrorCalls:number;cameraIds:number;pixels:Uint8Array;png:string};
const out=window as any;out.__result=null;
const log=(kind:string,data:unknown)=>{console.info('POINT_LOOP_FIXTURE',JSON.stringify({kind,data}));document.getElementById('status')!.textContent=kind;};
const scene=new T.Scene();scene.background=new T.Color(0x18181b);
scene.fog=new T.FogExp2(0x18181b,.011);scene.environmentIntensity=.3;
const clipPlane=new T.Plane(new T.Vector3(0,-1,0),20);
const disposables:{dispose():void}[]=[];
const track=<U extends {dispose():void}>(x:U):U=>{disposables.push(x);return x;};
const hemi=new T.HemisphereLight(0xffdcb8,0x8f7458,.42);scene.add(hemi);
const sun=new T.DirectionalLight(0xfff4e0,1.25);sun.position.set(-5,11,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-16;sun.shadow.camera.right=16;sun.shadow.camera.top=11;sun.shadow.camera.bottom=-11;sun.shadow.camera.near=1;sun.shadow.camera.far=54;sun.shadow.bias=-.0005;sun.shadow.normalBias=.02;sun.shadow.radius=2;scene.add(sun);
const fill=new T.DirectionalLight(0xe3efff,.28);fill.position.set(-4,7,-14);scene.add(fill);
const lights:T.PointLight[]=[];
const zeroGroup=new T.Group(),pendantGroup=new T.Group();pendantGroup.visible=false;scene.add(zeroGroup,pendantGroup);
function point(id:string,color:number,p:[number,number,number],range:number,decay:number,parent:T.Object3D=scene){const l=new T.PointLight(color,0,range,decay);l.name=id;l.position.set(...p);assertNoShadow(l);parent.add(l);lights.push(l);return l;}
function assertNoShadow(l:T.PointLight){if(l.castShadow)throw Error('Unexpected casting point');}
const sourceClusters=[[-6.2,2.22,-.1],[1.8,2.22,.1],[7.5,2.22,-.6]] as [number,number,number][];
sourceClusters.forEach((p,i)=>point('cluster'+i,0xffb060,p,11.5,1.35));
point('extTowpath',0xffa648,[-1,2.23,northFacadeZ(-1)-1.15],15.5,1.4);
point('extEast',0xffa648,[14.35+Math.sin(-Math.PI*.68)*.48,2.84,3.65+Math.cos(-Math.PI*.68)*.48],15.5,1.4);
// Exact source XZ values from audited manifest (rounded 4 decimals); representative
// Y positions for this small shade fixture, not a claim of full-room mounted pose.
// Native and patched see identical lights/scene. 12 visible dynamic sources plus
// three pendants; default all off, later all active stress case.
const sourceDynamic:[string,number,number,number,number][]=[
 ['g13_tv',-8.45,1.289,.35,3.2],['g13_bed1_w',-9.64,4.455,.35,4.2],['g13_bed1_e',-7.52,4.455,.35,4.2],['g13_bed2',-2.1929,-1.9844,.35,4.2],
 ['g12_tv',1.611,-.55,.35,3.2],['g12_bed2',.1883,-3.9316,.35,4.2],['g12_bed1',3.1376,-5.2343,.35,4.2],['g11_tv',4.7278,-1.9244,.35,3.2],['g11_bed',8.3333,-6.3424,.35,4.2],
 ['g13_floor',-9.72,-.8,.7,4.2],['g12_sconce',4.1765,.4956,1.32,4.2],['g11_floor',8.7,-3.05,.7,4.2],
 ['g13_pendant',-6.35,-.45,2.1,4.2],['g12_pendant',2.82,1.02,2.1,4.2],['g11_pendant',5.85,-.35,2.1,4.2]
];
sourceDynamic.forEach(([id,x,z,y,range])=>point(id,id.endsWith('_tv')?0xffcc88:0xffbe76,[x,y,z],range,2,id.endsWith('pendant')?pendantGroup:zeroGroup));
if(lights.length!==20)throw Error('Incorrect source count');
const camera=new T.PerspectiveCamera(48,W/H,.03,180);
const origin=new T.Vector3(-8.1,-.7,-1.1);
const cameraPos=[[-7.1,2.7,3.3],[-5.2,1.8,1.7]] as const;
const materialMeshes:T.Mesh[]=[];
function collect(o:T.Object3D){o.traverse(x=>{if(x instanceof T.Mesh&&!materialMeshes.includes(x)){materialMeshes.push(x);}});}
// Exact real donor with original Sofa_01 texture maps and actual release hook.
const spec=MASTER_ASSET_CATALOG.sofa_main;
const sofa=await loadNormalizedMasterAsset({url:spec.url!,alternateUrls:spec.alternateUrls,targetDimsM:spec.targetDimsM,fitMode:spec.fitMode,anchorMode:spec.anchorMode,yawOffsetRad:spec.yawOffsetRad,maxAnisotropy:4});
const sg=new T.Group();sg.name='AssetSlot_g13_sofa';sg.position.copy(origin);sg.add(sofa.group);scene.add(sg);
if(blueG13DonorSofa(sg,track)!==1)throw Error('Actual donor blue upholstery material not found');
sg.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;}});collect(sg);
// Actual procedural TV factory, exact clearcoat physical material, posed in tiny test composition.
const tv=mountFurnishingSlot({slotId:'fixture_tv',assetKey:'tv_display',parent:scene,position:[-6.65,-.1,-1.35],rotY:0,clipPlane});collect(tv);
if(!tv.getObjectByName('TV_ScreenMesh'))throw Error('Actual TV material not present');
const tvMat=tv.userData.tvScreenMat as T.MeshPhysicalMaterial;
const tvLed=tv.userData.tvLedMat as T.MeshStandardMaterial;
// Exact default type1 wall material and procedural map functions from buildLowerGfScene.
const plaster=createProceduralPlasterTextures(),normal=createPlasterNormalTexture();track(plaster.albedo);track(plaster.roughness);track(normal);
const wall=track(new T.MeshStandardMaterial({color:0xd8d2c8,map:plaster.albedo,roughnessMap:plaster.roughness,normalMap:normal,normalScale:new T.Vector2(.28,.28),roughness:1,metalness:0,clippingPlanes:[clipPlane],clipShadows:true}));
function mesh(geometry:T.BufferGeometry,mat:T.Material,pos:[number,number,number],rotX=0){track(geometry);const o=new T.Mesh(geometry,mat);o.position.set(...pos);o.rotation.x=rotX;o.castShadow=true;o.receiveShadow=true;scene.add(o);collect(o);return o;}
mesh(new T.BoxGeometry(4.8,3,.12),wall,[-7.9,.8,-2.3]);
mesh(new T.BoxGeometry(4.8,.14,4.5),wall,[-7.9,-.78,-.3]);
const mirror=new Reflector(track(new T.PlaneGeometry(.95,1.3)),{clipBias:.003,textureWidth:512,textureHeight:512,color:0xaab4be});
mirror.name='FixtureMirrorReflectorPane';mirror.position.set(-9.2,.6,-2.225);limitMirrorPasses(mirror);scene.add(mirror);
let mirrorCalls=0;const originalMirror=mirror.onBeforeRender;mirror.onBeforeRender=function(...args){mirrorCalls++;originalMirror.apply(this,args);};
const cams=new Set<string>();
for(const m of materialMeshes){const prior=m.onBeforeRender;m.onBeforeRender=function(...args){const drawCamera=args[2];if(drawCamera.layers.mask!==1)throw Error('Unexpected draw camera layers');cams.add(drawCamera.uuid);prior.apply(this,args);};}
const mats=[...new Set(materialMeshes.flatMap(m=>Array.isArray(m.material)?m.material:[m.material]))];
if(!mats.every(m=>m instanceof T.MeshStandardMaterial||m instanceof T.MeshBasicMaterial))throw Error('Unexpected fixture material');
log('materials',{materialNames:mats.map(m=>({name:m.name,type:m.type,map:!!(m as T.MeshStandardMaterial).map,clearcoat:(m as T.MeshPhysicalMaterial).clearcoat})),blueHook:mats.some(m=>m.customProgramCacheKey()==='bh-g13-blue-textile-v1'),tvClearcoat:tvMat.clearcoat,fixtureMeshCount:materialMeshes.length});
function state(name:'noon'|'mainOff'|'all20'|'reflectPose'){
 const active=name==='all20'||name==='reflectPose';pendantGroup.visible=active;
 lights.forEach((l,i)=>l.intensity=i<3?(name==='mainOff'?0:3.4):active?(i<5?6.5:l.name.endsWith('_tv')?1.75:3.8):0);
 // Actual TV screen shader is retained in both arms; turn on direct light sources
 // only here, not fake a different texture/channel between arm comparisons.
 sun.intensity=name==='mainOff'?1.25*.42:1.25;hemi.intensity=name==='mainOff'?.42*.24:.42;fill.intensity=name==='mainOff'?.28*.22:.28;
 scene.environmentIntensity=name==='mainOff'?.3*.24:.3;
 camera.position.fromArray(cameraPos[name==='reflectPose'?1:0]);camera.lookAt(-7.95,.35,-.8);camera.updateMatrixWorld(true);
}
function makeRenderer(){
 const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 r.setPixelRatio(1);r.setSize(W,H,false);r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.84;r.outputColorSpace=T.SRGBColorSpace;r.localClippingEnabled=true;
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
 const gl=r.getContext();const ext=gl.getExtension('WEBGL_debug_renderer_info');
 const gpu=String(gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER));if(/SwiftShader|Software|llvmpipe|Basic Render/i.test(gpu))throw Error('Actual GPU required: '+gpu);
 log('renderer',{gpu,fragmentUniformVectors:gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS),extension:!!gl.getExtension('KHR_parallel_shader_compile')});
 return r;
}
const uniforms={bhPointCount:{value:0},bhPointWorldRange:{value:new Float32Array(80)},bhPointColorDecay:{value:new Float32Array(80)}};
const hooks=mats.filter(m=>m instanceof T.MeshStandardMaterial).map(m=>({m,compile:m.onBeforeCompile,key:m.customProgramCacheKey,oldKey:m.customProgramCacheKey()}));
function attach(){
 for(const p of hooks){p.m.onBeforeCompile=function(shader,r){p.compile.call(this,shader,r);shader.fragmentShader=patchShadowlessPointLoop(shader.fragmentShader);Object.assign(shader.uniforms,uniforms);};p.m.customProgramCacheKey=()=>p.oldKey+'|LGFPointRuntimeFixtureV1';p.m.needsUpdate=true;}
}
function restore(){for(const p of hooks){p.m.onBeforeCompile=p.compile;p.m.customProgramCacheKey=p.key;p.m.needsUpdate=true;}for(const l of lights)l.layers.set(0);}
function compare(a:Uint8Array,b:Uint8Array):PixelStats{
 let max=0,sum=0,square=0,changed=0,over1=0,over2=0;
 if(a.length!==b.length)throw Error('Pixel size mismatch');
 for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);max=Math.max(max,d);sum+=d;square+=d*d;if(d)changed++;if(d>1)over1++;if(d>2)over2++;}
 return {max,mean:sum/a.length,rmse:Math.sqrt(square/a.length),channels:a.length,changed,over1,over2};
}
async function run(arm:'stock'|'patched'){
 const r=makeRenderer();const gl=r.getContext();document.getElementById('view')!.replaceChildren(r.domElement);
 const pmrem=new T.PMREMGenerator(r);const env=pmrem.fromScene(new RoomEnvironment(),.04);scene.environment=env.texture;pmrem.dispose();
 const results:StateResult[]=[];
 if(arm==='patched')attach();
 try {
  for(const name of ['noon','mainOff','all20','reflectPose'] as const){
   state(name);
   const rows=captureShadowlessPointRows(scene,camera);
   uniforms.bhPointCount.value=rows.count;uniforms.bhPointWorldRange.value.set(rows.worldRange);uniforms.bhPointColorDecay.value.set(rows.colorDecay);
   if(arm==='patched')for(const l of lights)l.layers.disableAll();
   log('start',{arm,name,count:rows.count,visible:rows.visibleSourceCount});
   const compileStart=performance.now();
   let compilePoll=0;
   const compilePromise=r.compileAsync(scene,camera);const dispatch=performance.now()-compileStart;
   await Promise.race([compilePromise,new Promise((_,reject)=>setTimeout(()=>reject(Error('Compile polling timeout 12s')),12000))]);
   compilePoll=performance.now()-compileStart-dispatch;
   mirrorCalls=0;cams.clear();
   const draw=performance.now();r.render(scene,camera);const drawReturn=performance.now();
   const pixels=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);const read=performance.now();
   const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('WebGL error '+error);
   const png=r.domElement.toDataURL('image/png');
   const record:StateResult={name,visible:rows.visibleSourceCount,active:rows.count,dispatch,poll:compilePoll,render:drawReturn-draw,gpuReadback:read-drawReturn,programs:r.info.programs?.length??0,calls:r.info.render.calls,triangles:r.info.render.triangles,mirrorCalls,cameraIds:cams.size,pixels,png};
   if(!mirrorCalls||cams.size<2)throw Error('Mirror camera pass not observed');
   const {pixels:_,png:__,...stats}=record;log('rendered',{arm,...stats});
   results.push(record);
   if(arm==='patched')for(const l of lights)l.layers.set(0);
  }
  return results;
 }finally{restore();env.dispose();r.dispose();r.forceContextLoss();}
}
try{
 const stock=await run('stock');
 const patched=await run('patched');
 const stats=stock.map((a,i)=>{const b=patched[i],{pixels:_,png:__,...as}=a,{pixels:___,png:____,...bs}=b;return {name:a.name,stock:as,patched:bs,diff:compare(a.pixels,b.pixels)};});
 out.__result={status:'completed',stats,images:stock.flatMap((a,i)=>[{name:'stock-'+a.name,png:a.png},{name:'patched-'+a.name,png:patched[i].png}])};
 log('completed',stats);
}catch(e){out.__result={status:'HOLD',error:String(e)};log('HOLD',String(e));}

