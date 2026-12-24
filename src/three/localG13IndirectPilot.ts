/** LOCAL ONLY: calibrated single-face G13 pilot; never import in a production route. */
import * as THREE from 'three';
import { EXRLoader } from 'three/examples/jsm/loaders/EXRLoader.js';

const EXPECTED={
  exr:'204207f6f9e755bfcc114863952545d5234d343abd1ef32ee62c69ee1436de77',
  mapping:'81eadbf7a1d2348b1fb5670523608c8085249b12270f5af8955bd0e9f4ca7984',
  calibration:'967b9c42e93ee81843b19a0a996081649459614531928c5ec7b7968b3f9f147c',
  position:'f798012bf72ddbbf3282a2e24e7d77f006259ab0ba2f811c0d00d506b18bf2db',
  uv:'9acbda3fe508de1f96b8f061ef5888cfba15a3e6ae752467e73665e4dfe3182a',
  index:'7d2c65fffb490f18b89d5d949a36ac6fe37f052789bdc3ad49759abb3ecd0898',
  normal:'cf38d80691f04d52b9686807b830aec77584c7ecdc0ceed56144923548dd5593',
  sourceGlb:'1891c709ff16faebc706c9054bb473756f192bdd95392a4c31f2f4a71b6aa19d',
  path:'root/30:Wall_g13_bed2_west/0:',
} as const;
const SHADER_HASHES={lights_fragment_begin:'c34bf35489252822c058e022b223c1022cb6adf547fe2bbe9e00280f3452bf03',lights_fragment_maps:'b36fa0d94fd78dc37aa26e74a7beafeeac8a3536cb4b317391ebbf2d12a41d32',lights_fragment_end:'d7eb4352d64407d165bcaa3145e183ac579612ee8d90fe113cdfde617b0cd365',lights_physical_pars_fragment:'9c3e84ee0f9f712eb7ef48955ba20d3bc1ef1e766cab0b7ec520ddb3aab2d3ad',common:'dc3c6539c5a37424ce7121af933d456a7bb254bd56e8b7c36da8198b24a697c0',uv_vertex:'110a8073a1751c8eb4735983541a092b1f9b93bf099d14c78f172969a7efc500'} as const;
const SOURCE_WORLD=[0.15475946063198387,0,0.9879521796852808,0,0,1,0,0,-0.9879521796852808,0,0.15475946063198387,0,-4.4350000000000005,0.8750000000000002,-1.4608944249999998,1];
const CAMERA_WORLD=[0.4257970363298793,2.7755575615628914e-17,0.9048187022009941,0,0.29582780152272115,0.9450426600680594,-0.13921308306951574,0,-0.8550922732073567,0.32694704563810695,0.4023963638622853,0,-6.410184546414714,0.8500000000000001,-0.3952072722754292,1];
const CAMERA_PROJ=[0.7453147410185411,0,0,0,0,1.4281480067421146,0,0,0,0,-1.0003333888981496,-1,0,0,-0.060010001666944486,0];
const CAMERA_TARGET=[-4.7,0.20000000000000004,-1.2];
const near=(a: ArrayLike<number>,b:ArrayLike<number>,tol=1e-7)=>a.length===b.length&&Array.from(a).every((v,i)=>Number.isFinite(v)&&Math.abs(v-b[i])<=tol);

/** Exact explicit private test route; no encoded, repeated or malformed switches. */
export function g13IndirectPilotRequested(search:string,hostname:string,dev:boolean){
  if(!dev||!['localhost','127.0.0.1','[::1]'].includes(hostname))return false;
  const q=new URLSearchParams(search),literal=search.replace(/^\?/,'').split('&');
  for(const [k,v] of Object.entries({g13IndirectPilot:'1',g13GroundingReview:'1',g13CanonicalExport:'1',space:'lowergf',unit:'g13',preset:'g13_kitchen',tod:'noon',walk:'1',model:'project'})){
    const values=q.getAll(k);if(values.length!==1||values[0]!==v||!literal.includes(k+'='+v))return false;
  }
  return !q.has('sun')&&!q.has('cut');
}
export function exactPilotCamera(camera:THREE.PerspectiveCamera,target:THREE.Vector3){camera.updateWorldMatrix(true,false);return near(camera.matrixWorld.elements,CAMERA_WORLD)&&near(camera.projectionMatrix.elements,CAMERA_PROJ)&&near(target.toArray(),CAMERA_TARGET);}

