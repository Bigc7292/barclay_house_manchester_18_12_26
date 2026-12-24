/** Private dev-only float diagnostics. No light or render asset is changed permanently. */
import * as THREE from 'three';
import {exactPilotCamera,preflightIndirectShader,verifyPilotReceiver} from './localG13IndirectPilot';

const HASHES={standard:'f757cebeec471546ef68663cc8c3b60f2676354318c6854f0c3fcb851b246896',lambert:'9cb3e3785885f5f38f3ff0b872196ce8779c15dcfca5b02bd6b3fcefd0b96c12',aomap:'ca92407cb068cad5b278379564d9174da0f5426a700b55d8b6597bc16960fd6b',lambertLight:'ce597f203257293ad36bcbb53ca2ee14b157c444181472216cdd738c4d89c95d'};
export const LINEAR_PROBE_POINTS=[[387,280],[456,86],[943,115],[759,345]] as const;
const W=1280,H=668,MARK=.37109375,SENTINEL=[1.25,2.5,4];
const PARTS=['directDiffuse','indirectDiffuse','directSpecular','indirectSpecular','emissive','sum'] as const;
type RGB=[number,number,number];
const near=(a:number,b:number,tol=1e-5)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tol*Math.max(1,Math.abs(a),Math.abs(b));

export function g13LinearLightProbeRequested(search:string,host:string,dev:boolean){
  if(!dev||!['localhost','127.0.0.1','[::1]'].includes(host))return false;
  const q=new URLSearchParams(search),literal=search.replace(/^\?/,'').split('&');
  for(const [k,v] of Object.entries({space:'lowergf',unit:'g13',preset:'g13_kitchen',tod:'noon',walk:'1',model:'project',g13GroundingReview:'1',g13CanonicalExport:'1',g13LinearLightProbe:'1'}))if(q.getAll(k).length!==1||q.get(k)!==v||!literal.includes(k+'='+v))return false;
  return !q.has('g13IndirectPilot')&&!q.has('sun')&&!q.has('cut');
}

