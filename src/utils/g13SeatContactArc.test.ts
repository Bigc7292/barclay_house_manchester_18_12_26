import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { makeG13ModernSofa } from '../three/g13ModernSofa';
import { LOWER_GF_FURNITURE, LOWER_GF_WALLS, lowerGfFloorYAt } from '../data/lowerGfPlan';
import { MASTER_ASSET_CATALOG } from '../data/furnishingManifest';
import { chooseModernSeatAutoApproach, chooseModernSeatContactArc, modernSeatApproachLaneClear, modernSeatContactWaypoint, modernSeatLateralIntent, seatContactSegmentClear, seatPathClear, seatSegmentExtraClearance, SEAT_ARC_MIN_EXTRA_CLEARANCE_M, sofaSeatLocalPose, type SeatContactBounds, type SeatPoint } from './g13Seat';
import { g13SeatFirstCanalWallObb } from './g13SeatWallCollision';
import { circleBoxPenetration, segmentCollisionBox, walkMoveBlocked, type WalkCollisionBox } from './walkCollision';

function actualFixture(soft:boolean|undefined=undefined,sculpted=false) {
  const prototype=soft===undefined?makeG13ModernSofa():makeG13ModernSofa(true,true,soft,sculpted);
  const tex=soft===undefined?[]:Array.from({length:3},()=>new THREE.Texture({width:1024,height:1026} as any));
  if(tex.length){assert.ok(prototype.applyScannedLinen?.({diffuse:tex[0],normal:tex[1],roughness:tex[2]}));prototype.resources.push(...tex);}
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


function firstCanalWallFixture(){
  const wall=LOWER_GF_WALLS.find(w=>w.id==='ext_north_canal')!;
  const opening=wall.openings![0],dx=wall.end[0]-wall.start[0],dz=wall.end[1]-wall.start[1],length=Math.hypot(dx,dz);
  const group=new THREE.Group();group.name='Wall_ext_north_canal';group.position.set(wall.start[0],0,wall.start[1]);group.rotation.y=-Math.atan2(dz,dx);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(length*(opening.t1-opening.t0),opening.bottomY-wall.baseY,wall.thicknessM));
  mesh.position.set(length*(opening.t0+opening.t1)/2,(wall.baseY+opening.bottomY)/2,0);group.add(mesh);group.updateMatrixWorld(true);
  const worldBounds=new THREE.Box3().setFromObject(mesh),c=worldBounds.getCenter(new THREE.Vector3()),size=worldBounds.getSize(new THREE.Vector3());
  const aabb:WalkCollisionBox={id:'source-first-window-lower-aabb',cx:c.x,cz:c.z,hx:size.x/2,hz:size.z/2,minY:worldBounds.min.y,maxY:worldBounds.max.y};
  const exact=g13SeatFirstCanalWallObb(mesh);assert.ok(exact);
  const analytic=segmentCollisionBox(wall.id,...wall.start,...wall.end,wall.thicknessM!+.06);
  return{mesh,group,aabb,exact,analytic};
}

