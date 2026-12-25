import * as THREE from 'three';
import { sofaSeatLocalPose,seatPathClear,seatSegmentExtraClearance,SEAT_ARC_MIN_EXTRA_CLEARANCE_M,modernSeatLateralIntent,modernSeatApproachLaneClear,type SeatPoint } from '../utils/g13Seat';
import {MASTER_ASSET_CATALOG,TWOBED_FURNISHING_PLACEMENTS} from '../data/furnishingManifest';
import { circleBoxPenetration,placementCollisionBox,segmentCollisionBox,type WalkCollisionBox } from '../utils/walkCollision';
import {G13_FRIDGE_OPEN_RAD,type G13Compartment,type G13FridgeHandle} from './g13FridgeReview';
import {sharedUnitInteractionsRequested} from '../utils/sharedUnitInteractions';
export function typicalUnitInteractionsRequested(search:string){
 // App mounts this viewer only for the typical interior, including navigation
 // before the URL serialization effect updates space. Use the same release
 // switch as Lower GF so no renderer rebuild is triggered by a stale route.
 return sharedUnitInteractionsRequested(search);
}
/** A conservative SAT between the moving leaf world AABB and the existing
 * oriented furniture/wall footprint. Include vertical overlap and 5mm margin. */
export function leafHitsObstacle(leaf:THREE.Box3,b:WalkCollisionBox,margin=.005){
 if(leaf.max.y < (b.minY??-Infinity)-margin||leaf.min.y>(b.maxY??Infinity)+margin)return false;
 const c=leaf.getCenter(new THREE.Vector3()),s=leaf.getSize(new THREE.Vector3()).multiplyScalar(.5);
 const dx=c.x-b.cx,dz=c.z-b.cz,co=Math.cos(b.rotY??0),si=Math.sin(b.rotY??0);
 const hx=s.x+margin,hz=s.z+margin;
 return Math.abs(dx)<=hx+b.hx*Math.abs(co)+b.hz*Math.abs(si)&&Math.abs(dz)<=hz+b.hx*Math.abs(si)+b.hz*Math.abs(co)&&
  Math.abs(dx*co-dz*si)<=b.hx+hx*Math.abs(co)+hz*Math.abs(si)&&Math.abs(dx*si+dz*co)<=b.hz+hx*Math.abs(si)+hz*Math.abs(co);
}
export function typicalFridgeSweepBlockers(h:G13FridgeHandle,which:G13Compartment,obstacles:readonly WalkCollisionBox[],degrees=Math.round(Math.abs(h.openingAngles[which])*180/Math.PI)){
 const leaf=h.doors[which],before=leaf.rotation.y,blocked=new Set<string>();
 try{for(let i=0;i<=degrees;i++){leaf.rotation.y=i*G13_FRIDGE_OPEN_RAD/75;leaf.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(leaf);
  for(const o of obstacles)if(o.id!=='tb_fridge_freezer'&&leafHitsObstacle(b,o))blocked.add(o.id);
 }}finally{leaf.rotation.y=before;leaf.updateWorldMatrix(true,true);}
 return [...blocked].sort();
}
export function typicalFridgeWalkBoxes(h:G13FridgeHandle|null):WalkCollisionBox[]{
 if(!h)return [];
 const result=h.transitionBoxes();for(const which of ['fridge','freezer'] as const){if(!h.open[which])continue;const leaf=h.doors[which];leaf.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(leaf),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());result.push({id:'tb_'+which+'_leaf',cx:c.x,cz:c.z,hx:s.x/2+.005,hz:s.z/2+.005,minY:b.min.y,maxY:b.max.y});}
 return result;
}
/** Exact measured Sofa_01 only. Test the real sofa top surface along the contact
 * path (vertical ray every 10mm) before excluding that one sofa from the
 * deliberate seating collision sweep. Keep all other existing obstacles. */
