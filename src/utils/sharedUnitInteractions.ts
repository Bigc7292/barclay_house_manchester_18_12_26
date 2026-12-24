import {sofaSeatLocalPose,seatPathClear,seatSegmentExtraClearance,modernSeatApproachLaneClear,SEAT_AUTO_APPROACH_MAX_M,SEAT_ARC_MIN_EXTRA_CLEARANCE_M,type SeatPoint,type SeatContactBounds} from './g13Seat';
import {seatObstacleSnapshot} from './g13SeatBroadphase';
import type {WalkCollisionBox} from './walkCollision';
import {releasedInteriorFeature} from './releasedInterior';
export type LowerGfInteractionUnit='g13'|'g12'|'g11';
export function sharedUnitInteractionsRequested(search:string) {
  const values=new URLSearchParams(search).getAll('unitInteractionsReview');
  return releasedInteriorFeature(search,'unitInteractionsReview') || (values.length===1&&values[0]==='1'&&search.replace(/^\?/,'').split('&').includes('unitInteractionsReview=1'));
}
export function lowerGfInteractionUnit(preset:string):LowerGfInteractionUnit|null {
  const match=/^(g13|g12|g11)_(?:lounge|kitchen|bed1|bed2|bed|bath|overview)$/.exec(preset);
  return match ? match[1] as LowerGfInteractionUnit : null;
}
export function lowerGfLoungeUnit(preset:string):LowerGfInteractionUnit|null {
  return preset.endsWith('_lounge')?lowerGfInteractionUnit(preset):null;
}
export function lowerGfKitchenUnit(preset:string):LowerGfInteractionUnit|null {
  return preset.endsWith('_kitchen')?lowerGfInteractionUnit(preset):null;
}
export function lowerGfSeatUnit(preset:string,shared:boolean,walking:boolean,measuring:boolean,inspecting:boolean):LowerGfInteractionUnit|null {
  const unit=lowerGfLoungeUnit(preset);
  return walking&&!measuring&&!inspecting&&(unit==='g13'||shared)?unit:null;
}
export const sofaSlotNames=(unit:LowerGfInteractionUnit)=>['Furn_'+unit+'_sofa','AssetSlot_'+unit+'_sofa'] as const;

export const tvSlotNames=(unit:LowerGfInteractionUnit)=>['AssetSlot_'+unit+'_tv','Furn_'+unit+'_tv'] as const;
/** Bounded standing adjustment for exact original sofa donors; never starts
 * from a far or behind pose, never lowers body radius or crosses furniture. */
export function chooseDonorSeatApproach(stand:SeatPoint,bounds:SeatContactBounds,toWorld:(p:SeatPoint)=>SeatPoint,contact:readonly WalkCollisionBox[],standing:readonly WalkCollisionBox[],floor:number,ordinaryClear:(a:SeatPoint,b:SeatPoint)=>boolean,floorAt:(x:number,z:number)=>number) {
 const seat=sofaSeatLocalPose(stand,bounds);if(!seat)return null;
 const start=toWorld(stand),target=toWorld(seat),cs=seatObstacleSnapshot(contact,floor),ss=seatObstacleSnapshot(standing,floor);
 let best:{entry:SeatPoint;clearance:number;distance:number}|null=null;
 for(const dx of [-.16,-.10,-.05,0,.05,.10,.16])for(const dz of [-.10,-.05,0,.05,.10]){
  const distance=Math.hypot(dx,dz);if(distance<1e-5||distance>SEAT_AUTO_APPROACH_MAX_M)continue;
  const local:SeatPoint=[stand[0]+dx,stand[1],stand[2]+dz];
  const same=sofaSeatLocalPose(local,bounds);
  if(!same||same.some((v,i)=>Math.abs(v-seat[i])>.005))continue;
  const entry=toWorld(local);if(Math.abs(floorAt(entry[0],entry[2])-floor)>.01)continue;
  if(!modernSeatApproachLaneClear(start,entry,standing,floor,ordinaryClear,ss))continue;
  if(!seatPathClear(entry,target,contact,floor,cs)||!seatPathClear(target,entry,contact,floor,cs))continue;
  const clearance=Math.min(seatSegmentExtraClearance(entry,entry,standing,floor,ss),seatSegmentExtraClearance(entry,target,contact,floor,cs));
  if(clearance<SEAT_ARC_MIN_EXTRA_CLEARANCE_M)continue;
  if(!best||clearance>best.clearance+1e-6||Math.abs(clearance-best.clearance)<=1e-6&&distance<best.distance)best={entry:local,clearance,distance};
 }
 return best;
}
