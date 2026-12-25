import {sofaSeatLocalPose,seatPathClear,seatSegmentExtraClearance,SEAT_ARC_MIN_EXTRA_CLEARANCE_M,type SeatPoint,type SeatContactBounds} from './g13Seat';
import {seatObstacleSnapshot} from './g13SeatBroadphase';
import {loungeStandingLegClear} from './loungeSeatApproach';
import type {WalkCollisionBox} from './walkCollision';
/** Separate, strict UX-only review. No default change or alternate provider. */
export function seatGuidanceRequested(search:string){const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&'),key='seatGuidanceReview';return q.getAll('space').length===1&&q.get('space')==='lowergf'&&q.getAll(key).length===1&&q.get(key)==='1'&&raw.includes(key+'=1');}
/** Donor-local source candidates from current actual two-unit ordinary Sit/Stand
 * witnesses. Never change a pose or bypass a blocked route. Revalidate the
 * candidate on the current dynamic scene, including ordinary mesh rays on a
 * reversible nearby standing exit lane. The text does NOT promise a safe route
 * from a visitor's obstructed starting position. */
export function safeOuterSeatGuidance(unit:string,owner:string,from:SeatPoint,b:SeatContactBounds,toWorld:(p:SeatPoint)=>SeatPoint,contact:readonly WalkCollisionBox[],standing:readonly WalkCollisionBox[],floor:number,ordinaryClear:(a:SeatPoint,b:SeatPoint)=>boolean,floorAt:(x:number,z:number)=>number):string|null{
 if((unit!=='g13'&&unit!=='g12')||owner!==`AssetSlot_${unit}_sofa`)return null;
 const bound=[b.xMin,b.xMax,b.zMin,b.zMax,b.yMax],known=[-.828630145506085,.828630145506085,-.346969093172442,.346969093172442,.84];if(bound.some((v,i)=>!Number.isFinite(v)||Math.abs(v-known[i])>.003)||Math.abs(from[1]-floor-1.55)>.10)return null;
 const cs=seatObstacleSnapshot(contact,floor),ss=seatObstacleSnapshot(standing,floor),closeFloor=(p:SeatPoint)=>Math.abs(floorAt(p[0],p[2])-floor)<=.01;
 // Actual source-grid / actual successful stance rounded only for candidate generation. No camera snap.
 const poses:SeatPoint[]=unit==='g13'?[[.80137,1.55,.776969],[.786547,1.55,.735869]]:[[-.568630,1.55,.726969],[-.567606,1.55,.727224]];
 for(const lp of poses){const sp=sofaSeatLocalPose(lp,b);if(!sp)continue;const entry=toWorld(lp),target=toWorld(sp);if(!entry.every(Number.isFinite)||!target.every(Number.isFinite)||!closeFloor(entry)||!closeFloor(target)||Math.hypot(entry[0]-from[0],entry[2]-from[2])>2.5)continue;if(seatSegmentExtraClearance(entry,entry,standing,floor,ss)<SEAT_ARC_MIN_EXTRA_CLEARANCE_M||!seatPathClear(entry,target,contact,floor,cs)||!seatPathClear(target,entry,contact,floor,cs))continue;
  // Find at least one nearby reversible normal-walk lane. No route from the
  // current obstructed visitor is implied or auto-travelled.
  for(const len of [.22,.32])for(let i=0;i<8;i++){const next:SeatPoint=[entry[0]+Math.cos(i*Math.PI/4)*len,entry[1],entry[2]+Math.sin(i*Math.PI/4)*len];if(loungeStandingLegClear(entry,next,standing,floor,ordinaryClear,floorAt,ss))return `Face the sofa. Walk around the coffee table to the outer ${unit==='g13'?'right':'left'} end, then tap Sit again.`;}
 }
 return null;
}
