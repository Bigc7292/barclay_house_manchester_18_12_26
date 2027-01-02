import * as T from 'three';
import {isExactGothicSource,GOTHIC_SOURCE} from './lgfGothicSource';
import {ORIGINAL_DUVET_MASK,retainedOriginalDuvetIndices} from './lgfOriginalDuvetPillows';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
/** Exact quilt component runs proved by the original-duvet geometry tests. */
export const G11_QUILT_RUNS=[[5342,984],[15426,825]] as const;
export const G11_QUILT_NORMAL='/review-g11-cotton-quilt/g11-quilt-normal.webp';
export const G11_QUILT_ROUGH='/review-g13-padded-bedding/quilt-roughness.webp';
const repeats=[14.740505366224593,15.277174643735394] as const;
const crop=[.5625,.546875,.4375,.453125] as const;
export type G12CottonQuiltOwner='g12_bed1'|'g12_bed2';
type CottonQuiltOwner='g11_bed'|G12CottonQuiltOwner;
export const G12_BED2_QUILT_NORMAL='/review-g12-cotton-quilt/g12-bed2-quilt-normal.webp';
// Median relative actual source UV-axis stretch under exact [0.74,1,.95]
// G12 bed2 nonuniform slot. Same reference scanner tile; see provenance.json.
export const G12_BED2_QUILT_REPEATS=[14.003351529368016,13.142352908226398] as const;
export function g12QuiltNormalUrl(owner:G12CottonQuiltOwner){return owner==='g12_bed2'?G12_BED2_QUILT_NORMAL:G11_QUILT_NORMAL;}
const exact=(search:string,k:string,v:string)=>{const a=new URLSearchParams(search).getAll(k);return a.length===1&&a[0]===v&&search.replace(/^\?/,'').split('&').includes(k+'='+v);};
export function g11CottonQuiltRequested(search:string,preset:string){
 return preset==='g11_bed'&&exact(search,'space','lowergf')&&exact(search,'unit','g11')&&exact(search,'preset',preset)&&exact(search,'g11CottonQuiltReview','1');
}
export function g12CottonQuiltRequested(search:string,preset:string){
 const q=new URLSearchParams(search),unit=preset==='lgf_all'?'all':/^(g12_bed1|g12_bed2)$/.test(preset)?'g12':null;
 return !!unit && !q.has('lgfPaddedBeddingReview') &&
 exact(search,'space','lowergf')&&exact(search,'unit',unit)&&exact(search,'preset',preset)&&
 exact(search,'model','project')&&exact(search,'g12CottonQuiltReview','1')&&
 (exact(search,'walk','0')||(unit==='g12'&&exact(search,'walk','1')));
}
const inRuns=(tri:number,runs:readonly (readonly [number,number])[])=>runs.some(([a,n])=>tri>=a&&tri<a+n);
export function partitionG11Quilt(index:ArrayLike<number>){
 const protectedIndices:number[]=[], quiltIndices:number[]=[];
 for(let tri=0;tri<GOTHIC_SOURCE.triangles;tri++){
  if(inRuns(tri,ORIGINAL_DUVET_MASK))continue;
  const into=inRuns(tri,G11_QUILT_RUNS)?quiltIndices:protectedIndices;
  for(let j=0;j<3;j++)into.push(index[tri*3+j]);
 }
 return {protectedIndices,quiltIndices};
}
const size=(t:T.Texture,w:number,h:number)=>{const i=t.image as {width?:number;height?:number}|undefined;return i?.width===w&&i?.height===h;};
export function configureG11CottonNormal(t:T.Texture,maxAniso:number){
 if(!size(t,1024,1024))return null;
 t.colorSpace=T.NoColorSpace;t.flipY=false;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;
 t.repeat.set(1/crop[2],1/crop[3]);t.offset.set(-crop[0]/crop[2],-crop[1]/crop[3]);
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=Math.max(1,Math.min(8,maxAniso));t.needsUpdate=true;return t;
}
export function cloneG11CottonRoughness(original:T.Texture,maxAniso:number){
 if(!size(original,512,494))return null;
 const t=original.clone();t.colorSpace=T.NoColorSpace;t.flipY=true;t.wrapS=t.wrapT=T.RepeatWrapping;
 t.repeat.set(...repeats);t.offset.set(0,0);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=Math.max(1,Math.min(8,maxAniso));t.needsUpdate=true;return t;
}
export function configureG12CottonNormal(t:T.Texture,maxAniso:number,owner:G12CottonQuiltOwner){
 const configured=configureG11CottonNormal(t,maxAniso);if(!configured)return null;
 configured.userData.g12CottonQuiltOwner=owner;return configured;
}
export function cloneG12CottonRoughness(original:T.Texture,maxAniso:number,owner:G12CottonQuiltOwner){
 const t=cloneG11CottonRoughness(original,maxAniso);if(!t)return null;
 if(owner==='g12_bed2')t.repeat.set(...G12_BED2_QUILT_REPEATS);
 t.userData.g12CottonQuiltOwner=owner;t.needsUpdate=true;return t;
}
const exactArray=(a:ArrayLike<number>,b:ArrayLike<number>)=>a.length===b.length&&Array.from(a).every((x,i)=>x===b[i]);
/** In-place index groups only on an already detached original-duvet visible copy.
 * Protected index partition and original material remain; original collision mesh
 * and pillows/owner transforms/attributes unchanged. No additional mesh. */
