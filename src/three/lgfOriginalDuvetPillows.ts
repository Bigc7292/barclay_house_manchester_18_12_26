import * as T from 'three';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
import {GOTHIC_SOURCE,isExactGothicSource,gothicOwner,type GothicPaddedId,type GothicPaddedUnit} from './lgfGothicSource';
import {PADDED_MAPS,type PaddedBeddingParts} from './g13PaddedBedding';
export const ORIGINAL_DUVET_PILLOWS={
 g12_bed1:{path:'/review-lgf-original-duvet-pillows/g12_bed1-gothic-pillows.bin',bytes:324135,sha:'550e353184c171c88ef3d635d88aeae714cc69cea8850a50a731b1477750171e',counts:[[6740,38172],[1717,9714]]},
 g12_bed2:{path:'/review-lgf-original-duvet-pillows/g12_bed2-gothic-pillows.bin',bytes:192561,sha:'84e1709a5600fd3d904789522f2cbdb2d719d7a2ced57acc6fff5747a1b67f53',counts:[[3370,19086],[1653,9372]]},
 g11_bed:{path:'/review-lgf-original-duvet-pillows/g11_bed-gothic-pillows.bin',bytes:321723,sha:'2accaa3b11d43f3b62d2635dfd042a27e672cc0bf92a751bb06a1d6e45731b48',counts:[[6740,38172],[1653,9372]]},
} as const;
export const ORIGINAL_DUVET_MASK=[[12885,246],[18551,194]] as const;
export type OriginalPillowParts=readonly [PaddedBeddingParts[0],PaddedBeddingParts[0]];
export const PILLOW_ROLES=['pillowNormal','pillowRoughness','pillowAo'] as const;
export type PillowRole=typeof PILLOW_ROLES[number];export type OriginalPillowMaps=Record<PillowRole,T.Texture>;
const exact=(search:string,key:string,value:string)=>{const q=new URLSearchParams(search).getAll(key);return q.length===1&&q[0]===value&&search.replace(/^\?/,'').split('&').includes(key+'='+value);};
export function originalDuvetPillowUnitRequested(search:string,preset:string):GothicPaddedUnit|null{
 const q=new URLSearchParams(search);if(!exact(search,'lgfOriginalDuvetPillowsReview','1')||!exact(search,'space','lowergf')||!exact(search,'preset',preset)||q.has('lgfPaddedBeddingReview')||q.has('g13PaddedBeddingReview')||q.has('g13PhysicalBeddingReview')||q.has('g13TailoredBeddingReview'))return null;
 const unit=exact(search,'unit','g12')?'g12':exact(search,'unit','g11')?'g11':null;if(!unit)return null;return ((preset==='lgf_all'&&exact(search,'walk','0'))||(unit==='g12'?/^g12_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset):/^g11_(overview|lounge|kitchen|bed|bath)$/.test(preset)))?unit:null;
}
/** The Lower GF viewer may be entered from Building/Maps; default is exact
 * G12/G11 bed owner IDs only, independent of selected camera. The initial raw
 * feature flag remains fixed for the session. Explicit 0 or malformed input
 * restores ordinary donor; superseded padded-review key fails closed. */