const textBytes=(s:string)=>new TextEncoder().encode(s);
async function sha(data:ArrayLike<number>){const h=await crypto.subtle.digest('SHA-256',Uint8Array.from(data));return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('');}
const requireEqual=(a:unknown,b:unknown,msg:string)=>{if(a!==b)throw Error(msg);};
async function attrHash(a:THREE.BufferAttribute|THREE.InterleavedBufferAttribute){
  const ia=a as THREE.InterleavedBufferAttribute,inter=Boolean(ia.isInterleavedBufferAttribute),raw=(inter?ia.data.array:(a as THREE.BufferAttribute).array) as any;
  const logical=new raw.constructor(a.count*a.itemSize),stride=inter?ia.data.stride:a.itemSize,offset=inter?ia.offset:0;
  for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)logical[i*a.itemSize+j]=raw[i*stride+offset+j];
  return sha(new Uint8Array(logical.buffer,logical.byteOffset,logical.byteLength));
}

export async function preflightIndirectShader(){
  requireEqual(THREE.REVISION,'187','Wrong Three.js revision');
  for(const [k,v] of Object.entries(SHADER_HASHES))requireEqual(await sha(textBytes((THREE.ShaderChunk as Record<string,string>)[k])),v,'Shader chunk hash mismatch: '+k);
  patchIndirectDiffuseShader(THREE.ShaderLib.standard.fragmentShader,THREE.ShaderChunk.lights_fragment_end);
}

/** Replace only indirect diffuse on this material. Direct and IBL specular stay original. */
export function patchIndirectDiffuseShader(source:string,endChunk:string){
  function once(s:string,marker:string){if(s.split(marker).length!==2)throw Error('Shader marker count mismatch: '+marker);}
  for(const k of ['lights_fragment_begin','lights_fragment_maps','lights_fragment_end'])once(source,`#include <${k}>`);
  const specular='RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';once(endChunk,specular);
  const patchedEnd=endChunk.replace(specular,`
    #if defined( RE_IndirectDiffuse ) && defined( USE_LIGHTMAP )
      vec3 bhRetainedDiffuse = reflectedLight.indirectDiffuse;
    #endif
    ${specular}
    #if defined( RE_IndirectDiffuse ) && defined( USE_LIGHTMAP )
      reflectedLight.indirectDiffuse = bhRetainedDiffuse;
    #endif`);
  return source.replace('#include <lights_fragment_begin>',`#include <lights_fragment_begin>
    #if defined( RE_IndirectDiffuse ) && defined( USE_LIGHTMAP )
      irradiance = vec3(0.0);
    #endif`).replace('#include <lights_fragment_end>',patchedEnd);
}

/** Source box already has split face vertices; UV1 adds no vertex/index/UV0 edits. */
export function derivePilotGeometry(source:THREE.BufferGeometry,uv1:readonly (readonly number[])[]){
  const p=source.getAttribute('position'),uv=source.getAttribute('uv'),index=source.index;
  if(p?.count!==24||uv?.count!==24||index?.count!==36||source.hasAttribute('uv1')||source.hasAttribute('uv2'))throw Error('Receiver topology or UV layout mismatch');
  if(uv1.length!==24||uv1.some(v=>v.length!==2||v.some(n=>!Number.isFinite(n)||n<0||n>1)))throw Error('Invalid pilot UV1 layout');
  const copy=source.clone();copy.setAttribute('uv1',new THREE.Float32BufferAttribute(uv1.flat(),2));copy.clearGroups();copy.addGroup(0,24,0);copy.addGroup(24,6,1);copy.addGroup(30,6,0);return copy;
}

interface PilotMapping{path:string;sourceGlbSHA:string;sourcePositionSHA:string;sourceUV0SHA:string;sourceIndexSHA:string;vertexCount:number;sourceIndexCount:number;uv1:number[][];validKitchenTriangles:number[];uv0Unchanged:boolean;noTopologyChange:boolean;validChart:{uvBounds:number[][]}}
export interface PilotPayload{mappingJson:string;calibrationJson:string;exrBase64:string}
export interface PilotHandle{restore:()=>void;proof:Record<string,unknown>}

