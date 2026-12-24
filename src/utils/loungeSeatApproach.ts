import {sofaSeatLocalPose,seatPathClear,seatSegmentExtraClearance,SEAT_ARC_MIN_EXTRA_CLEARANCE_M,type SeatPoint,type SeatContactBounds} from './g13Seat';
import {seatObstacleSnapshot,type SeatObstacleSnapshot} from './g13SeatBroadphase';
import type {WalkCollisionBox} from './walkCollision';
export const MAX_LOUNGE_SEAT_TRAVEL_M=5;
const distance=(a:SeatPoint,b:SeatPoint)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
export function loungeStandingLegClear(a:SeatPoint,b:SeatPoint,obstacles:readonly WalkCollisionBox[],floor:number,ordinaryClear:(a:SeatPoint,b:SeatPoint)=>boolean,floorAt:(x:number,z:number)=>number,snapshot?:SeatObstacleSnapshot) {
 const length=distance(a,b);
 if(length<1e-5||length>MAX_LOUNGE_SEAT_TRAVEL_M||Math.abs(a[1]-b[1])>.005||Math.abs(a[1]-floor-1.55)>.10)return false;
 const steps=Math.max(1,Math.ceil(length/.15));
 for(let i=0;i<=steps;i++){const t=i/steps;if(Math.abs(floorAt(a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t)-floor)>.01)return false;}
 return seatPathClear(a,b,obstacles,floor,snapshot)&&seatPathClear(b,a,obstacles,floor,snapshot)&&ordinaryClear(a,b)&&ordinaryClear(b,a);
}
/** Explicit lounge Sit intent. Find a bounded ordinary-standing path to a
 * strict existing cushion entry, with no teleport or weaker body collision.
 * Screen inexpensive box sweeps before using the actual world-ray walker. */
export function chooseLoungeSeatRoute(from:SeatPoint,local:SeatPoint,b:SeatContactBounds,toWorld:(p:SeatPoint)=>SeatPoint,contact:readonly WalkCollisionBox[],standing:readonly WalkCollisionBox[],floor:number,ordinaryClear:(a:SeatPoint,b:SeatPoint)=>boolean,floorAt:(x:number,z:number)=>number):SeatPoint[]|null{
 if(![...from,...local,b.xMin,b.xMax,b.zMin,b.zMax,b.yMax].every(Number.isFinite)||Math.abs(from[1]-floor-1.55)>.10||local[2]<b.zMin-.15)return null;
 const center=(b.xMin+b.xMax)/2;
 if(Math.hypot(local[0]-center,local[2]-b.zMax)>3.8)return null;
 const ss=seatObstacleSnapshot(standing,floor),cs=seatObstacleSnapshot(contact,floor);
 const staticClear=(a:SeatPoint,p:SeatPoint)=>loungeStandingLegClear(a,p,standing,floor,()=>true,floorAt,ss);
 const targets:SeatPoint[]=[];
 for(let i=0;i<=16;i++)for(const dz of [.36,.44,.52,.60,.68,.76,.84]){
   const entryLocal:SeatPoint=[b.xMin+(b.xMax-b.xMin)*i/16,local[1],b.zMax+dz];
   const seat=sofaSeatLocalPose(entryLocal,b);if(!seat)continue;
   const entry=toWorld(entryLocal),target=toWorld(seat);
   if(distance(from,entry)>MAX_LOUNGE_SEAT_TRAVEL_M||Math.abs(floorAt(entry[0],entry[2])-floor)>.01||Math.abs(floorAt(target[0],target[2])-floor)>.01)continue;
   if(seatSegmentExtraClearance(entry,entry,standing,floor,ss)<SEAT_ARC_MIN_EXTRA_CLEARANCE_M)continue;
   if(!seatPathClear(entry,target,contact,floor,cs)||!seatPathClear(target,entry,contact,floor,cs))continue;
   targets.push(entry);
 }
 targets.sort((a,b)=>distance(from,a)-distance(from,b));
 if(!targets.length)return null;
 const validate=(a:SeatPoint,p:SeatPoint)=>loungeStandingLegClear(a,p,standing,floor,ordinaryClear,floorAt,ss);
 let rayPlans=0;
 for(const p of targets){if(!staticClear(from,p))continue;if(++rayPlans>12)break;if(validate(from,p))return[p];}
 // Try one ordinary-standing bend around furniture. Grid covers only the
 // current camera-to-sofa neighborhood; length and same-floor checks bound it.
 const minX=Math.min(from[0],...targets.map(p=>p[0]))-.65,maxX=Math.max(from[0],...targets.map(p=>p[0]))+.65;
 const minZ=Math.min(from[2],...targets.map(p=>p[2]))-.65,maxZ=Math.max(from[2],...targets.map(p=>p[2]))+.65;
 const bends:SeatPoint[]=[];
 for(let x=minX;x<=maxX+.001;x+=.28)for(let z=minZ;z<=maxZ+.001;z+=.28){
   const mid:SeatPoint=[x,from[1],z];if(distance(from,mid)>.12&&distance(from,mid)<MAX_LOUNGE_SEAT_TRAVEL_M&&staticClear(from,mid))bends.push(mid);
 }
 const plans:{mid:SeatPoint;end:SeatPoint;cost:number}[]=[];
 for(const p of targets)for(const mid of bends){
   const cost=distance(from,mid)+distance(mid,p);
   if(cost<=MAX_LOUNGE_SEAT_TRAVEL_M&&distance(mid,p)>.1&&staticClear(mid,p))plans.push({mid,end:p,cost});
 }
 plans.sort((a,b)=>a.cost-b.cost);
 for(const plan of plans.slice(0,16))if(validate(from,plan.mid)&&validate(plan.mid,plan.end))return[plan.mid,plan.end];
 return null;
}

