import * as T from 'three';
import {TWOBED_FURNISHING_PLACEMENTS, MASTER_ASSET_CATALOG} from '../data/furnishingManifest';
import {createOriginalPillowMapCache,verifiedOriginalPillowBytes,parseOriginalDuvetPillows,installExactOriginalDuvetPillows,validOriginalPillowMaps,type OriginalPillowParts,type OriginalPillowMaps} from './lgfOriginalDuvetPillows';
import {PADDED_MAPS,configurePaddedMap} from './g13PaddedBedding';
import {attachClipPlaneToRoot} from './viewerHelpers';

// These two distinct authored packages were solved on the same raw GothicBed_01
// source at identical uniform normalization. No narrow/anisotropic owner reuse.
export const TYPICAL_ORIGINAL_PILLOW_PACKAGES={tb_bed1:'g12_bed1',tb_bed2:'g11_bed'} as const;
export type TypicalPillowId=keyof typeof TYPICAL_ORIGINAL_PILLOW_PACKAGES;
const ids=['tb_bed1','tb_bed2'] as const;
export function isTypicalPillowId(id:string):id is TypicalPillowId{return ids.some(x=>x===id);}
export function typicalOriginalDuvetPillowsRequested(search:string){
 const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');
 const literal=(k:string,v:string)=>q.getAll(k).length===1&&q.get(k)===v&&raw.includes(k+'='+v);
 return literal('space','interior')&&literal('model','project')&&literal('typicalOriginalDuvetPillowsReview','1');
}
export function typicalGothicFit(slot:T.Group,id:TypicalPillowId,loadedSize:T.Vector3){
 const f=TWOBED_FURNISHING_PLACEMENTS.find(x=>x.id===id),spec=MASTER_ASSET_CATALOG.double_bed;
 if(!f||f.assetKey!=='double_bed'||f.scale||f.targetDimsOverride||f.collidable!==true||spec.url!=='/models/barclay-house/bedrooms-storage/polyhaven/GothicBed_01/GothicBed_01_1k.gltf'||spec.fitMode!=='uniform_box'||spec.anchorMode!=='bottom_center'||spec.yawOffsetRad!==0||spec.targetDimsM.join(',')!=='1.52,1.44,2.02')return false;
 const size=new T.Vector3(.782444417476654-(-.7113074660301208),1.5338401794433594-(-1.181181374931839e-7),.9868945479393005-(-1.053105354309082));
 size.multiplyScalar(Math.min(1.52/size.x,1.44/size.y,2.02/size.z));
 return slot.userData.slotId===id&&slot.userData.assetKey==='double_bed'&&!slot.userData.gothicPaddedBedding&&!slot.userData.gothicOriginalDuvetPillows&&slot.position.equals(new T.Vector3(...f.position))&&slot.rotation.x===0&&slot.rotation.y===f.rotY&&slot.rotation.z===0&&slot.scale.equals(new T.Vector3(1,1,1))&&loadedSize.distanceTo(size)<1e-6;
}
export function installTypicalOriginalDuvetPillows(slot:T.Group,id:TypicalPillowId,size:T.Vector3,parts:OriginalPillowParts,maps:OriginalPillowMaps){
 if(!typicalGothicFit(slot,id,size)||!validOriginalPillowMaps(maps))return null;
 const result=installExactOriginalDuvetPillows(slot,id,parts,maps,true);
 if(result){const room=TWOBED_FURNISHING_PLACEMENTS.find(x=>x.id===id)!.roomLabel;result.group.traverse(o=>{if(o instanceof T.Mesh){o.userData.roomLabel=room;o.userData.sharedAssetClone=true;}});}
 return result;
}
export function createTypicalOriginalDuvetPillowSession(o:{texLoader:T.TextureLoader,maxAniso:number,disposed:()=>boolean,track:(r:{dispose():void})=>void,clipPlane:T.Plane,onReady:(id:TypicalPillowId)=>void}){
 const abort=new AbortController(),invalid=()=>abort.signal.aborted||o.disposed();
 let assets:Promise<(OriginalPillowParts|null)[]|null>|undefined;
 const mapCache=createOriginalPillowMapCache((role,ok,fail)=>{const t=o.texLoader.load(PADDED_MAPS[role].path,loaded=>ok(configurePaddedMap(loaded,role,o.maxAniso)),undefined,fail);o.track(t);},invalid);
 return {subscribe(id:string,slot:T.Group,size:T.Vector3){
  if(invalid()||!isTypicalPillowId(id)||!typicalGothicFit(slot,id,size))return;
  assets??=Promise.all(ids.map(k=>verifiedOriginalPillowBytes(TYPICAL_ORIGINAL_PILLOW_PACKAGES[k],abort.signal).then(b=>parseOriginalDuvetPillows(b,TYPICAL_ORIGINAL_PILLOW_PACKAGES[k])))).then(parts=>parts.every(Boolean)?parts:null,()=>null);
  void assets.then(p=>{const parts=p?.[ids.indexOf(id)];if(!parts||invalid())return;mapCache.subscribe(maps=>{if(invalid())return;const installed=installTypicalOriginalDuvetPillows(slot,id,size,parts,maps);if(!installed)return;for(const d of installed.resources)o.track(d);attachClipPlaneToRoot(installed.group,o.clipPlane);o.onReady(id);});});
 },dispose(){abort.abort();}};
}