export async function verifyPilotPayload(payload:PilotPayload){
  requireEqual(await sha(textBytes(payload.mappingJson)),EXPECTED.mapping,'Private UV1 mapping hash mismatch');
  requireEqual(await sha(textBytes(payload.calibrationJson)),EXPECTED.calibration,'Calibration report hash mismatch');
  const map=JSON.parse(payload.mappingJson) as PilotMapping,cal=JSON.parse(payload.calibrationJson);
  if(map.path!==EXPECTED.path||map.sourceGlbSHA!==EXPECTED.sourceGlb||map.sourcePositionSHA!==EXPECTED.position||map.sourceUV0SHA!==EXPECTED.uv||map.sourceIndexSHA!==EXPECTED.index||map.vertexCount!==24||map.sourceIndexCount!==36||!near(map.validKitchenTriangles,[8,9],0)||!map.uv0Unchanged||!map.noTopologyChange)throw Error('Mapping or receiver provenance mismatch');
  if(cal.status!=='PASS_OUTGOING_LAMBERT_RADIANCE'||cal.lightmapIntensityConversion!==Math.PI)throw Error('Calibration not exact proven π');
  const decoded=Uint8Array.from(atob(payload.exrBase64),c=>c.charCodeAt(0));requireEqual(decoded.length,264613,'EXR byte count mismatch');requireEqual(await sha(decoded),EXPECTED.exr,'Private EXR hash mismatch');
  return {map,decoded,factor:Math.PI};
}

export async function verifyPilotReceiver(mesh:THREE.Mesh){
  const source=mesh.geometry,mat=mesh.material;
  if(Array.isArray(mat)||mat.type!=='MeshStandardMaterial'||(mat as THREE.MeshStandardMaterial).lightMap||(mat as THREE.MeshStandardMaterial).aoMap||mat.onBeforeCompile!==THREE.Material.prototype.onBeforeCompile||mat.customProgramCacheKey!==THREE.Material.prototype.customProgramCacheKey)throw Error('Receiver material not the original untampered PBR target');
  const pbr=mat as THREE.MeshStandardMaterial;
  if(!near(pbr.color.toArray(),[0.6866853124288864,0.6444796819634361,0.5775804404214573])||pbr.roughness!==1||pbr.metalness!==0||!near(pbr.normalScale.toArray(),[.28,.28])||!pbr.map||!pbr.normalMap||!pbr.roughnessMap)throw Error('Receiver material inputs differ from captured pilot');
  const expectedMaps:[THREE.Texture,number,number,string,number][]=[[pbr.map,512,512,THREE.SRGBColorSpace,2.5],[pbr.roughnessMap,512,512,THREE.NoColorSpace,2.5],[pbr.normalMap,256,256,THREE.NoColorSpace,3]];
  for(const [t,w,h,color,repeat] of expectedMaps){const image=t.image as {width:number;height:number};if(image?.width!==w||image?.height!==h||t.channel!==0||t.colorSpace!==color||!near(t.repeat.toArray(),[repeat,repeat])||!near(t.offset.toArray(),[0,0])||t.rotation!==0||t.wrapS!==THREE.RepeatWrapping||t.wrapT!==THREE.RepeatWrapping)throw Error('Receiver texture sampling differs from captured source');}
  const normalBytes=(pbr.normalMap.image as any)?.data;if(!(normalBytes instanceof Uint8Array))throw Error('Receiver plaster normal data missing');requireEqual(await sha(normalBytes),'b413a74a04b537abf29e0946a15d27b92dd89c1ec50fc1a7d5d56c0622d5a80a','Receiver plaster normal digest mismatch');
  mesh.updateWorldMatrix(true,false);if(!near(mesh.matrixWorld.elements,SOURCE_WORLD))throw Error('Receiver world transform differs');
  const hashes={position:await attrHash(source.getAttribute('position')),uv:await attrHash(source.getAttribute('uv')),index:await attrHash(source.index!),normal:await attrHash(source.getAttribute('normal'))};
  for(const k of Object.keys(hashes) as (keyof typeof hashes)[])requireEqual(hashes[k],EXPECTED[k],`Runtime receiver ${k} hash mismatch`);
  return {source,pbr,hashes};
}

