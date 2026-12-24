import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseLoungeSeatRoute,chooseLoungeSeatEntry,loungeStandingLegClear,MAX_LOUNGE_SEAT_TRAVEL_M} from './loungeSeatApproach';
import {sofaSeatLocalPose,type SeatPoint} from './g13Seat';
import type {WalkCollisionBox} from './walkCollision';
const b={xMin:-.83,xMax:.83,zMin:-.347,zMax:.347,yMax:.84};
const sofa:WalkCollisionBox={id:'sofa',cx:0,cz:0,hx:.83,hz:.347,minY:0,maxY:.84};
const same=(p:SeatPoint)=>p;
const floorAt=()=>0;
const ordinary=()=>true;
test('far but local lounge intent uses a clear ordinary walking path to strict facing cushion',()=>{
 const start:SeatPoint=[0,1.55,2.25];
 const route=chooseLoungeSeatRoute(start,start,b,same,[],[sofa],0,ordinary,floorAt);
 assert.ok(route?.length);
 let from=start,total=0;for(const p of route){assert.ok(loungeStandingLegClear(from,p,[sofa],0,ordinary,floorAt));total+=Math.hypot(p[0]-from[0],p[2]-from[2]);from=p}
 assert.ok(total<MAX_LOUNGE_SEAT_TRAVEL_M);assert.ok(sofaSeatLocalPose(from,b));
});
test('coffee table needs a collision-safe bend or valid side approach; never cross table',()=>{
 const table:WalkCollisionBox={id:'table',cx:0,cz:1.5,hx:.42,hz:.22,minY:0,maxY:.5};
 const start:SeatPoint=[0,1.55,2.8],contact=[table],standing=[sofa,table];
 const route=chooseLoungeSeatRoute(start,start,b,same,contact,standing,0,ordinary,floorAt);
 assert.ok(route?.length);let from=start;
 for(const p of route){assert.ok(loungeStandingLegClear(from,p,standing,0,ordinary,floorAt));from=p}
 assert.ok(sofaSeatLocalPose(from,b));
});
test('reject unrelated distant or rear intent, floor step, and real-world ray blockage',()=>{
 for(const p of [[0,1.55,6],[0,1.55,-2],[0,1.55,2.25]] as SeatPoint[]){
  const rays=p[2]===2.25?()=>false:ordinary;
  assert.equal(chooseLoungeSeatRoute(p,p,b,same,[],[sofa],0,rays,floorAt),null);
 }
 const start:SeatPoint=[0,1.55,2.25];
 assert.equal(chooseLoungeSeatRoute(start,start,b,same,[],[sofa],0,ordinary,(_x,z)=>z<1.3?.7:0),null);
});

test('explicit jump finds a checked standing location with reversible contact and an ordinary exit',()=>{
 const start:SeatPoint=[0,1.55,2.8],table:WalkCollisionBox={id:'table',cx:0,cz:1.65,hx:.42,hz:.24,minY:0,maxY:.5};
 const entry=chooseLoungeSeatEntry(start,start,b,same,[table],[sofa,table],0,ordinary,floorAt);
 assert.ok(entry&&sofaSeatLocalPose(entry,b));
 assert.equal(chooseLoungeSeatEntry(start,start,b,same,[table],[sofa,table],0,()=>false,floorAt),null);
});
