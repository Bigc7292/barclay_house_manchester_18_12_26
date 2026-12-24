import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { LOWER_GF_ROOMS, LOWER_GF_FURNITURE } from '../data/lowerGfPlan';
import { LOWER_GF_CORE_REPLACEMENTS, LOWER_GF_EXTRA_PLACEMENTS, MASTER_ASSET_CATALOG } from '../data/furnishingManifest';
import type { LowerGfSceneResources } from './buildLowerGfScene';
import { convertRawTextureForExport,validateMetalRoughMerge,type RawConversionProof } from './localG13ExportTexture';

const requiredSlots = new Set<string>();
for(const f of LOWER_GF_FURNITURE.filter(f=>f.roomId.startsWith('g13_'))){
  const core=LOWER_GF_CORE_REPLACEMENTS[f.kind];if(!core)continue;
  if(MASTER_ASSET_CATALOG[core.assetKey].renderMode==='model')requiredSlots.add(f.id);
  core.decorProps?.forEach((p,i)=>{if(MASTER_ASSET_CATALOG[p.assetKey].renderMode==='model'||p.assetKey==='tv_display')requiredSlots.add(f.id+'_prop_'+i);});
}
for(const p of LOWER_GF_EXTRA_PLACEMENTS.filter(p=>p.space==='g13'))if(MASTER_ASSET_CATALOG[p.assetKey].renderMode==='model')requiredSlots.add(p.id);
const unitPoints = LOWER_GF_ROOMS.filter(r => r.unit === 'g13').flatMap(r=>r.polygonXZ);
const limits = new THREE.Box3(); for(const [x,z] of unitPoints) {limits.expandByPoint(new THREE.Vector3(x-.35,-1,z-.35));limits.expandByPoint(new THREE.Vector3(x+.35,2.7,z+.35));}
const sharedWalls = new Set(['Wall_ext_south_corridor','Wall_ext_west_wall','Wall_ext_north_canal']);
function hasActualSlot(root:THREE.Object3D,id:string){const slot=root.getObjectByName('AssetSlot_'+id);if(!slot || slot.userData.localCaptureStatus!=='loaded')return false;let actual=false;slot.traverse(x=>{const m=x as THREE.Mesh;if(m.isMesh&&m.userData.slotId===id&&m.geometry?.getAttribute('position'))actual=true;});return actual;}
export function g13CanonicalReadiness(resources:LowerGfSceneResources){return [...requiredSlots].map(id=>{const slot=resources.root.getObjectByName('AssetSlot_'+id);return {id,state:slot?.userData.localCaptureStatus??(slot?'unknown':'missing'),error:slot?.userData.localCaptureError,actual:hasActualSlot(resources.root,id)};});}
async function attributeProof(a:THREE.BufferAttribute|THREE.InterleavedBufferAttribute){
  const ia=a as THREE.InterleavedBufferAttribute;const inter=Boolean(ia.isInterleavedBufferAttribute);
  const source=(inter?ia.data.array:(a as THREE.BufferAttribute).array) as any;
  const logical=new source.constructor(a.count*a.itemSize);const stride=inter?ia.data.stride:a.itemSize,offset=inter?ia.offset:0;
  for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++)logical[i*a.itemSize+j]=source[i*stride+offset+j];
  const digest=await crypto.subtle.digest('SHA-256',new Uint8Array(logical.buffer,logical.byteOffset,logical.byteLength));
  return {count:a.count,itemSize:a.itemSize,normalized:a.normalized,component:source.constructor.name,sha256:[...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('')};
}
function materialProof(t:THREE.Material){const m=t as THREE.MeshPhysicalMaterial;const textures:Record<string,unknown>={};for(const [k,v] of Object.entries(t as any)){if(!(v instanceof THREE.Texture)||k==='envMap')continue;textures[k]={imageWidth:v.image?.width,imageHeight:v.image?.height,channel:v.channel,colorSpace:v.colorSpace,offset:v.offset.toArray(),repeat:v.repeat.toArray(),rotation:v.rotation,wrapS:v.wrapS,wrapT:v.wrapT};}return {name:t.name,type:t.type,color:m.color?.toArray(),roughness:m.roughness,metalness:m.metalness,opacity:t.opacity,transparent:t.transparent,alphaTest:t.alphaTest,side:t.side,emissive:m.emissive?.toArray(),emissiveIntensity:m.emissiveIntensity,normalScale:m.normalScale?.toArray(),aoMapIntensity:m.aoMapIntensity,textures};}
function allowedMeshTextures(m:THREE.Mesh){for(const mat of ([] as THREE.Material[]).concat(m.material)){for(const [key,tex] of Object.entries(mat as any)){if(!(tex instanceof THREE.Texture)||key==='envMap')continue;if(!tex.image || (typeof tex.image.complete==='boolean'&&!tex.image.complete))throw Error('Incomplete texture on '+m.name+' '+key);if((tex.image.src||'').includes('/tex/whitworth.jpg'))throw Error('Excluded outside imagery');}}}