test('recognized first lower canal masonry has exact OBB, fully covered by padded analytic wall; mismatch fails closed',()=>{
  const f=firstCanalWallFixture();
  assert.ok(Math.abs(f.aabb.cx-(-8.2365))<1e-5);
  assert.ok(Math.abs(f.aabb.cz-(-2.5302490655))<1e-5);
  assert.ok(Math.abs(f.aabb.hx-1.25460706655)<1e-5);
  assert.ok(Math.abs(f.aabb.hz-.47306186708)<1e-5);
  assert.ok(Math.abs(f.exact.hz-.15)<1e-5);
  assert.ok(Math.abs(f.exact.rotY!-.2637612326)<1e-5);
  // Decisive actual endpoint: duplicate AABB rejected a physically clear
  // point that is outside the real box even at the unchanged .34m radius.
  const x=-7.897008772898581,z=-1.7520530498194933;
  assert.ok(circleBoxPenetration(x,z,.34,f.aabb)>.03);
  assert.ok(circleBoxPenetration(x,z,.34,f.exact)<-.34);
  assert.ok(circleBoxPenetration(x,z,.34,f.analytic)<-.31);
  // Check every actual geometry vertex against source OBB and the padded
  // continuous analytic wall, not a screen-space approximation.
  const p=f.mesh.geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){
    const v=new THREE.Vector3(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(f.mesh.matrixWorld);
    assert.ok(circleBoxPenetration(v.x,v.z,0,f.exact)>=-1e-6);
    assert.ok(circleBoxPenetration(v.x,v.z,0,f.analytic)>=.029);
  }
  const angle=f.exact.rotY!,dir=[Math.sin(angle),Math.cos(angle)];
  const near=(d:number):SeatPoint=>[f.exact.cx+dir[0]*d,.85,f.exact.cz+dir[1]*d];
  const tangent=near(f.exact.hz+.34);
  assert.ok(Math.abs(circleBoxPenetration(tangent[0],tangent[2],.34,f.exact))<1e-8);
  const solid=near(f.exact.hz+.1),clear=near(f.exact.hz+.5);
  assert.ok(circleBoxPenetration(solid[0],solid[2],.34,f.exact)>.23);
  assert.equal(seatPathClear(clear,solid,[f.exact],-.7),false);
  assert.equal(seatPathClear(solid,clear,[f.exact],-.7),false);
  f.mesh.position.y+=.01;f.group.updateMatrixWorld(true);assert.equal(g13SeatFirstCanalWallObb(f.mesh),null);
  f.mesh.position.y-=.01;f.mesh.scale.z=1.01;f.group.updateMatrixWorld(true);assert.equal(g13SeatFirstCanalWallObb(f.mesh),null);
  f.mesh.scale.z=1;f.group.rotation.y+=.01;f.group.updateMatrixWorld(true);assert.equal(g13SeatFirstCanalWallObb(f.mesh),null);
  f.mesh.geometry.dispose();
});

