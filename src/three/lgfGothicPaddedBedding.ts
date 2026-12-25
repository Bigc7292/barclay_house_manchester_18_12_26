import * as T from 'three';
import { LOWER_GF_FURNITURE } from '../data/lowerGfPlan';
import { buildPaddedBedding, validPaddedMaps, type PaddedBeddingParts, type PaddedMaps } from './g13PaddedBedding';
import { GOTHIC_PADDED_PACKAGES } from './lgfGothicPaddedManifest';
export type GothicPaddedId=keyof typeof GOTHIC_PADDED_PACKAGES;
export type GothicPaddedUnit='g12'|'g11';
export const GOTHIC_SOURCE={vertices:17068,triangles:18745,masked:2249,retained:16496,positionFNV:3489000268,normalFNV:769158678,uvFNV:3671450802,indexFNV:907463663,runs:[[5342,984],[12885,246],[15426,825],[18551,194]]} as const;
const exact=(search:string,key:string,value:string)=>{const q=new URLSearchParams(search).getAll(key);return q.length===1&&q[0]===value&&search.replace(/^\?/,'').split('&').includes(key+'='+value);};
export function gothicPaddedUnitRequested(search:string,preset:string):GothicPaddedUnit|null{
 const q=new URLSearchParams(search);if(!exact(search,'lgfPaddedBeddingReview','1')||!exact(search,'space','lowergf')||!exact(search,'preset',preset)||q.has('lgfOriginalDuvetPillowsReview')||q.has('g13PaddedBeddingReview')||q.has('g13PhysicalBeddingReview')||q.has('g13TailoredBeddingReview'))return null;
 const unit=exact(search,'unit','g12')?'g12':exact(search,'unit','g11')?'g11':null;if(!unit)return null;
 return ((preset==='lgf_all'&&exact(search,'walk','0'))||(unit==='g12'?/^g12_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset):/^g11_(overview|lounge|kitchen|bed|bath)$/.test(preset)))?unit:null;
}
export function gothicOwner(id:string,unit:GothicPaddedUnit|null):id is GothicPaddedId{return unit==='g12'?(id==='g12_bed1'||id==='g12_bed2'):unit==='g11'&&id==='g11_bed';}
export function parseGothicPadded(bytes:ArrayBuffer,id:GothicPaddedId):PaddedBeddingParts|null{
 const spec=GOTHIC_PADDED_PACKAGES[id];if(bytes.byteLength!==spec.bytes)return null;const view=new DataView(bytes);if(view.getUint32(0,false)!==0x42485034||view.getUint32(4,true)!==3)return null;let offset=8;const parts=[];
 for(const [v,i] of spec.counts){if(view.getUint32(offset,true)!==v||view.getUint32(offset+4,true)!==i)return null;offset+=8;if(offset+v*27+i*2>bytes.byteLength)return null;const positions=new Float32Array(v*3),normals=new Float32Array(v*3),uv=new Float32Array(v*2),ao=new Uint8Array(v),indices=new Uint16Array(i);
  for(let n=0;n<positions.length;n++,offset+=4){const x=view.getFloat32(offset,true);if(!Number.isFinite(x)||Math.abs(x)>1.54)return null;positions[n]=x;}
  for(let n=0;n<normals.length;n+=3){const x=view.getInt16(offset,true)/32767,y=view.getInt16(offset+2,true)/32767,z=view.getInt16(offset+4,true)/32767;offset+=6;const d=Math.hypot(x,y,z);if(d<.98||d>1.02)return null;normals[n]=x/d;normals[n+1]=y/d;normals[n+2]=z/d;}
  for(let n=0;n<uv.length;n++,offset+=4){const x=view.getFloat32(offset,true);if(!Number.isFinite(x)||Math.abs(x)>20)return null;uv[n]=x;}for(let n=0;n<v;n++,offset++){const a=view.getUint8(offset);if(a<180)return null;ao[n]=a;}for(let n=0;n<i;n++,offset+=2){const a=view.getUint16(offset,true);if(a>=v)return null;indices[n]=a;}parts.push({positions,normals,uv,ao,indices});
 }return offset===bytes.byteLength?parts as unknown as PaddedBeddingParts:null;
}
export async function verifiedGothicPaddedBytes(id:GothicPaddedId,signal:AbortSignal){const spec=GOTHIC_PADDED_PACKAGES[id];const r=await fetch(spec.path,{signal});if(!r.ok)throw Error('Gothic padded asset HTTP');const a=await r.arrayBuffer();if(a.byteLength!==spec.bytes)throw Error('Gothic padded size');const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),v=>v.toString(16).padStart(2,'0')).join('');if(sha!==spec.sha)throw Error('Gothic padded SHA');return a;}
export function createGothicPaddedCache(unit:GothicPaddedUnit,load:(id:GothicPaddedId,signal:AbortSignal)=>Promise<ArrayBuffer>,disposed:()=>boolean){const c=new AbortController(),ids=(unit==='g12'?['g12_bed1','g12_bed2']:['g11_bed']) as GothicPaddedId[];let pending:Promise<Map<GothicPaddedId,PaddedBeddingParts>|null>|undefined;return {subscribe(id:GothicPaddedId,ready:(p:PaddedBeddingParts)=>void){if(disposed()||c.signal.aborted||!ids.includes(id))return;pending??=Promise.all(ids.map(async k=>[k,parseGothicPadded(await load(k,c.signal),k)] as const)).then(rows=>rows.every(x=>x[1])?new Map(rows as [GothicPaddedId,PaddedBeddingParts][]):null,()=>null);void pending.then(m=>{const p=m?.get(id);if(p&&!disposed()&&!c.signal.aborted)ready(p);});},dispose(){c.abort();}};}
const fnv=(a:ArrayLike<number>)=>{let h=2166136261;for(let i=0;i<a.length;i++)h=Math.imul(h^a[i],16777619)>>>0;return h;};
function floatBits(a:T.BufferAttribute|T.InterleavedBufferAttribute|undefined){if(!(a instanceof T.BufferAttribute)||!(a.array instanceof Float32Array)||a.normalized)return null;return new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length);}
export function isExactGothicSource(g:T.BufferGeometry){
 const p=floatBits(g.getAttribute('position')),n=floatBits(g.getAttribute('normal')),u=floatBits(g.getAttribute('uv')),ix=g.index;if(!p||!n||!u||!ix||p.length!==GOTHIC_SOURCE.vertices*3||n.length!==p.length||u.length!==GOTHIC_SOURCE.vertices*2||ix.count!==GOTHIC_SOURCE.triangles*3)return false;
 return fnv(p)===GOTHIC_SOURCE.positionFNV&&fnv(n)===GOTHIC_SOURCE.normalFNV&&fnv(u)===GOTHIC_SOURCE.uvFNV&&fnv(ix.array)===GOTHIC_SOURCE.indexFNV;
}
export function protectedGothicIndices(index:ArrayLike<number>){const output:number[]=[];for(let tri=0;tri<GOTHIC_SOURCE.triangles;tri++){if(GOTHIC_SOURCE.runs.some(([start,count])=>tri>=start&&tri<start+count))continue;for(let i=0;i<3;i++)output.push(index[tri*3+i]);}return output;}
/** Only the three known original linen islands are suppressed in the new
 * visual index. Original donor mesh/raycast geometry, transforms, names and
 * material-side collision semantics stay intact. Any source mismatch or
 * incomplete package/map load leaves ordinary asset unchanged. */
