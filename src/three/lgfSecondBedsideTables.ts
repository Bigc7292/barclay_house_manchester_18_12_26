import * as T from 'three';
import {LOWER_GF_FURNITURE,type LowerGfFurnitureDef} from '../data/lowerGfPlan';
import type {GothicPaddedUnit} from './lgfGothicSource';
/** Existing source ClassicNightstand_01 measured uniform-box fitted envelope;
 * exact model dims, not survey/site measurements. */
export const MATCHING_BEDSIDE_SIZE=[.46,.5671203947754067,.34368637951393144] as const;
const PLACEMENTS={
 g12_bed1:{bed:[2.348,-.7,-4.171],old:[3.135,-.7,-5.244],yaw:.2638,new:[1.128,-.7,-4.702]},
 g12_bed2:{bed:[-.332,-.7,-2.775],old:[.198,-.7,-3.934],yaw:-1.331,new:[.673,-.7,-1.991]},
 g11_bed:{bed:[7.824,-.7,-5.086],old:[8.343,-.7,-6.345],yaw:-1.307,new:[8.906,-.7,-4.259]},
} as const;
type Room=keyof typeof PLACEMENTS;export type SecondBedsideId=`${Room}_ns2`;
const exact=(q:string,k:string,v:string)=>{const a=new URLSearchParams(q).getAll(k);return a.length===1&&a[0]===v&&q.replace(/^\?/,'').split('&').includes(k+'='+v);};
export function secondBedsideUnitRequested(search:string,preset:string):GothicPaddedUnit|null{
 if(!exact(search,'lgfSecondBedsideReview','1')||!exact(search,'space','lowergf')||!exact(search,'preset',preset))return null;const unit=exact(search,'unit','g12')?'g12':exact(search,'unit','g11')?'g11':null;if(!unit)return null;
 return ((preset==='lgf_all'&&exact(search,'walk','0'))||(unit==='g12'?/^g12_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset):/^g11_(overview|lounge|kitchen|bed|bath)$/.test(preset)))?unit:null;
}
const same=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((x,i)=>x===b[i]);
/** Append only for explicitly selected unit, preserving all original records.
 * Exact bed/nightstand source identity/anchors guarded: if a future layout
 * changes those anchors, review silently fails closed rather than overlap. */
export function releasedSecondBedsideTables(search:string){const q=new URLSearchParams(search),key='lgfSecondBedsideReview',a=q.getAll(key);return a.length===0||(a.length===1&&exact(search,key,'1'));}
export function secondBedsideFurniture(unit:GothicPaddedUnit|'all'|null,source:ReadonlyArray<LowerGfFurnitureDef>=LOWER_GF_FURNITURE):LowerGfFurnitureDef[]{
 if(!unit)return[];const rows:LowerGfFurnitureDef[]=[];
 for(const room of Object.keys(PLACEMENTS) as Room[]){if(unit!=='all'&&!room.startsWith(unit))continue;const p=PLACEMENTS[room],id=`${room}_ns2` as const,bed=source.find(f=>f.id===room),existing=source.find(f=>f.id===room+'_ns');if(source.some(f=>f.id===id)||!bed||!existing||bed.kind!=='double_bed'||existing.kind!=='nightstand'||bed.roomId!==room||existing.roomId!==room||bed.rotY!==p.yaw||existing.rotY!==p.yaw||!same(bed.position,p.bed)||!same(existing.position,p.old)||!same(existing.scale??[1,1,1],[1,1,1])||!same(bed.scale??[1,1,1],room==='g12_bed2'?[.74,1,.95]:[1,1,1]))return[];rows.push({id,roomId:room,kind:'nightstand',position:p.new,rotY:p.yaw,collidable:true});}
 return rows;
}
export function isSecondBedsideId(id:string):id is SecondBedsideId{return id==='g12_bed1_ns2'||id==='g12_bed2_ns2'||id==='g11_bed_ns2';}
export function verifySecondBedsideDonor(slot:T.Group,id:SecondBedsideId,size:T.Vector3){const room=id.slice(0,-4) as Room,p=PLACEMENTS[room];if(!p||slot.userData.slotId!==id||slot.userData.assetKey!=='bedside_nightstand'||slot.position.distanceTo(new T.Vector3(...p.new))>1e-6||Math.abs(slot.rotation.y-p.yaw)>1e-6||!slot.scale.equals(new T.Vector3(1,1,1))||!size.toArray().every((x,i)=>Math.abs(x-MATCHING_BEDSIDE_SIZE[i])<.002))return false;let count=0,exactName=false;slot.traverse(o=>{if(o instanceof T.Mesh){count++;if(o.name==='ClassicNightstand_01')exactName=true;}});return count===1&&exactName;}
/** Table-only review: original lamps and runtime point topology stay intact.
 * Do not create a new lamp, point source, or non-interactive dummy light. */
export function secondBedsideDecorPropsAllowed(id:string){return !isSecondBedsideId(id);}