for(const mode of ['strict','lateral','wall-obb'])test(mode==='wall-obb'?'actual precise click: source wall OBB permits reversible route, duplicate AABB refuses it':mode==='lateral' ? 'observed lateral overrun enters strict guard and returns safely' : 'actual near click has a short, robust, reversible ordinary-standing approach before contact',()=>{
  const lateral=mode!=='strict',wall=mode==='wall-obb'?firstCanalWallFixture():null;
  const f=actualFixture(),boxes=actualTableAndWalls();
  if(wall)boxes.push(wall.exact);
  const clicked:[number,number,number]=wall?[-7.512843880472182,.85,-1.0482466813257567]:lateral?[-7.49,.85,-1.05]:[-7.58,.85,-.98];
  const local=new THREE.Vector3().fromArray(clicked).applyMatrix4(f.inv).toArray();
  const strict=sofaSeatLocalPose(local,f.sofa);
  const seat=strict??modernSeatLateralIntent(local,f.sofa);
  assert.ok(seat);
  if(lateral){
    assert.equal(strict,null);
    assert.equal(chooseModernSeatContactArc(local,seat,f.sofa,f.cushion,f.arms,f.world,boxes,-.7),null);
  }else assert.ok(strict);
  const floor=lowerGfFloorYAt(clicked[0],clicked[2]);
  const outer=new THREE.Group();outer.matrixAutoUpdate=false;outer.matrix.copy(f.matrix);outer.add(f.prototype.content);outer.updateMatrixWorld(true);
  const sofaBoxes:WalkCollisionBox[]=[];
  f.prototype.content.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    const b=new THREE.Box3().setFromObject(o),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());
    sofaBoxes.push({id:o.name,cx:c.x,cz:c.z,hx:s.x/2,hz:s.z/2,minY:b.min.y,maxY:b.max.y});
  });
  const standing=[...boxes,...sofaBoxes], walls=boxes.filter(o=>o.minY===undefined&&o.maxY===undefined);
  const calls:Array<[SeatPoint,SeatPoint]>=[];
  const ordinary=(a:SeatPoint,b:SeatPoint)=>{
    calls.push([a,b]);const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
    if(walkMoveBlocked(a[0],a[2],dx,dz,walls,.36,floor)||walkMoveBlocked(a[0],a[2],dx,dz,sofaBoxes,.34,floor))return false;
    if(len<1e-5)return true;
    const dir=new THREE.Vector3(dx/len,0,dz/len);
    for(const h of [.25,.75,1.25,1.58])for(const side of [-.22,0,.22]){
      const origin=new THREE.Vector3(a[0]-side*dir.z,floor+h,a[2]+side*dir.x);
      if(new THREE.Raycaster(origin,dir,0,len+(side===0?.38:.30)).intersectObjects(f.prototype.colliders,false).length)return false;
    }
    return true;
  };
  const solve=()=>chooseModernSeatAutoApproach(local,seat,f.sofa,f.cushion,f.arms,f.world,boxes,standing,floor,ordinary,lowerGfFloorYAt,lateral);
  const plan=solve();
  assert.ok(plan);
  assert.deepEqual(plan,solve());
  assert.deepEqual(sofaSeatLocalPose(plan.entry,f.sofa),seat);
  if(lateral){
    assert.ok(plan.entry[0]<local[0]);
    assert.equal(chooseModernSeatAutoApproach(local,seat,f.sofa,f.cushion,f.arms,f.world,boxes,standing,floor,ordinary,lowerGfFloorYAt),null);
  }
  const entry=f.world(plan.entry),waypoint=f.world(plan.waypoint),target=f.world(seat);
  assert.ok(Math.hypot(entry[0]-clicked[0],entry[2]-clicked[2])<=.20);
  assert.ok(plan.clearance>=SEAT_ARC_MIN_EXTRA_CLEARANCE_M);
  assert.ok(modernSeatApproachLaneClear(clicked,entry,standing,floor,ordinary));
  assert.ok(modernSeatApproachLaneClear(entry,clicked,standing,floor,ordinary));
  assert.ok(seatPathClear(entry,waypoint,boxes,floor)&&seatPathClear(waypoint,entry,boxes,floor));
  assert.ok(seatContactSegmentClear(waypoint,target,boxes,floor)&&seatContactSegmentClear(target,waypoint,boxes,floor));
  assert.ok(calls.length>1);
  if(wall){
    const originalBoxes=boxes.map(b=>b===wall.exact?wall.aabb:b);
    const originalStanding=standing.map(b=>b===wall.exact?wall.aabb:b);
    assert.equal(chooseModernSeatAutoApproach(local,seat,f.sofa,f.cushion,f.arms,f.world,originalBoxes,originalStanding,floor,ordinary,lowerGfFloorYAt,lateral),null);
    // A genuinely occupied approach remains refused; original obstacle
    // policy applies both directions even with exact rotated geometry.
    const block:WalkCollisionBox={id:'test-actual-blocker',cx:entry[0],cz:entry[2],hx:.2,hz:.2,minY:floor,maxY:floor+1};
    assert.equal(modernSeatApproachLaneClear(clicked,entry,[...standing,block],floor,ordinary),false);
    assert.equal(modernSeatApproachLaneClear(entry,clicked,[...standing,block],floor,ordinary),false);
    wall.mesh.geometry.dispose();
  }
  // A fresh reverse-route obstruction must stop the approach/return.
  assert.equal(modernSeatApproachLaneClear(clicked,entry,standing,floor,(a)=>Math.abs(a[0]-clicked[0])<1e-6),false);
  assert.equal(chooseModernSeatAutoApproach(local,seat,f.sofa,f.cushion,f.arms,f.world,boxes,standing,floor,()=>false,lowerGfFloorYAt,lateral),null);
  const far:[number,number,number]=[local[0],local[1],3];
  assert.equal(chooseModernSeatAutoApproach(far,seat,f.sofa,f.cushion,f.arms,f.world,boxes,standing,floor,()=>true,lowerGfFloorYAt,lateral),null);
  assert.equal(modernSeatApproachLaneClear(clicked,[clicked[0]+.201,clicked[1],clicked[2]],[],floor,()=>true),false);
  for(const r of f.prototype.resources)r.dispose();
});