/** Local-only evidence module. It must never be imported by public production code. */
export async function captureG13Runtime(resources:LowerGfSceneResources,scene:THREE.Scene,camera:THREE.PerspectiveCamera,renderer:THREE.WebGLRenderer,controlsTarget:THREE.Vector3,preset:string){
  if(!import.meta.env.DEV || !['localhost','127.0.0.1','[::1]'].includes(location.hostname) || !['g13_lounge','g13_kitchen'].includes(preset)) throw Error('Loopback dev G13 preset required');
  if(!location.search.slice(1).split('&').includes('g13CanonicalExport=1') || new URLSearchParams(location.search).getAll('g13CanonicalExport').length!==1)throw Error('Explicit export opt-in required');
  const missing=[...requiredSlots].filter(id=>!hasActualSlot(resources.root,id));if(missing.length)throw Error('G13 donor not ready: '+missing.join(','));
  resources.root.updateMatrixWorld(true);camera.updateWorldMatrix(true,false);
  const dynamic=new Map<THREE.Object3D,string>();for(const d of resources.doors.filter(d=>d.def.id.startsWith('g13_'))) dynamic.set(d.pivot,'door:'+d.def.id);
  for(const c of resources.curtainHandles.filter(c=>c.unitId==='g13'))for(const p of c.panels) dynamic.set(p.mesh,'curtain:'+c.id);
  for(const l of resources.lampHandles.filter(l=>l.unitId==='g13'))dynamic.set(l.group,'lamp:'+l.id);
  const tv=resources.tvHandles.find(t=>t.unitId==='g13');if(tv){const r=resources.root.getObjectByName('AssetSlot_'+tv.id);if(r)dynamic.set(r,'tv:'+tv.id);}
  const snapshot=new THREE.Scene();snapshot.name='G13_canonical_runtime'; const rows:any[]=[]; const omitted:string[]=[];const proofs:Promise<void>[]=[];
  const snapshotMaterials=new Map<THREE.Material,THREE.Material>();
  const snapshotTextures=new Map<THREE.Texture,THREE.Texture>();
  const rawTextureConversions:RawConversionProof[]=[];
  function exportMaterial(source:THREE.Material,path:string){
    const cached=snapshotMaterials.get(source);if(cached)return cached;
    try{validateMetalRoughMerge(source);const copy=source.clone();
      for(const [key,value] of Object.entries(source as any)){
        if(!(value instanceof THREE.Texture)||key==='envMap')continue;
        if((value as THREE.CompressedTexture).isCompressedTexture||(value as THREE.VideoTexture).isVideoTexture)throw Error('Unsupported export texture '+key);
        if((value.image as any)?.data===undefined)continue;
        let converted=snapshotTextures.get(value);
        if(!converted){const c=convertRawTextureForExport(value);converted=c.texture;snapshotTextures.set(value,converted);rawTextureConversions.push(c.proof);proofs.push(c.ready);}
        (copy as any)[key]=converted;
      }
      snapshotMaterials.set(source,copy);return copy;
    }catch(err){throw Error(`Material export blocked at ${path} [${source.name||source.type}]: ${String(err)}`);}
  }
  const intersects=(o:THREE.Object3D)=>new THREE.Box3().setFromObject(o,true).intersectsBox(limits);
  function copy(o:THREE.Object3D,parent:THREE.Object3D,path:string,context:boolean,dyn?:string){
    if(!o.visible){omitted.push(path+' hidden');return;}
    if(context && /(?:g12|g11)/i.test(o.name)){omitted.push(path+' other unit');return;}
    if(context && (o as THREE.Mesh).isMesh && !intersects(o)){omitted.push(path+' outside G13 perimeter');return;}
    const tag=dynamic.get(o)||dyn;
    let c:THREE.Object3D;
    const m=o as THREE.Mesh;if(m.isMesh){if((m as any).isSkinnedMesh||(m as any).isInstancedMesh)throw Error('Unsupported special mesh: '+path);if(m.type==='Reflector'){omitted.push(path+' renderer reflection plane');return;}allowedMeshTextures(m);c=new THREE.Mesh(m.geometry,Array.isArray(m.material)?m.material.map(t=>exportMaterial(t,path)):exportMaterial(m.material,path));(c as THREE.Mesh).castShadow=m.castShadow;(c as THREE.Mesh).receiveShadow=m.receiveShadow;}
    else if((o as THREE.Light).isLight){if((o as any).isRectAreaLight|| (o as any).isHemisphereLight){omitted.push(path+' renderer light not portable');return;}c=o.clone(false);}
    else c=new THREE.Group();
    c.name=o.name||path.split('/').at(-1)!;c.matrixAutoUpdate=false;c.matrix.copy(o.matrix);c.userData={canonicalPath:path,classification:tag?'dynamic':context?'shared-shell':'static',...(tag?{dynamicHandle:tag}:{})};parent.add(c);
    if(m.isMesh){const row:any={path,classification:c.userData.classification,dynamicHandle:tag,world:o.matrixWorld.toArray(),attributes:{},indexCount:m.geometry.index?.count??0,materials:([] as THREE.Material[]).concat(m.material).map(materialProof)};rows.push(row);for(const [k,a] of Object.entries(m.geometry.attributes)){proofs.push(attributeProof(a).then(p=>{row.attributes[k]=p;}));}if(m.geometry.index)proofs.push(attributeProof(m.geometry.index).then(p=>{row.index=p;}));}
    for(const [i,ch] of o.children.entries())copy(ch,c,path+'/'+i+':'+ch.name,context,tag);
  }
  const structural=new THREE.Group();structural.name='Shared_shell_context';snapshot.add(structural);const unit=new THREE.Group();unit.name='G13_unit';snapshot.add(unit);
  for(const [i,o] of resources.root.children.entries()){
    const n=o.name;const own=/^(?:Furn_|AssetSlot_|BedRug_|DoorPivot_|Wall_|stair_|G13_).*g13|^G13_/i.test(n)||/^Wall_party_g13_g12/.test(n);
    const context=sharedWalls.has(n)||n==='FloorSlab_LevelMinus0700'||n==='Ceiling_LowerGF';
    if(own||context)copy(o,context?structural:unit,`root/${i}:${n}`,context);
    else if((o as THREE.Light).isLight&&limits.containsPoint(o.getWorldPosition(new THREE.Vector3())))copy(o,unit,`root/${i}:light`,false);
    else omitted.push(`root/${i}:${n} outside unit or unnamed unclassified`);
  }
  const cam=camera.clone();cam.name='Matched_G13_camera';snapshot.add(cam);snapshot.updateMatrixWorld(true);
  await Promise.all(proofs);
  const binary=await new GLTFExporter().parseAsync(snapshot,{binary:true,onlyVisible:true,trs:false});if(!(binary instanceof ArrayBuffer))throw Error('Expected GLB');
  const lightRecords:unknown[]=[];scene.traverse(o=>{const l=o as THREE.Light;if(!l.isLight)return;const p=l.getWorldPosition(new THREE.Vector3());if((l as any).isPointLight && !limits.containsPoint(p))return;lightRecords.push({name:l.name,type:l.type,world:l.matrixWorld.toArray(),intensity:l.intensity,color:l.color.toArray(),target:(l as any).target?.getWorldPosition(new THREE.Vector3()).toArray(),distance:(l as any).distance,decay:(l as any).decay,width:(l as any).width,height:(l as any).height,groundColor:(l as any).groundColor?.toArray(),castShadow:l.castShadow});});
  const sidecar={rawTextureConversions,requiredSlots:[...requiredSlots],lights:lightRecords,route:location.pathname+location.search,preset,viewport:[renderer.domElement.clientWidth,renderer.domElement.clientHeight],camera:{world:camera.matrixWorld.toArray(),projection:camera.projectionMatrix.toArray(),fov:camera.fov,aspect:camera.aspect,near:camera.near,far:camera.far,target:controlsTarget.toArray()},render:{toneMapping:renderer.toneMapping,exposure:renderer.toneMappingExposure,outputColorSpace:renderer.outputColorSpace},rows,omitted,notes:['Shared complete floor/ceiling and overlapping perimeter shell pieces are retained without modifying source geometry.','Outside backdrops and other units furniture excluded.','Reflectors and unsupported light types are not portable; source visual is not claimed equivalent.']};
  return {binary,sidecar};
}