export function releasedOriginalDuvetPillows(search:string){const q=new URLSearchParams(search),key='lgfOriginalDuvetPillowsReview';if(q.has('lgfPaddedBeddingReview'))return false;const a=q.getAll(key);return a.length===0||(a.length===1&&exact(search,key,'1'));}
export function parseOriginalDuvetPillows(bytes:ArrayBuffer,id:GothicPaddedId):OriginalPillowParts|null{
 const spec=ORIGINAL_DUVET_PILLOWS[id];if(bytes.byteLength!==spec.bytes)return null;const view=new DataView(bytes);if(view.getUint32(0,false)!==0x42485035||view.getUint32(4,true)!==2)return null;let offset=8;const parts=[];
 for(const [v,i] of spec.counts){if(view.getUint32(offset,true)!==v||view.getUint32(offset+4,true)!==i)return null;offset+=8;if(offset+v*27+i*2>bytes.byteLength)return null;const positions=new Float32Array(v*3),normals=new Float32Array(v*3),uv=new Float32Array(v*2),ao=new Uint8Array(v),indices=new Uint16Array(i);
  for(let n=0;n<positions.length;n++,offset+=4){const x=view.getFloat32(offset,true);if(!Number.isFinite(x)||Math.abs(x)>1.54)return null;positions[n]=x;}
  for(let n=0;n<normals.length;n+=3){const x=view.getInt16(offset,true)/32767,y=view.getInt16(offset+2,true)/32767,z=view.getInt16(offset+4,true)/32767;offset+=6;const d=Math.hypot(x,y,z);if(d<.98||d>1.02)return null;normals[n]=x/d;normals[n+1]=y/d;normals[n+2]=z/d;}
  for(let n=0;n<uv.length;n++,offset+=4){const x=view.getFloat32(offset,true);if(!Number.isFinite(x)||Math.abs(x)>20)return null;uv[n]=x;}for(let n=0;n<v;n++,offset++){const a=view.getUint8(offset);if(a<180)return null;ao[n]=a;}for(let n=0;n<i;n++,offset+=2){const a=view.getUint16(offset,true);if(a>=v)return null;indices[n]=a;}parts.push({positions,normals,uv,ao,indices});
 }return offset===bytes.byteLength?parts as unknown as OriginalPillowParts:null;
}
export async function verifiedOriginalPillowBytes(id:GothicPaddedId,signal:AbortSignal){const spec=ORIGINAL_DUVET_PILLOWS[id];const r=await fetch(spec.path,{signal});if(!r.ok)throw Error('Original duvet pillows HTTP');const a=await r.arrayBuffer();if(a.byteLength!==spec.bytes)throw Error('Original duvet pillow size');const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');if(sha!==spec.sha)throw Error('Original duvet pillow SHA');return a;}
export function createOriginalPillowCache(unit:GothicPaddedUnit,load:(id:GothicPaddedId,signal:AbortSignal)=>Promise<ArrayBuffer>,disposed:()=>boolean){const c=new AbortController(),ids=(unit==='g12'?['g12_bed1','g12_bed2']:['g11_bed']) as GothicPaddedId[];let pending:Promise<Map<GothicPaddedId,OriginalPillowParts>|null>|undefined;return {subscribe(id:GothicPaddedId,ready:(p:OriginalPillowParts)=>void){if(disposed()||c.signal.aborted||!gothicOwner(id,unit))return;pending??=Promise.all(ids.map(async k=>[k,parseOriginalDuvetPillows(await load(k,c.signal),k)] as const)).then(rows=>rows.every(x=>x[1])?new Map(rows as [GothicPaddedId,OriginalPillowParts][]):null,()=>null);void pending.then(m=>{const p=m?.get(id);if(p&&!disposed()&&!c.signal.aborted)ready(p);});},dispose(){c.abort();}};}
export function validOriginalPillowMaps(m:OriginalPillowMaps){return PILLOW_ROLES.every(k=>{const t=m[k],i=t?.image as {width?:number;height?:number}|undefined;return t instanceof T.Texture&&i?.width===PADDED_MAPS[k].width&&i?.height===PADDED_MAPS[k].height&&t.colorSpace===T.NoColorSpace&&t.flipY===false;});}
export function createOriginalPillowMapCache(load:(role:PillowRole,ok:(t:T.Texture)=>void,fail:()=>void)=>void,disposed:()=>boolean){const maps={} as OriginalPillowMaps,subs:((m:OriginalPillowMaps)=>void)[]=[];let started=false,failed=false,complete=false;const fail=()=>{failed=true;subs.length=0;};return {subscribe(ready:(m:OriginalPillowMaps)=>void){if(disposed()||failed)return;if(complete){ready(maps);return;}subs.push(ready);if(started)return;started=true;for(const k of PILLOW_ROLES)load(k,t=>{if(failed||disposed())return;maps[k]=t;if(PILLOW_ROLES.every(x=>maps[x])){if(!validOriginalPillowMaps(maps)){fail();return;}complete=true;for(const cb of subs.splice(0))cb(maps);}},fail);}};}
export function retainedOriginalDuvetIndices(index:ArrayLike<number>){const out:number[]=[];for(let tri=0;tri<GOTHIC_SOURCE.triangles;tri++){if(ORIGINAL_DUVET_MASK.some(([a,n])=>tri>=a&&tri<a+n))continue;for(let i=0;i<3;i++)out.push(index[tri*3+i]);}return out;}
function pillowGeometry(p:OriginalPillowParts[0]){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p.positions),3));g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(p.normals),3));g.setAttribute('uv',new T.BufferAttribute(Float32Array.from(p.uv),2));const colors=new Uint8Array(p.ao.length*3);for(let i=0;i<p.ao.length;i++)colors.fill(p.ao[i],3*i,3*i+3);g.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));g.setIndex(new T.BufferAttribute(Uint16Array.from(p.indices),1));g.computeBoundingBox();g.computeBoundingSphere();return g;}
/** Review only: source exact original duvet triangles, source UV/normal/texture
 * and frame remain, only original two pillow islands hidden from visible copy.
 * Preserve full original collision mesh/raycast side and slot transforms. */