/** Separate, explicit viewpoint navigation for a visitor who chooses Jump
 * to sofa & sit. Never silently bypass the walking route. Destination and
 * reverse contact are checked, plus a near ordinary standing escape lane. */
export function chooseLoungeSeatEntry(from:SeatPoint,local:SeatPoint,b:SeatContactBounds,toWorld:(p:SeatPoint)=>SeatPoint,contact:readonly WalkCollisionBox[],standing:readonly WalkCollisionBox[],floor:number,ordinaryClear:(a:SeatPoint,b:SeatPoint)=>boolean,floorAt:(x:number,z:number)=>number):SeatPoint|null{
 if(![...from,...local,b.xMin,b.xMax,b.zMin,b.zMax,b.yMax].every(Number.isFinite)||Math.abs(from[1]-floor-1.55)>.10)return null;
 if(Math.hypot(local[0]-(b.xMin+b.xMax)/2,local[2]-b.zMax)>5)return null;
 const ss=seatObstacleSnapshot(standing,floor),cs=seatObstacleSnapshot(contact,floor);
 const candidates:{point:SeatPoint;clear:number;distance:number}[]=[];
 for(let i=0;i<=32;i++)for(let k=0;k<=20;k++){
  const lp:SeatPoint=[b.xMin+(b.xMax-b.xMin)*i/32,local[1],b.zMax+.35+k*.025];
  const sp=sofaSeatLocalPose(lp,b);if(!sp)continue;
  const point=toWorld(lp),target=toWorld(sp);
  if(Math.abs(floorAt(point[0],point[2])-floor)>.01||Math.abs(floorAt(target[0],target[2])-floor)>.01)continue;
  const clear=seatSegmentExtraClearance(point,point,standing,floor,ss);
  if(clear<SEAT_ARC_MIN_EXTRA_CLEARANCE_M||!seatPathClear(point,target,contact,floor,cs)||!seatPathClear(target,point,contact,floor,cs))continue;
  candidates.push({point,clear,distance:distance(from,point)});
 }
 candidates.sort((a,b)=>b.clear-a.clear||a.distance-b.distance);
 for(const {point:p} of candidates.slice(0,24)){
  // A confirmed short exit keeps the visitor from being stranded at a seat.
  for(const len of [.22,.32])for(let i=0;i<8;i++){
   const q:SeatPoint=[p[0]+Math.cos(i*Math.PI/4)*len,p[1],p[2]+Math.sin(i*Math.PI/4)*len];
   if(loungeStandingLegClear(p,q,standing,floor,ordinaryClear,floorAt,ss))return p;
  }
 }
 return null;
}