async function digest(s:string){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');}
export async function preflightLinearProbeShader(){
  await preflightIndirectShader();
  const actual={standard:THREE.ShaderLib.standard.fragmentShader,lambert:THREE.ShaderLib.lambert.fragmentShader,aomap:THREE.ShaderChunk.aomap_fragment,lambertLight:THREE.ShaderChunk.lights_lambert_pars_fragment};
  for(const k of Object.keys(HASHES) as (keyof typeof HASHES)[])if(await digest(actual[k])!==HASHES[k])throw Error(`Linear probe shader ${k} differs`);
}

/** Early return after lighting/AO, before display, fog, transmission or output conversions. */
export function patchLinearProbeShader(source:string,lambert=false){
  const marker='#include <aomap_fragment>',main='void main() {';
  if(source.split(marker).length!==2||source.split(main).length!==2)throw Error('Linear probe shader marker mismatch');
  const fields=lambert?`vec3 bhProbeRgb = reflectedLight.directDiffuse;`:`vec3 bhProbeRgb = reflectedLight.directDiffuse;
    if (bhLinearProbeMode == 1) bhProbeRgb = reflectedLight.indirectDiffuse;
    if (bhLinearProbeMode == 2) bhProbeRgb = reflectedLight.directSpecular;
    if (bhLinearProbeMode == 3) bhProbeRgb = reflectedLight.indirectSpecular;
    if (bhLinearProbeMode == 4) bhProbeRgb = totalEmissiveRadiance;
    if (bhLinearProbeMode == 5) bhProbeRgb = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;`;
  return source.replace(main,`uniform int bhLinearProbeMode;\n${main}`).replace(marker,`${marker}\n${fields}\n    if (bhLinearProbeMode == 6) bhProbeRgb = vec3(1.25,2.5,4.0);\n    gl_FragColor = vec4(bhProbeRgb, ${MARK}); return;`);
}

export function decodeLinearPatch(data:Float32Array,expectedSentinel=false):RGB{
  if(data.length!==36)throw Error('Expected 3x3 RGBA32F patch');
  const sum:RGB=[0,0,0];
  for(let i=0;i<9;i++){
    if(!near(data[i*4+3],MARK,1e-7))throw Error('Probe pixels not all verified receiver');
    for(let c=0;c<3;c++){const v=data[i*4+c];if(!Number.isFinite(v)||v<0||(expectedSentinel&&!near(v,SENTINEL[c],1e-7)))throw Error('Invalid raw linear float/sentinel');sum[c]+=v/9;}
  }
  return sum;
}

export function verifyLinearSum(parts:readonly RGB[],total:RGB){
  if(parts.length!==5||total.some((v,c)=>!near(v,parts.reduce((s,p)=>s+p[c],0))))throw Error('Linear lighting components do not sum');
}

type Options={root:THREE.Group;scene:THREE.Scene;camera:THREE.PerspectiveCamera;target:THREE.Vector3;renderer:THREE.WebGLRenderer;sun:THREE.DirectionalLight;fill:THREE.DirectionalLight;hemi:THREE.HemisphereLight;points:THREE.PointLight[];stillValid:()=>boolean};
/** All temporary renderer/light/material changes occur in a synchronous try/finally. */
export async function measureG13LinearLight(opts:Options){
  const {root,scene,camera,target,renderer,sun,fill,hemi,points,stillValid}=opts;
  const valid=()=>stillValid()&&g13LinearLightProbeRequested(location.search,location.hostname,Boolean(import.meta.env.DEV))&&exactPilotCamera(camera,target);
  if(!valid())throw Error('Outside exact G13 linear probe state');
  await preflightLinearProbeShader();
  const candidates:THREE.Object3D[]=[];root.traverse(o=>{if(o.name==='Wall_g13_bed2_west')candidates.push(o);});
  const mesh=candidates[0]?.children[0] as THREE.Mesh;
  if(candidates.length!==1||!mesh?.isMesh)throw Error('Canonical receiver absent');
  const {pbr,source,hashes}=await verifyPilotReceiver(mesh);
  const size=renderer.getDrawingBufferSize(new THREE.Vector2());
  if(size.x!==W||size.y!==H||renderer.getRenderTarget()!==null||renderer.toneMapping!==THREE.ACESFilmicToneMapping||!near(renderer.toneMappingExposure,.84)||renderer.outputColorSpace!==THREE.SRGBColorSpace||!renderer.extensions.has('EXT_color_buffer_float'))throw Error('Exact drawing buffer/linear float support absent');
  if(!sun.shadow.map||!renderer.shadowMap.enabled||!sun.castShadow||!near(sun.intensity,1.25)||!near(fill.intensity,.28)||!near(hemi.intensity,.42)||!near(scene.environmentIntensity,.3))throw Error('Expected settled source lighting unavailable');
  const cluster=points.filter(p=>p.position.distanceTo(new THREE.Vector3(-6.2,2.22,-.1))<1e-8);if(cluster.length!==1||!near(cluster[0].intensity,3.4))throw Error('Exact G13 cluster missing');
  if(!valid()||mesh.material!==pbr||mesh.geometry!==source)throw Error('Viewer changed before probe');
  // Rays verify the exact intended face at every individual patch pixel; opaque foreground is additionally detected by alpha marker.
  const ray=new THREE.Raycaster();ray.layers.mask=camera.layers.mask;const hits:number[][]=[];
  for(const [x,y] of LINEAR_PROBE_POINTS){const faces:number[]=[];for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    ray.setFromCamera(new THREE.Vector2(2*(x+dx+.5)/W-1,1-2*(y+dy+.5)/H),camera);
    const hit=ray.intersectObject(mesh,false)[0];if(!hit||![8,9].includes(hit.faceIndex??-1))throw Error('Probe ray missed verified kitchen face');faces.push(hit.faceIndex!);
  }hits.push(faces);}
  const sunDir=sun.getWorldPosition(new THREE.Vector3()).sub(sun.target.getWorldPosition(new THREE.Vector3())).normalize();
  if(!near(sunDir.x,.041235971,1e-6)||!near(sunDir.y,.86528101,1e-6)||!near(sunDir.z,.4995882,1e-6))throw Error('Exact source solar direction changed');
  const rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.FloatType,format:THREE.RGBAFormat,depthBuffer:true,stencilBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});rt.texture.colorSpace=THREE.NoColorSpace;rt.samples=0;
  const cardRT=new THREE.WebGLRenderTarget(16,16,{type:THREE.FloatType,format:THREE.RGBAFormat,depthBuffer:true,stencilBuffer:false,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});cardRT.texture.colorSpace=THREE.NoColorSpace;
  const capture=pbr.clone(),mode={value:6},cardMat=new THREE.MeshLambertMaterial({color:0xffffff}),cardGeo=new THREE.PlaneGeometry(2,2),cardScene=new THREE.Scene(),card=new THREE.Mesh(cardGeo,cardMat),cardSun=new THREE.DirectionalLight(sun.color,sun.intensity),cardCamera=new THREE.OrthographicCamera(-1,1,1,-1,.01,10);
  let compiled=false,cardCompiled=false,compileError=false;
  capture.onBeforeCompile=s=>{s.uniforms.bhLinearProbeMode=mode;s.fragmentShader=patchLinearProbeShader(s.fragmentShader);compiled=true;};capture.customProgramCacheKey=()=> 'BH_G13_LINEAR_LIGHT_PROBE_R187';
  cardMat.onBeforeCompile=s=>{s.uniforms.bhLinearProbeMode=mode;s.fragmentShader=patchLinearProbeShader(s.fragmentShader,true);cardCompiled=true;};cardMat.customProgramCacheKey=()=> 'BH_G13_LAMBERT_CARD_R187';
  cardSun.position.copy(sunDir);cardScene.add(card,cardSun);
  const old={target:renderer.getRenderTarget(),viewport:renderer.getViewport(new THREE.Vector4()),scissor:renderer.getScissor(new THREE.Vector4()),scissorTest:renderer.getScissorTest(),autoClear:renderer.autoClear,shadowAuto:renderer.shadowMap.autoUpdate,shadowNeeds:renderer.shadowMap.needsUpdate,check:renderer.debug.checkShaderErrors,error:renderer.debug.onShaderError};
  const patch=new Float32Array(36);
  const read=(t:THREE.WebGLRenderTarget,x:number,y:number,sentinel=false)=>{renderer.readRenderTargetPixels(t,x-1,t.height-1-y-1,3,3,patch);return decodeLinearPatch(patch,sentinel);};
  const wallPass=(m:number)=>{mode.value=m;renderer.setRenderTarget(rt);renderer.render(scene,camera);if(compileError||!compiled)throw Error('Linear receiver shader not verified');return LINEAR_PROBE_POINTS.map(([x,y])=>read(rt,x,y,m===6));};
  const withIntensity=(light:THREE.Light,fn:()=>RGB[])=>{const i=light.intensity;try{light.intensity=0;return fn();}finally{light.intensity=i;}};
  const subtract=(a:RGB[],b:RGB[])=>a.map((p,i)=>p.map((v,c)=>v-b[i][c]) as RGB);
  const cardPass=(n:THREE.Vector3,m:number)=>{card.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),n);cardCamera.position.copy(n).multiplyScalar(3);cardCamera.up.set(0,0,1);if(Math.abs(n.z)>.99)cardCamera.up.set(0,1,0);cardCamera.lookAt(0,0,0);cardCamera.updateMatrixWorld(true);mode.value=m;renderer.setRenderTarget(cardRT);renderer.render(cardScene,cardCamera);if(!cardCompiled||compileError)throw Error('White Lambert card shader not verified');return read(cardRT,8,8,m===6);};
  try{
    mesh.material=capture;renderer.autoClear=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;renderer.debug.checkShaderErrors=true;renderer.debug.onShaderError=(...args)=>{compileError=true;old.error?.(...args);};
    wallPass(6);const values=PARTS.map((_,i)=>wallPass(i));for(let i=0;i<4;i++)verifyLinearSum(values.slice(0,5).map(p=>p[i]),values[5][i]);
    const direct=values[0],indirect=values[1];const solar=subtract(direct,withIntensity(sun,()=>wallPass(0))),fillOnly=subtract(direct,withIntensity(fill,()=>wallPass(0))),clusterOnly=subtract(direct,withIntensity(cluster[0],()=>wallPass(0))),hemiOnly=subtract(indirect,withIntensity(hemi,()=>wallPass(1)));
    const envIntensity=scene.environmentIntensity;let envOnly:RGB[];try{scene.environmentIntensity=0;envOnly=subtract(indirect,wallPass(1));}finally{scene.environmentIntensity=envIntensity;}
    const directRestored=wallPass(0);if(direct.some((p,i)=>p.some((v,c)=>!near(v,directRestored[i][c]))))throw Error('Source direct diffuse failed restore');
    cardPass(sunDir,6);const facing=cardPass(sunDir,0),horizontal=cardPass(new THREE.Vector3(0,1,0),0),opposite=cardPass(sunDir.clone().negate(),0);
    const expected=sun.color.toArray().map(c=>c*sun.intensity/Math.PI);
    if(facing.some((v,c)=>!near(v,expected[c],1e-4))||horizontal.some((v,c)=>!near(v,expected[c]*sunDir.y,1e-4))||opposite.some(v=>!near(v,0)))throw Error('White Lambert solar card failed analytic check');
    if(!valid()||compileError)throw Error('Viewer/GL changed during probe');
    return {status:'PASS_LINEAR_MEASUREMENT',hashes,viewport:[W,H],samples:LINEAR_PROBE_POINTS,faces:hits,pointSpace:'drawing-buffer top-left, separate from screenshot viewport',parts:Object.fromEntries(PARTS.map((p,i)=>[p,values[i]])),contributions:{solar,fill:fillOnly,cluster:clusterOnly,hemisphere:hemiOnly,environment:envOnly,remainingDirect:direct.map((p,i)=>p.map((v,c)=>v-solar[i][c]-fillOnly[i][c]-clusterOnly[i][c]))},whiteLambert:{facing,horizontal,opposite,expected,solarIrradiance:facing.map(v=>v*Math.PI),direction:sunDir.toArray()},sourceRestored:true,units:'scene-linear reflected radiance before ACES/exposure/sRGB; no photo lux claim'};
  }finally{
    mesh.material=pbr;renderer.setRenderTarget(old.target);renderer.setViewport(old.viewport);renderer.setScissor(old.scissor);renderer.setScissorTest(old.scissorTest);renderer.autoClear=old.autoClear;renderer.shadowMap.autoUpdate=old.shadowAuto;renderer.shadowMap.needsUpdate=old.shadowNeeds;renderer.debug.checkShaderErrors=old.check;renderer.debug.onShaderError=old.error;capture.dispose();cardMat.dispose();cardGeo.dispose();rt.dispose();cardRT.dispose();
  }
}