export function installOriginalDuvetPillows(slot:T.Group,id:GothicPaddedId,parts:OriginalPillowParts,maps:OriginalPillowMaps){
 if(slot.userData.slotId!==id||slot.userData.assetKey!=='double_bed'||slot.userData.gothicPaddedBedding||slot.userData.gothicOriginalDuvetPillows||!validOriginalPillowMaps(maps))return null;
 const owner=LOWER_GF_FURNITURE.find(f=>f.id===id&&f.kind==='double_bed');if(!owner||!slot.position.equals(new T.Vector3(...owner.position))||slot.rotation.y!==owner.rotY||!slot.scale.equals(new T.Vector3(...(owner.scale??[1,1,1]))))return null;
 return installExactOriginalDuvetPillows(slot,id,parts,maps,false);
}
/** Shared source-only implementation. Standalone caller must establish exact
 * normalized donor transform as well as explicit owner and package identity. */
export function installExactOriginalDuvetPillows(slot:T.Group,id:string,parts:OriginalPillowParts,maps:OriginalPillowMaps,requireUniformNormalizedFit:boolean){
 const meshes:T.Mesh[]=[];slot.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o);});if(meshes.length!==1)return null;const donor=meshes[0],g=donor.geometry,original=donor.material;if(!donor.parent||Array.isArray(original)||original.name!=='GothicBed_01'||!isExactGothicSource(g))return null;
 if(requireUniformNormalizedFit){
  const raw=new T.Box3().setFromBufferAttribute(g.getAttribute('position') as T.BufferAttribute),size=raw.getSize(new T.Vector3()),center=raw.getCenter(new T.Vector3());
  const k=Math.min(1.52/size.x,1.44/size.y,2.02/size.z);
  const expected=new T.Matrix4().makeScale(k,k,k);expected.setPosition(-center.x*k,-raw.min.y*k,-center.z*k);
  slot.updateWorldMatrix(true,true);const relative=slot.matrixWorld.clone().invert().multiply(donor.matrixWorld);
  if(!relative.elements.every((n,i)=>Number.isFinite(n)&&Math.abs(n-expected.elements[i])<1e-6))return null;
 }
 const pillowGeoms=parts.map(pillowGeometry),bounds=new T.Box3().setFromBufferAttribute(g.getAttribute('position') as T.BufferAttribute).expandByScalar(.0001);if(pillowGeoms.some(p=>!p.boundingBox||!bounds.containsBox(p.boundingBox))){pillowGeoms.forEach(x=>x.dispose());return null;}
 const visible=g.clone();visible.clearGroups();visible.setIndex(retainedOriginalDuvetIndices(g.index!.array));const group=new T.Group();group.name='Gothic_Original_Duvet_Pillows_Review_'+id;group.position.copy(donor.position);group.quaternion.copy(donor.quaternion);group.scale.copy(donor.scale);
 const kept=new T.Mesh(visible,original);kept.name='Gothic_Exact_Original_Duvet_Frame_Mattress';kept.castShadow=kept.receiveShadow=true;kept.userData={...donor.userData,sharedAssetClone:true};group.add(kept);
 const white=new T.MeshPhysicalMaterial({name:'Gothic_Authored_White_Case',color:0xf7f5ef,roughness:.99,metalness:0,sheen:.22,sheenColor:0xffffff,sheenRoughness:.95,specularIntensity:.18,vertexColors:true,normalMap:maps.pillowNormal,roughnessMap:maps.pillowRoughness,normalScale:new T.Vector2(.86,.86),aoMap:maps.pillowAo,aoMapIntensity:.54});
 const navy=white.clone();navy.name='Gothic_Authored_Navy_Case';navy.color.setHex(0x465a78);navy.sheenColor.setHex(0x7c8da8);navy.roughness=.97;navy.sheen=.18;navy.specularIntensity=.10;navy.aoMapIntensity=.50;
 for(const [geo,mat,name] of [[pillowGeoms[0],white,'Gothic_White_Pillows'],[pillowGeoms[1],navy,'Gothic_Navy_Pillow']] as const){const m=new T.Mesh(geo,mat);m.name=name;m.castShadow=m.receiveShadow=true;m.userData={assetKey:'double_bed',slotId:id,roomLabel:id};group.add(m);}
 const collision=new T.MeshBasicMaterial({visible:false,colorWrite:false,depthWrite:false,side:original.side});donor.parent.add(group);donor.material=collision;donor.castShadow=donor.receiveShadow=false;donor.userData.gothicPaddedCollisionProxy=true;slot.userData.gothicOriginalDuvetPillows=true;return{group,retained:kept,collider:donor,resources:[visible,...pillowGeoms,white,navy,collision]};
}