export function typicalSeatContact(slot:THREE.Group,from:SeatPoint,to:SeatPoint){
 const ray=new THREE.Raycaster(),dir=new THREE.Vector3(0,-1,0),origin=new THREE.Vector3();
 const height=(x:number,z:number)=>{origin.set(x,1.2,z);slot.localToWorld(origin);ray.set(origin,dir);const h=ray.intersectObject(slot,true).find(q=>q.object.name==='Sofa_01');return h?slot.worldToLocal(h.point.clone()).y:undefined;};
 const steps=Math.max(1,Math.ceil(Math.hypot(to[0]-from[0],to[2]-from[2])/.01));
 for(let i=0;i<=steps;i++){const t=i/steps,h=height(from[0]+t*(to[0]-from[0]),from[2]+t*(to[2]-from[2]));if(h!==undefined&&h>.56)return false;}
 const h=height(to[0],to[2]);return h!==undefined&&h>.30&&h<.50;
}
export function typicalSeatPlan(slot:THREE.Group,from:SeatPoint,obstacles:readonly WalkCollisionBox[]){
 if(!from.every(Number.isFinite)||Math.abs(from[1]-1.55)>.10)return null;
 slot.updateWorldMatrix(true,true);const l=slot.worldToLocal(new THREE.Vector3().fromArray(from)).toArray();
 const b={xMin:-1.65726/2,xMax:1.65726/2,zMin:-.69394/2,zMax:.69394/2,yMax:.84};const pose=sofaSeatLocalPose(l,b);
 if(!pose||obstacles.some(o=>circleBoxPenetration(from[0],from[2],.34,o)>.0001))return null;
 const to=slot.localToWorld(new THREE.Vector3().fromArray(pose)).toArray(),remaining=obstacles.filter(o=>o.id!=='tb_sofa');
 if(!seatPathClear(from,to,remaining,0)||!seatPathClear(to,from,remaining,0)||seatSegmentExtraClearance(from,to,remaining,0)<SEAT_ARC_MIN_EXTRA_CLEARANCE_M)return null;
 if(!typicalSeatContact(slot,l,pose))return null;return to;
}

/** Narrow, same-cushion standing correction for the existing exact measured
 * donor sofa. Never permission to seat outside the original contact guard.
 * Actual runtime must supply full ordinary ray and existing contact checks;
 * caller must animate the verified standing leg and reverse it on Stand.
 * A far/behind/obstructed pose or direct valid seat has no near-intent plan. */
export function typicalSeatNearApproach(slot:THREE.Group,from:SeatPoint,obstacles:readonly WalkCollisionBox[],ordinaryClear:(a:SeatPoint,b:SeatPoint)=>boolean,contactClear:(a:SeatPoint,b:SeatPoint)=>boolean):{entry:SeatPoint;seat:SeatPoint}|null{
 if(!from.every(Number.isFinite)||Math.abs(from[1]-1.55)>.10||!obstacles.some(o=>o.id==='tb_sofa'))return null;
 slot.updateWorldMatrix(true,true);
 const bounds={xMin:-1.65726/2,xMax:1.65726/2,zMin:-.69394/2,zMax:.69394/2,yMax:.84};
 const local=slot.worldToLocal(new THREE.Vector3().fromArray(from)).toArray(),intent=modernSeatLateralIntent(local,bounds);
 if(!intent)return null;
 const sign=Math.sign(intent[0]-local[0]),intended=slot.localToWorld(new THREE.Vector3().fromArray(intent)).toArray();
 const candidates:{entry:SeatPoint;clear:number;distance:number}[]=[];
 for(const dx of [.015,.02,.03,.05,.075,.10])for(const dz of [0,.015,.03,.05,.075,.10]){
  const distance=Math.hypot(dx,dz);if(distance>.12)continue;
  const l:SeatPoint=[local[0]+sign*dx,local[1],local[2]+dz],entry=slot.localToWorld(new THREE.Vector3().fromArray(l)).toArray();
  const strict=sofaSeatLocalPose(l,bounds);if(!strict||strict.some((v,i)=>Math.abs(v-intent[i])>.005))continue;
  const clear=seatSegmentExtraClearance(entry,entry,obstacles,0);if(clear<SEAT_ARC_MIN_EXTRA_CLEARANCE_M)continue;
  candidates.push({entry,clear,distance});
 }
 candidates.sort((a,b)=>a.distance-b.distance||b.clear-a.clear);
 // Exact world ray and actual upholstery contact checks only after cheap
 // source clearance ranking; bounded first valid shortest correction.
 for(const {entry} of candidates.slice(0,16)){
  if(!modernSeatApproachLaneClear(from,entry,obstacles,0,ordinaryClear))continue;
  const seat=typicalSeatPlan(slot,entry,obstacles);if(!seat||seat.some((v,i)=>Math.abs(v-intended[i])>.005)||!contactClear(entry,seat))continue;
  return {entry,seat};
 }return null;
}