export function installGothicPaddedBedding(slot:T.Group,id:GothicPaddedId,parts:PaddedBeddingParts,maps:PaddedMaps){
 if(slot.userData.slotId!==id||slot.userData.assetKey!=='double_bed'||slot.userData.gothicPaddedBedding||!validPaddedMaps(maps))return null;
 const owner=LOWER_GF_FURNITURE.find(f=>f.id===id&&f.kind==='double_bed');if(!owner||!slot.position.equals(new T.Vector3(...owner.position))||slot.rotation.y!==owner.rotY||!slot.scale.equals(new T.Vector3(...(owner.scale??[1,1,1]))))return null;
 let meshes:T.Mesh[]=[];slot.traverse(o=>{if(o instanceof T.Mesh)meshes.push(o);});if(meshes.length!==1)return null;const donor=meshes[0],g=donor.geometry,original=donor.material;if(!donor.parent||Array.isArray(original)||original.name!=='GothicBed_01'||!isExactGothicSource(g))return null;
 const out=buildPaddedBedding(parts),geoms=[out.cotton,out.white,out.navy],bounds=new T.Box3().setFromBufferAttribute(g.getAttribute('position') as T.BufferAttribute).expandByScalar(.0001);if(geoms.some(p=>!p.boundingBox||!bounds.containsBox(p.boundingBox))){geoms.forEach(x=>x.dispose());return null;}
 const visible=g.clone();visible.clearGroups();visible.setIndex(protectedGothicIndices(g.index!.array));const group=new T.Group();group.name='Gothic_Padded_Bedding_Review_'+id;group.position.copy(donor.position);group.quaternion.copy(donor.quaternion);group.scale.copy(donor.scale);
 const kept=new T.Mesh(visible,original);kept.name='Gothic_Exact_Protected_Frame_Mattress';kept.castShadow=kept.receiveShadow=true;kept.userData={...donor.userData,sharedAssetClone:true};group.add(kept);
 const cotton=new T.MeshPhysicalMaterial({name:'Gothic_Padded_White_Poplin',color:0xf7f5ef,roughness:.99,metalness:0,sheen:.25,sheenColor:0xffffff,sheenRoughness:.95,specularIntensity:.18,vertexColors:true,normalMap:maps.quiltNormal,roughnessMap:maps.quiltRoughness,normalScale:new T.Vector2(1.35,1.35)});
 const white=cotton.clone();white.name='Gothic_Authored_White_Case';white.sheen=.22;white.normalMap=maps.pillowNormal;white.roughnessMap=maps.pillowRoughness;white.aoMap=maps.pillowAo;white.aoMapIntensity=.54;white.normalScale.set(.86,.86);
 const navy=white.clone();navy.name='Gothic_Authored_Navy_Case';navy.color.setHex(0x465a78);navy.sheenColor.setHex(0x7c8da8);navy.roughness=.97;navy.sheen=.18;navy.specularIntensity=.10;navy.aoMapIntensity=.50;
 for(const [geo,mat,name] of [[out.cotton,cotton,'Gothic_Padded_Quilt'],[out.white,white,'Gothic_White_Pillows'],[out.navy,navy,'Gothic_Navy_Pillow']] as const){const m=new T.Mesh(geo,mat);m.name=name;m.castShadow=m.receiveShadow=true;m.userData={assetKey:'double_bed',slotId:id,roomLabel:id};group.add(m);}
 // Invisible source material retains original side so ray hit semantics and
 // original collider references remain exactly as ordinary donor.
 const collision=new T.MeshBasicMaterial({visible:false,colorWrite:false,depthWrite:false,side:original.side});donor.parent.add(group);donor.material=collision;donor.castShadow=donor.receiveShadow=false;donor.userData.gothicPaddedCollisionProxy=true;slot.userData.gothicPaddedBedding=true;return{group,retained:kept,collider:donor,resources:[visible,...geoms,cotton,white,navy,collision]};
}
