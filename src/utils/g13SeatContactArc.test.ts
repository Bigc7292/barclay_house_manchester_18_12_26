import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeG13ModernSofa } from '../three/g13ModernSofa';
import { LOWER_GF_FURNITURE, LOWER_GF_WALLS, lowerGfFloorYAt } from '../data/lowerGfPlan';
import { MASTER_ASSET_CATALOG } from '../data/furnishingManifest';
import { chooseModernSeatContactArc, modernSeatContactWaypoint, seatContactSegmentClear, seatPathClear, seatSegmentExtraClearance, SEAT_ARC_MIN_EXTRA_CLEARANCE_M, sofaSeatLocalPose, type SeatContactBounds, type SeatPoint } from './g13Seat';
import { segmentCollisionBox, walkMoveBlocked, type WalkCollisionBox } from './walkCollision';

function actualFixture() {
  const prototype=makeG13ModernSofa();
  const toBounds=(b:THREE.Box3):SeatContactBounds=>({xMin:b.min.x,xMax:b.max.x,zMin:b.min.z,zMax:b.max.z,yMax:b.max.y});
  const toPart=(name:string)=>toBounds(new THREE.Box3().setFromObject(prototype.content.getObjectByName(name)!));
  const sofa=toBounds(new THREE.Box3().setFromObject(prototype.content));
  const cushion=toPart('Sofa_Seat_R'),arms=[toPart('Sofa_Arm_L'),toPart('Sofa_Arm_R')];
  const pose=LOWER_GF_FURNITURE.find(f=>f.id==='g13_sofa')!;
  const matrix=new THREE.Matrix4().makeRotationY(pose.rotY).setPosition(...pose.position);
  const inv=matrix.clone().invert();
  const start:[number,number,number]=[-7.62,.85,-.98]; // observed rounded live mini-map position
  const stand=new THREE.Vector3().fromArray(start).applyMatrix4(inv).toArray();
  const seat=sofaSeatLocalPose(stand,sofa)!;
  const world=(local:SeatPoint)=>new THREE.Vector3().fromArray(local).applyMatrix4(matrix).toArray();
  const target=world(seat);
  const waypoint=modernSeatContactWaypoint(stand,seat,sofa,cushion,arms);
  assert.ok(waypoint,'actual prototype named parts should permit a front contact arc');
  return {prototype,sofa,cushion,arms,start,stand,seat,world,inv,matrix,target,waypoint,mid:world(waypoint)};
}

// Reproduce the observed obstructing coffee table from authored GLTF accessor
// bounds + node transforms and the current source placement. A full wall-box
// subset is deliberately conservative; actual runtime also checks all visible
// room objects and doors on both legs.
function actualTableAndWalls() {
  const spec=MASTER_ASSET_CATALOG.coffee_table;
  const gltf=JSON.parse(readFileSync('public'+spec.url,'utf8'));
  const pieces:THREE.Box3[]=[];
  function visit(i:number,parent:THREE.Matrix4) {
    const n=gltf.nodes[i];
    const m=n.matrix?new THREE.Matrix4().fromArray(n.matrix):new THREE.Matrix4().compose(
      new THREE.Vector3().fromArray(n.translation??[0,0,0]),new THREE.Quaternion().fromArray(n.rotation??[0,0,0,1]),new THREE.Vector3().fromArray(n.scale??[1,1,1]));
    m.premultiply(parent);
    if(n.mesh!==undefined) for(const p of gltf.meshes[n.mesh].primitives) {
      const a=gltf.accessors[p.attributes.POSITION];
      pieces.push(new THREE.Box3(new THREE.Vector3().fromArray(a.min),new THREE.Vector3().fromArray(a.max)).applyMatrix4(m));
    }
    for(const child of n.children??[])visit(child,m);
  }
  for(const i of gltf.scenes[gltf.scene??0].nodes)visit(i,new THREE.Matrix4());
  const raw=pieces.reduce((a,b)=>a.union(b),new THREE.Box3());
  const size=raw.getSize(new THREE.Vector3()).toArray(),k=Math.min(...spec.targetDimsM.map((v,i)=>v/size[i]));
  const center=raw.getCenter(new THREE.Vector3());center.y=raw.min.y;
  const table=LOWER_GF_FURNITURE.find(f=>f.id==='g13_ctable')!;
  const m=new THREE.Matrix4().makeRotationY(table.rotY).setPosition(...table.position);
  const boxes:WalkCollisionBox[]=pieces.map((b,i)=>{
    b.min.sub(center).multiplyScalar(k);b.max.sub(center).multiplyScalar(k);b.applyMatrix4(m);
    const c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());
    return{id:'coffee-'+i,cx:c.x,cz:c.z,hx:s.x/2,hz:s.z/2,minY:b.min.y,maxY:b.max.y};
  });
  for(const w of LOWER_GF_WALLS)boxes.push(segmentCollisionBox(w.id,...w.start,...w.end,(w.thicknessM??.132)+.06));
  return boxes;
}
test('actual failed near-right source pose: straight route rejects, two contact legs clear same table/walls both directions',()=>{
  const f=actualFixture(),boxes=actualTableAndWalls(),floor=lowerGfFloorYAt(f.start[0],f.start[2]);
  assert.equal(seatPathClear(f.start,f.target,boxes,floor),false);
  assert.equal(seatPathClear(f.start,f.mid,boxes,floor),true);
  assert.equal(seatPathClear(f.mid,f.start,boxes,floor),true);
  assert.equal(seatContactSegmentClear(f.mid,f.target,boxes,floor),true);
  assert.equal(seatContactSegmentClear(f.target,f.mid,boxes,floor),true);
  assert.ok(f.waypoint[0]<f.arms[1].xMin-.012);
  assert.ok(f.waypoint[1]>=f.sofa.yMax+.15);
  for(const r of f.prototype.resources)r.dispose();
});
test('far/behind guard stays unchanged; arm projection or low eye route fails closed',()=>{
  const f=actualFixture();
  const far:[number,number,number]=[f.stand[0],f.stand[1],3];
  assert.equal(modernSeatContactWaypoint(far,f.seat,f.sofa,f.cushion,f.arms),null);
  assert.equal(modernSeatContactWaypoint([f.stand[0],f.stand[1],-.9],f.seat,f.sofa,f.cushion,f.arms),null);
  assert.equal(modernSeatContactWaypoint([f.stand[0],.6,f.stand[2]],f.seat,f.sofa,f.cushion,f.arms),null);
  const intrusiveArm={...f.arms[1],xMin:f.cushion.xMax-.14};
  assert.equal(modernSeatContactWaypoint(f.stand,f.seat,f.sofa,f.cushion,[f.arms[0],intrusiveArm]),null);
  assert.equal(seatContactSegmentClear([0,.05,0],[.3,.05,0],[],-.7),false);
  for(const r of f.prototype.resources)r.dispose();
});
test('new obstacle on slide leg rejects both entering and returning; no weakened collision radius',()=>{
  const f=actualFixture(),floor=lowerGfFloorYAt(f.start[0],f.start[2]);
  const o={id:'new-obstacle',cx:(f.mid[0]+f.target[0])/2,cz:(f.mid[2]+f.target[2])/2,hx:.10,hz:.10,minY:floor,maxY:floor+1};
  assert.equal(seatContactSegmentClear(f.mid,f.target,[o],floor),false);
  assert.equal(seatContactSegmentClear(f.target,f.mid,[o],floor),false);
  for(const r of f.prototype.resources)r.dispose();
});