test('lateral intent is at most 60mm beyond both old guard and outer edge, with original front and floor limits',()=>{
  const f=actualFixture(),b=f.sofa;
  const center=(b.xMin+b.xMax)/2,x=center+(b.xMax-b.xMin)*.22,z=b.zMax+.5;
  const valid:SeatPoint=[x+.50,1.55,z];
  assert.ok(modernSeatLateralIntent(valid,b));
  assert.equal(sofaSeatLocalPose(valid,b),null);
  assert.equal(modernSeatLateralIntent([x+.521,1.55,z],b),null);
  assert.equal(modernSeatLateralIntent([b.xMax+.061,1.55,z],b),null);
  // A narrower (but valid) sofa isolates the independent outer-edge cap.
  const edgeBound={...b,xMin:-.78,xMax:.78};
  assert.ok(modernSeatLateralIntent([.839,1.55,z],edgeBound));
  assert.equal(modernSeatLateralIntent([.841,1.55,z],edgeBound),null); // within .52 from seat, but >60mm outside edge
  assert.equal(modernSeatLateralIntent([valid[0],1.55,b.zMax+.851],b),null);
  assert.equal(modernSeatLateralIntent([valid[0],1.55,b.zMax+.339],b),null);
  assert.equal(modernSeatLateralIntent([valid[0],1.55,b.zMin-.2],b),null);
  assert.equal(modernSeatLateralIntent([valid[0],1.44,z],b),null);
  for(const r of f.prototype.resources)r.dispose();
});


test('soft visual opt-in preserves exact G13 OBB seat route and original ordinary raycast, even after shared linen maps',()=>{
  const start:SeatPoint=[-7.512843880472182,.85,-1.0482466813257567];
  const wall=firstCanalWallFixture(),boxes=[...actualTableAndWalls(),wall.exact];
  const solve=(soft:boolean,sculpted=false)=>{
    const f=actualFixture(soft,sculpted),floor=lowerGfFloorYAt(start[0],start[2]),local=new THREE.Vector3().fromArray(start).applyMatrix4(f.inv).toArray();
    const seat=modernSeatLateralIntent(local,f.sofa)!;assert.ok(seat);
    const outer=new THREE.Group();outer.matrixAutoUpdate=false;outer.matrix.copy(f.matrix);outer.add(f.prototype.content);outer.updateMatrixWorld(true);
    const sofaBoxes:WalkCollisionBox[]=[];
    // Mirrors seatObstacles(true): existing proxies remain exact, all visible
    // soft shells/seams are contained, and original named contact parts stay.
    f.prototype.content.traverse(o=>{if(!(o instanceof THREE.Mesh)||!o.visible)return;const b=new THREE.Box3().setFromObject(o),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());sofaBoxes.push({id:o.name,cx:c.x,cz:c.z,hx:s.x/2,hz:s.z/2,minY:b.min.y,maxY:b.max.y});});
    const standing=[...boxes,...sofaBoxes],wallBoxes=boxes.filter(o=>o.minY===undefined&&o.maxY===undefined),collidableBoxes=f.prototype.colliders.map(o=>{const b=new THREE.Box3().setFromObject(o),c=b.getCenter(new THREE.Vector3()),s=b.getSize(new THREE.Vector3());return{id:o.name,cx:c.x,cz:c.z,hx:s.x/2,hz:s.z/2,minY:b.min.y,maxY:b.max.y};});
    const ordinary=(a:SeatPoint,b:SeatPoint)=>{
      const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
      if(walkMoveBlocked(a[0],a[2],dx,dz,wallBoxes,.36,floor)||walkMoveBlocked(a[0],a[2],dx,dz,collidableBoxes,.34,floor))return false;
      if(len<1e-5)return true;const dir=new THREE.Vector3(dx/len,0,dz/len);
      for(const h of [.25,.75,1.25,1.58])for(const side of [-.22,0,.22]){
        const origin=new THREE.Vector3(a[0]-side*dir.z,floor+h,a[2]+side*dir.x);
        if(new THREE.Raycaster(origin,dir,0,len+(side===0?.38:.30)).intersectObjects(f.prototype.colliders,false).length)return false;}
      return true;
    };
    const plan=chooseModernSeatAutoApproach(local,seat,f.sofa,f.cushion,f.arms,f.world,boxes,standing,floor,ordinary,lowerGfFloorYAt,true);assert.ok(plan);
    const entry=f.world(plan.entry),mid=f.world(plan.waypoint),to=f.world(seat);
    assert.ok(modernSeatApproachLaneClear(entry,start,standing,floor,ordinary)&&seatPathClear(mid,entry,boxes,floor)&&seatContactSegmentClear(to,mid,boxes,floor));
    const result={plan,entry,mid,to};for(const r of f.prototype.resources)r.dispose();return result;
  };
  const baseline=solve(false);assert.deepEqual(solve(true),baseline);assert.deepEqual(solve(true,true),baseline);wall.mesh.geometry.dispose();
});