/** Never mutates shared source geometry/material; only one target gets derived UV1/material groups. */
export async function installG13IndirectPilot(opts:{root:THREE.Group;scene:THREE.Scene;camera:THREE.PerspectiveCamera;renderer:THREE.WebGLRenderer;payload:PilotPayload;stillValid:()=>boolean}):Promise<PilotHandle>{
  if(!opts.stillValid()||!g13IndirectPilotRequested(location.search,location.hostname,Boolean(import.meta.env.DEV)))throw Error('Pilot outside exact local dev state');
  await preflightIndirectShader();const {map,decoded,factor}=await verifyPilotPayload(opts.payload);
  const nodes:THREE.Object3D[]=[];opts.root.traverse(o=>{if(o.name==='Wall_g13_bed2_west')nodes.push(o);});const target=nodes[0]?.children[0];if(nodes.length!==1||!(target as THREE.Mesh)?.isMesh)throw Error('Unique canonical wall receiver missing');
  const mesh=target as THREE.Mesh;const {source,pbr,hashes}=await verifyPilotReceiver(mesh);
  const g=derivePilotGeometry(source,map.uv1);let material:THREE.MeshStandardMaterial|undefined,texture:THREE.DataTexture|undefined;let installed=false,disposed=false,shaderPatched=false;
  const restore=()=>{if(disposed)return;disposed=true;if(installed){if(mesh.geometry===g)mesh.geometry=source;if(mesh.material===materials)mesh.material=pbr;}g.dispose();material?.dispose();texture?.dispose();};let materials:THREE.Material[]=[];
  try{
    const exr=new EXRLoader().setDataType(THREE.FloatType).parse(decoded.buffer.slice(decoded.byteOffset,decoded.byteOffset+decoded.byteLength) as ArrayBuffer);
    if(exr.width!==128||exr.height!==128||exr.type!==THREE.FloatType||exr.format!==THREE.RGBAFormat||exr.colorSpace!==THREE.LinearSRGBColorSpace||exr.flipY!==false||!(exr.data instanceof Float32Array)||exr.data.length!==128*128*4)throw Error('EXR format/orientation mismatch');
    if(!opts.renderer.extensions.has('OES_texture_float_linear'))throw Error('Float linear texture sampling unavailable; no lossy substitute');
    let sum=[0,0,0],count=0,max=0;const [lo,hi]=map.validChart.uvBounds;
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){const u=(x+.5)/128,v=(y+.5)/128;if(u<=lo[0]+1/128||u>=hi[0]-1/128||v<=lo[1]+1/128||v>=hi[1]-1/128)continue;count++;for(let c=0;c<3;c++){const f=exr.data[(y*128+x)*4+c];if(!Number.isFinite(f))throw Error('Nonfinite pilot radiance');sum[c]+=f;max=Math.max(max,f);}}
    const means=sum.map(x=>x/count);if(count!==792||!near(means,[.005715718210741483,.005437557722697302,.005095295407367311],1e-8)||Math.abs(max-.05107242614030838)>1e-8)throw Error('EXR verified chart sample mismatch');
    texture=new THREE.DataTexture(exr.data,128,128,THREE.RGBAFormat,THREE.FloatType);texture.channel=1;texture.colorSpace=THREE.LinearSRGBColorSpace;texture.flipY=false;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.wrapS=texture.wrapT=THREE.ClampToEdgeWrapping;texture.needsUpdate=true;
    material=pbr.clone();material.lightMap=texture;material.lightMapIntensity=factor;material.onBeforeCompile=shader=>{shader.fragmentShader=patchIndirectDiffuseShader(shader.fragmentShader,THREE.ShaderChunk.lights_fragment_end);shaderPatched=true;};material.customProgramCacheKey=()=> 'BH_G13_PILOT_INDIRECT_R187_V1_PI';material.needsUpdate=true;materials=[pbr,material];
    if(!opts.stillValid()||mesh.geometry!==source||mesh.material!==pbr)throw Error('Receiver or viewer state changed during verification');
    mesh.geometry=g;mesh.material=materials;installed=true;
    const debug=opts.renderer.debug,prior=debug.onShaderError,priorCheck=debug.checkShaderErrors;let compileError=false;
    try{debug.checkShaderErrors=true;debug.onShaderError=(...args)=>{compileError=true;prior?.(...args);};opts.renderer.compile(opts.scene,opts.camera);}finally{debug.onShaderError=prior;debug.checkShaderErrors=priorCheck;}
    if(compileError||!shaderPatched)throw Error('Pilot shader compile/patch not verified');
    if(!opts.stillValid())throw Error('Viewer state changed during shader compile');
    return {restore,proof:{target:EXPECTED.path,hashes,exrSHA:EXPECTED.exr,mappingSHA:EXPECTED.mapping,calibrationSHA:EXPECTED.calibration,conversion:factor,groups:g.groups.map(x=>({...x})),textureChannel:texture.channel,textureFlipY:texture.flipY,chartSamples:count,chartMean:means,shaderPatched,sourceGeometryRetained:mesh.geometry!==source,sourceUV0Hash:hashes.uv,nonPilotMaterialOriginal:materials[0]===pbr}};
  }catch(err){restore();throw err;}
}