test('max-min arc selector rejects fragile actual start and small variations, accepts only robust shifted access point',()=>{
  const f=actualFixture(),boxes=actualTableAndWalls(),floor=lowerGfFloorYAt(f.start[0],f.start[2]);
  const solve=(dx:number,dz:number)=>{
    const from:[number,number,number]=[f.start[0]+dx,f.start[1],f.start[2]+dz];
    const stand=new THREE.Vector3().fromArray(from).applyMatrix4(f.inv).toArray();
    const seat=sofaSeatLocalPose(stand,f.sofa);
    return seat? {from,stand,seat,arc:chooseModernSeatContactArc(stand,seat,f.sofa,f.cushion,f.arms,f.world,boxes,floor)} : null;
  };
  assert.equal(solve(0,0)?.arc,null);
  assert.equal(solve(-.05,0)?.arc,null);
  assert.equal(solve(.02,0)?.arc,null);
  const shifted=solve(.05,.02)!;
  assert.ok(shifted.arc && shifted.arc.clearance >= SEAT_ARC_MIN_EXTRA_CLEARANCE_M);
  const repeated=solve(.05,.02)!;
  assert.deepEqual(shifted.arc,repeated.arc);
  const mid=f.world(shifted.arc.waypoint),to=f.world(shifted.seat);
  assert.ok(Math.min(seatSegmentExtraClearance(shifted.from,mid,boxes,floor),
    seatSegmentExtraClearance(mid,to,boxes,floor))>=SEAT_ARC_MIN_EXTRA_CLEARANCE_M);
  // Standing movement to shifted point is a separate, ordinary existing
  // collider check with sofa included; never auto-move the visitor.
  const outer=new THREE.Group();outer.matrixAutoUpdate=false;outer.matrix.copy(f.matrix);
  outer.add(f.prototype.content);outer.updateMatrixWorld(true);
  const sofaBoxes:WalkCollisionBox[]=[];
  f.prototype.content.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    const b=new THREE.Box3().setFromObject(o),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());
    sofaBoxes.push({id:o.name,cx:c.x,cz:c.z,hx:s.x/2,hz:s.z/2,minY:b.min.y,maxY:b.max.y});
  });
  assert.equal(walkMoveBlocked(f.start[0],f.start[2],.05,.02,[...boxes,...sofaBoxes],.34,floor),false);
  assert.ok(seatSegmentExtraClearance(shifted.from,shifted.from,[...boxes,...sofaBoxes],floor)>=.02);
  for(const r of f.prototype.resources)r.dispose();
});