type InstalledQuilt={group:T.Group;retained:T.Mesh;collider:T.Mesh};
function installCottonQuilt(slot:T.Group,installed:InstalledQuilt,normal:T.Texture,rough:T.Texture,id:CottonQuiltOwner){
 const {group,retained,collider}=installed;const source=collider.geometry,g=retained.geometry,original=retained.material;
 const owner=LOWER_GF_FURNITURE.find(f=>f.id===id&&f.kind==='double_bed');
 const marker=id==='g11_bed'?'g11CottonQuiltReview':'g12CottonQuiltReview';
 if(!owner||slot.userData.slotId!==id||slot.userData.assetKey!=='double_bed'||!slot.userData.gothicOriginalDuvetPillows||slot.userData[marker]||!slot.position.equals(new T.Vector3(...owner.position))||slot.rotation.y!==owner.rotY||!slot.scale.equals(new T.Vector3(...(owner.scale??[1,1,1])))||group.name!=='Gothic_Original_Duvet_Pillows_Review_'+id||group.parent!==collider.parent||retained.parent!==group||retained.name!=='Gothic_Exact_Original_Duvet_Frame_Mattress'||g===source||!(original instanceof T.MeshStandardMaterial)||original.name!=='GothicBed_01'||!(collider.material instanceof T.MeshBasicMaterial)||collider.material.visible||!isExactGothicSource(source)||!g.index||!size(normal,1024,1024)||!size(rough,512,494)||normal.colorSpace!==T.NoColorSpace||rough.colorSpace!==T.NoColorSpace||normal.flipY!==false||rough.flipY!==true)return null;
 if(!exactArray(g.index.array,retainedOriginalDuvetIndices(source.index!.array)))return null;
 for(const k of ['position','normal','uv']){const x=g.getAttribute(k),y=source.getAttribute(k);if(!x||!y||x===y||!exactArray(x.array,y.array))return null;}
 const {protectedIndices,quiltIndices}=partitionG11Quilt(source.index!.array);
 if(quiltIndices.length!==1809*3||protectedIndices.length!==16496*3)return null;
 const cotton=original.clone();cotton.name=(id==='g11_bed'?'G11':'G12_'+id.slice(4).toUpperCase())+'_Cotton_Quilt_Original_Macro';cotton.clippingPlanes=original.clippingPlanes;
 // Stock StandardMaterial only. Original atlas diffuse and original macro-normal
 // contribution preserved; physically matte quilt, never metal.
 cotton.normalMap=normal;cotton.roughnessMap=rough;cotton.roughness=1;cotton.metalness=0;cotton.metalnessMap=null;cotton.needsUpdate=true;
 g.clearGroups();g.setIndex(new T.Uint16BufferAttribute([...protectedIndices,...quiltIndices],1));
 g.addGroup(0,protectedIndices.length,0);g.addGroup(protectedIndices.length,quiltIndices.length,1);
 retained.material=[original,cotton];slot.userData[marker]=true;
 return cotton;
}

export function installG11CottonQuilt(slot:T.Group,installed:InstalledQuilt,normal:T.Texture,rough:T.Texture){
 return installCottonQuilt(slot,installed,normal,rough,'g11_bed');
}
export function installG12CottonQuilt(slot:T.Group,installed:InstalledQuilt,normal:T.Texture,rough:T.Texture,id:G12CottonQuiltOwner){
 const expected=id==='g12_bed2'?G12_BED2_QUILT_REPEATS:repeats;
 if((id!=='g12_bed1'&&id!=='g12_bed2')||normal.userData.g12CottonQuiltOwner!==id||
    rough.userData.g12CottonQuiltOwner!==id||rough.repeat.x!==expected[0]||rough.repeat.y!==expected[1])return null;
 return installCottonQuilt(slot,installed,normal,rough,id);
}
