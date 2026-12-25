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
import {registerUnifiedOutputFixture} from 'virtual:bh-output-fixture-guard';
const W=512,H=384;
type PixelStats={max:number;mean:number;rmse:number;channels:number;changed:number;over1:number;over2:number};
type StateResult={name:string;visible:number;active:number;dispatch:number;poll:number;render:number;gpuReadback:number;programs:number;calls:number;triangles:number;mirrorCalls:number;cameraIds:number;pixels:Uint8Array;hdr:Uint16Array;png:string;keyStats:unknown;glTiming:unknown;hdrMax:number;hdrOver1:number};
const out=window as any;out.__result=null;
const log=(kind:string,data:unknown)=>{console.info('OUTPUT_FIXTURE',JSON.stringify({kind,data}));document.getElementById('status')!.textContent=kind;};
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
// Actual HDR/no-tone and transparent sided sentinels. Same source in both arms.
const noToneMat=track(new T.MeshBasicMaterial({color:new T.Color().setRGB(1.8,.22,.08,T.LinearSRGBColorSpace),toneMapped:false}));
const toneMat=track(new T.MeshBasicMaterial({color:new T.Color().setRGB(1.8,.22,.08,T.LinearSRGBColorSpace),toneMapped:true}));
const glass=track(new T.MeshPhysicalMaterial({color:0x99c5d6,transparent:true,opacity:.42,side:T.DoubleSide,depthWrite:false,roughness:.12,metalness:.08,clearcoat:.65}));
const noToneGlass=track(new T.MeshBasicMaterial({color:new T.Color().setRGB(.1,1.6,.22,T.LinearSRGBColorSpace),transparent:true,opacity:.55,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
mesh(new T.BoxGeometry(.36,.36,.08),noToneMat,[-8.7,.4,-.6]);
mesh(new T.BoxGeometry(.36,.36,.08),toneMat,[-8.15,.4,-.6]);
mesh(new T.PlaneGeometry(.42,.52),glass,[-7.45,.52,-.25]);
mesh(new T.PlaneGeometry(.32,.38),noToneGlass,[-6.95,.45,-.18]);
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

type ProgramRecord={id:number;cacheKey:string;bhRuntimeOutput:boolean};
type DrawRecord={program:ProgramRecord;materialId:number;side:number;geometryId:number;group:number|null;materialType:string;toneMapped:boolean};
function instrument(r:T.WebGLRenderer){
 const gl=r.getContext(),target=mirror.getRenderTarget();
 const timing:Record<string,{calls:number;ms:number;max:number}>={},screen=new Map<string,DrawRecord>(),reflected=new Map<string,DrawRecord>();
 const mirrorPasses:{duration:number;newKeys:string[];before:number;after:number}[]=[];
 const oldRender=r.render,oldDirect=r.renderBufferDirect;
  const targetClass=()=>r.getRenderTarget()===target?'mirror':r.getRenderTarget()===null?'screen':'other';
 const methods=['getProgramInfoLog','linkProgram','compileShader'] as const;
 const priorMethods=new Map<string,Function>();
 for(const n of methods){
  const old=gl[n] as Function;priorMethods.set(n,old);
  (gl as any)[n]=function(...args:unknown[]){
   const k=targetClass()+'.'+n,b=performance.now();try{return old.apply(this,args);}finally{const ms=performance.now()-b,x=timing[k]??(timing[k]={calls:0,ms:0,max:0});x.calls++;x.ms+=ms;x.max=Math.max(x.max,ms);}
  };
 }
 r.render=function(s,c){
  const isMirror=r.getRenderTarget()===target;
  const before=isMirror?new Set((r.info.programs??[]).map(p=>p.id)):null,b=performance.now();
  try{return oldRender.call(r,s,c);}finally{if(isMirror){
   const ps=r.info.programs as unknown as ProgramRecord[]??[];
   mirrorPasses.push({duration:performance.now()-b,newKeys:ps.filter(p=>!before!.has(p.id)).map(p=>p.cacheKey),before:before!.size,after:ps.length});
  }}
 };
 r.renderBufferDirect=function(c,s,g,m,o,grp){
  const result=oldDirect.call(r,c,s,g,m,o,grp);
  const kind=targetClass();
  if(kind!=='other'){
   const p=(r.properties.get(m) as {currentProgram?:ProgramRecord}).currentProgram;
   if(p){
    const row={program:{id:p.id,cacheKey:p.cacheKey,bhRuntimeOutput:p.bhRuntimeOutput},materialId:m.id,side:m.side,geometryId:g.id,group:grp?.materialIndex??null,materialType:m.type,toneMapped:m.toneMapped};
    const key=[m.id,m.side,g.id,grp?.materialIndex??''].join('/');
    (kind==='mirror'?reflected:screen).set(key,row);
   }
  }
  return result;
 };
 return {
  reset(){for(const k of Object.keys(timing))delete timing[k];screen.clear();reflected.clear();mirrorPasses.length=0;},
  summary(){const paired=[...reflected].filter(([k])=>screen.has(k)).map(([k,b])=>({key:k,screen:screen.get(k),mirror:b}));
   return {screenKeys:[...new Set([...screen.values()].map(x=>x.program.cacheKey))],mirrorKeys:[...new Set([...reflected.values()].map(x=>x.program.cacheKey))],paired,mirrorPasses:[...mirrorPasses],screenRows:[...screen.values()],mirrorRows:[...reflected.values()]};},
  timing:()=>JSON.parse(JSON.stringify(timing)),
  restore(){r.render=oldRender;r.renderBufferDirect=oldDirect;for(const [n,old] of priorMethods)(gl as any)[n]=old;},
 };
}
function readLinearMirror(r:T.WebGLRenderer){
 const gl=r.getContext() as WebGL2RenderingContext,rt=mirror.getRenderTarget();
 const props=r.properties.get(rt) as {__webglFramebuffer?:WebGLFramebuffer};
 const fb=props.__webglFramebuffer;
 if(!fb||Array.isArray(fb))throw Error('Resolved mirror framebuffer missing');
 const old=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING) as WebGLFramebuffer|null;
 const hdr=new Uint16Array(rt.width*rt.height*4);
 try{
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb);
  if(gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Incomplete mirror framebuffer');
  const format=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT),type=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE);
  if(format!==gl.RGBA)throw Error('Unsupported HDR read format '+format);
  if(type===gl.HALF_FLOAT){
   gl.readPixels(0,0,rt.width,rt.height,gl.RGBA,gl.HALF_FLOAT,hdr);
  }else if(type===gl.FLOAT){
   const raw=new Float32Array(hdr.length);gl.readPixels(0,0,rt.width,rt.height,gl.RGBA,gl.FLOAT,raw);
   for(let i=0;i<raw.length;i++){if(!Number.isFinite(raw[i]))throw Error('Nonfinite HDR pixel');hdr[i]=T.DataUtils.toHalfFloat(raw[i]);}
  }else throw Error('Unsupported HDR read type '+type);
  if(gl.getError()!==gl.NO_ERROR)throw Error('HDR read error');
 }finally{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,old);}
 let max=0,over1=0;
 for(let i=0;i<hdr.length;i++){const v=T.DataUtils.fromHalfFloat(hdr[i]);if(!Number.isFinite(v))throw Error('Nonfinite half-float read');if(i%4!==3){max=Math.max(max,v);if(v>1)over1++;}}
 return {hdr,max,over1};
}
function compareHDR(a:Uint16Array,b:Uint16Array){
 if(a.length!==b.length)throw Error('HDR size mismatch');let changed=0,max=0,over1=0,rmse=0,maxAbs=0;
 for(let i=0;i<a.length;i++){
  const av=T.DataUtils.fromHalfFloat(a[i]),bv=T.DataUtils.fromHalfFloat(b[i]);
  const delta=Math.abs(av-bv),bit=Math.abs(a[i]-b[i]);
  if(bit)changed++;if(bit>1)over1++;max=Math.max(max,bit);maxAbs=Math.max(maxAbs,delta);rmse+=delta*delta;
 }
 return {channels:a.length,changed,maxHalfULP:max,over1,maxAbs,rmse:Math.sqrt(rmse/a.length)};
}
function fallbackProbe(r:T.WebGLRenderer){
 // Real unsupported offscreen target: same registered no-tone material, but
 // target is not an actual registered mirror. Must use stock program.
 const temp=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,samples:0});
 const ss=new T.Scene(),cc=new T.OrthographicCamera(-1,1,1,-1,.1,10);
 cc.position.z=2;const gg=new T.PlaneGeometry(1,1),m=new T.Mesh(gg,noToneMat);ss.add(m);
 try{r.setRenderTarget(temp);r.render(ss,cc);
  const p=(r.properties.get(noToneMat) as {currentProgram?:ProgramRecord}).currentProgram;if(!p)throw Error('Missing fallback program');
  return {key:p.cacheKey,unified:p.bhRuntimeOutput};
 }finally{r.setRenderTarget(null);temp.dispose();gg.dispose();}
}
async function run(arm:'stock'|'unified'){
 const r=makeRenderer(),gl=r.getContext();document.getElementById('view')!.replaceChildren(r.domElement);
 const pmrem=new T.PMREMGenerator(r);const env=pmrem.fromScene(new RoomEnvironment(),.04);scene.environment=env.texture;pmrem.dispose();
 const unregister=arm==='unified'?registerUnifiedOutputFixture(r,mats,[mirror]):()=>{};
 const monitor=instrument(r),results:StateResult[]=[];attach();
 let fallback:{key:string;unified:boolean}|null=null;
 try {
  for(const name of ['noon','mainOff','all20','reflectPose'] as const){
   state(name);monitor.reset();
   const rows=captureShadowlessPointRows(scene,camera);
   uniforms.bhPointCount.value=rows.count;uniforms.bhPointWorldRange.value.set(rows.worldRange);uniforms.bhPointColorDecay.value.set(rows.colorDecay);
   for(const l of lights)l.layers.disableAll();
   log('start',{arm,name,count:rows.count,visible:rows.visibleSourceCount});
   const compileStart=performance.now();
   const compilePromise=r.compileAsync(scene,camera),dispatch=performance.now()-compileStart;
   await Promise.race([compilePromise,new Promise((_,reject)=>setTimeout(()=>reject(Error('Compile polling timeout 12s')),12000))]);
   const compilePoll=performance.now()-compileStart-dispatch;
   mirrorCalls=0;cams.clear();
   const draw=performance.now();r.render(scene,camera);const drawReturn=performance.now();
   const pixels=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
   if(gl.getError()!==gl.NO_ERROR)throw Error('Screen WebGL read error');
   const {hdr,max,over1}=readLinearMirror(r),read=performance.now();
   const png=r.domElement.toDataURL('image/png');
   const record:StateResult={name,visible:rows.visibleSourceCount,active:rows.count,dispatch,poll:compilePoll,render:drawReturn-draw,gpuReadback:read-drawReturn,programs:r.info.programs?.length??0,calls:r.info.render.calls,triangles:r.info.render.triangles,mirrorCalls,cameraIds:cams.size,pixels,hdr,png,keyStats:monitor.summary(),glTiming:monitor.timing(),hdrMax:max,hdrOver1:over1};
   if(!mirrorCalls||cams.size<2||over1===0)throw Error('Actual mirror camera/HDR range not observed');
   const {pixels:_,hdr:__,png:___,keyStats:ks,glTiming:gt,...stats}=record;log('rendered',{arm,...stats,keyCount:(ks as any).mirrorKeys.length,mirrorPasses:(ks as any).mirrorPasses.map((p:any)=>({duration:p.duration,newKeys:p.newKeys.length})),glTiming:gt});
   results.push(record);for(const l of lights)l.layers.set(0);
  }
  fallback=fallbackProbe(r);if(fallback.unified)throw Error('Unregistered target was unified');
  return {results,fallback};
 }finally{restore();unregister();monitor.restore();env.dispose();r.dispose();r.forceContextLoss();}
}
try{
 const fingerprint=()=>JSON.stringify(mats.map(m=>{const x=m as T.MeshPhysicalMaterial;return {id:m.id,type:m.type,toneMapped:m.toneMapped,side:m.side,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite,color:x.color?.toArray(),roughness:x.roughness,metalness:x.metalness,clearcoat:x.clearcoat,clearcoatRoughness:x.clearcoatRoughness,map:x.map?.uuid,roughnessMap:x.roughnessMap?.uuid,normalMap:x.normalMap?.uuid};}));
 const stateBefore=fingerprint(),a=await run('stock'),stateMiddle=fingerprint(),b=await run('unified'),stateAfter=fingerprint(),stock=a.results,unified=b.results;
 const stats=stock.map((x,i)=>{const y=unified[i],{pixels:_,hdr:__,png:___,...as}=x,{pixels:____,hdr:_____,png:______,...bs}=y;
  const pair=(y.keyStats as any).paired,screenRows=(y.keyStats as any).screenRows,mirrorRows=(y.keyStats as any).mirrorRows;
  if(!screenRows.some((p:any)=>p.toneMapped===false)||!mirrorRows.some((p:any)=>p.toneMapped===false)||!mirrorRows.some((p:any)=>p.materialType==='MeshPhysicalMaterial'&&p.side===T.BackSide)||!mirrorRows.some((p:any)=>p.materialType==='MeshPhysicalMaterial'&&p.side===T.FrontSide))throw Error('Required no-tone/transparent mirror coverage missing: '+x.name);
  if(mirrorRows.some((p:any)=>!p.program.bhRuntimeOutput))throw Error('Unapproved reflected program path: '+x.name);
  if(!pair.length||pair.some((p:any)=>!p.screen.program.bhRuntimeOutput||!p.mirror.program.bhRuntimeOutput||p.screen.program.id!==p.mirror.program.id||p.screen.program.cacheKey!==p.mirror.program.cacheKey))throw Error('Actual program key mismatch: '+x.name);
  return {name:x.name,stock:as,unified:bs,diff:compare(x.pixels,y.pixels),hdrDiff:compareHDR(x.hdr,y.hdr)};
 });
 const fallback=a.fallback.key===b.fallback.key&&!a.fallback.unified&&!b.fallback.unified;
 const materialStateIdentical=stateBefore===stateMiddle&&stateMiddle===stateAfter;
 const pass=fallback&&materialStateIdentical&&stats.every(s=>s.diff.over1===0&&s.hdrDiff.over1===0&&(s.unified.keyStats as any).mirrorPasses.every((p:any)=>p.newKeys.length===0));
 out.__result={status:pass?'completed':'HOLD',materialStateIdentical,stats,fallback:{sameKey:fallback,stock:a.fallback,unified:b.fallback},
 images:stock.flatMap((x,i)=>[{name:'stock-'+x.name,png:x.png},{name:'unified-'+x.name,png:unified[i].png}])};
 log(pass?'completed':'HOLD',stats.map(x=>({name:x.name,diff:x.diff,hdrDiff:x.hdrDiff,stockMirror:(x.stock.keyStats as any).mirrorPasses.map((p:any)=>({duration:p.duration,newKeys:p.newKeys.length})),unifiedMirror:(x.unified.keyStats as any).mirrorPasses.map((p:any)=>({duration:p.duration,newKeys:p.newKeys.length})),pairs:(x.unified.keyStats as any).paired.length})));
}catch(e){out.__result={status:'HOLD',error:String(e)};log('HOLD',String(e));}