/** Exact existing typical walking volumes, extracted unchanged for repeatable fixture QA. */
export function typicalWalkBoxes():WalkCollisionBox[]{
return [
      // Bed2 south partition incl. sealed east window/partition gap; door gap x -0.36..0.47 stays open
      segmentCollisionBox('bed2-south-stub', -0.51, -1.13, -0.36, -1.13, 0.18),
      segmentCollisionBox('bed2-south', 0.47, -1.36, 2.3, -1.36, 0.18),
      segmentCollisionBox('bed2-south-east-seal', 2.3, -1.36, 3.58, -1.02, 0.22),
      // Bed1/Bed2 + Bed1 south (door gap -1.49..-0.72)
      segmentCollisionBox('bed1-bed2', -0.78, -4.25, -0.46, -1.11, 0.2),
      segmentCollisionBox('bed1-south', -3.52, -0.82, -1.49, -0.14, 0.18),
      segmentCollisionBox('bed1-south-stub', -0.72, -1.09, -0.46, -1.09, 0.18),
      // Exterior envelope / windows solid
      segmentCollisionBox('ext-north-west', -3.69, -3.86, -1.32, -4.08, 0.24),
      segmentCollisionBox('ext-north-mid', -1.32, -4.08, -0.02, -4.5, 0.24),
      segmentCollisionBox('ext-north-bed2', -0.02, -4.68, 2.69, -4.88, 0.24),
      segmentCollisionBox('ext-east-bed2', 2.69, -4.88, 3.63, -0.82, 0.24),
      segmentCollisionBox('ext-east', 3.68, -0.82, 3.68, 4.56, 0.24),
      segmentCollisionBox('ext-south', -3.5, 4.56, 3.68, 4.56, 0.24),
      segmentCollisionBox('ext-west-south', -3.5, 4.56, -3.5, -0.15, 0.24),
      segmentCollisionBox('ext-west-bed1', -3.59, -0.15, -3.69, -3.86, 0.24),
      // Bath/storage partitions with door gaps
      segmentCollisionBox('bath-east-a', -1.5, 2.35, -1.5, 3.25, 0.16),
      segmentCollisionBox('bath-east-b', -1.5, 4.1, -1.5, 4.56, 0.16),
      segmentCollisionBox('bath-north', -3.5, 2.35, -1.38, 2.35, 0.16),
      segmentCollisionBox('storage-east-a', -1.38, 0.29, -1.38, 0.9, 0.16),
      segmentCollisionBox('storage-east-b', -1.38, 1.75, -1.38, 2.35, 0.16),
      segmentCollisionBox('storage-north', -3.5, 0.29, -1.38, 0.29, 0.16),
      // Hall/kitchen wall (art/console flush on hall face x=0.45)
      segmentCollisionBox('hall-kitchen', 0.45, 2.65, 0.45, 4.75, 0.16),
      // Kitchen peninsula + east counter run
      placementCollisionBox('peninsula', [2.12, 0, 1.77], [1.84, 0.93, 0.64], 0),
      placementCollisionBox('kitchen-counter', [3.31, 0, 3.0], [0.62, 0.9, 3.0], 0),
      ...TWOBED_FURNISHING_PLACEMENTS.filter((pl) => pl.collidable).map((pl) =>
        placementCollisionBox(pl.id, pl.position, pl.targetDimsOverride ?? MASTER_ASSET_CATALOG[pl.assetKey].targetDimsM, pl.rotY),
      ),
    ];
}
