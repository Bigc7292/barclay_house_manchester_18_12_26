import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { LOWER_GF_DOORS, LOWER_GF_FURNITURE, LOWER_GF_PRESETS, LOWER_GF_ROOMS, LOWER_GF_WALLS, WALL_TYPE_SPECS, lowerGfFloorYAt } from './lowerGfPlan';

const kitchen=LOWER_GF_PRESETS.g13_kitchen;
const [x,y,z]=kitchen.p;
const floor=lowerGfFloorYAt(x,z);
function insidePolygon(x:number,z:number,poly:ReadonlyArray<readonly [number,number]>) {
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,az]=poly[i],[bx,bz]=poly[j];
    if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  }
  return inside;
}
function localXZ(px:number,pz:number,position:readonly [number,number,number],rotation:number) {
  const dx=px-position[0],dz=pz-position[2],c=Math.cos(rotation),s=Math.sin(rotation);
  return [c*dx-s*dz,s*dx+c*dz] as const;
}
function rectangleDistance(local:readonly [number,number],halfX:number,halfZ:number) {
  return Math.hypot(Math.max(0,Math.abs(local[0])-halfX),Math.max(0,Math.abs(local[1])-halfZ));
}
function segmentDistance(px:number,pz:number,a:readonly [number,number],b:readonly [number,number]){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((px-a[0])*dx+(pz-a[1])*dz)/(dx*dx+dz*dz)));
  return Math.hypot(px-a[0]-t*dx,pz-a[1]-t*dz);
}

test('G13 kitchen moves only the standing camera spawn, retains its existing aim and known lounge pose',()=>{
  assert.deepEqual(kitchen.p,[-5.7,.85,.9]);
  assert.deepEqual(kitchen.t,[-4.7,.2,-1.2]);
  assert.equal(kitchen.f,70);
  assert.equal(kitchen.unit,'g13'); assert.equal(kitchen.floorLevel,'-0.700');
  assert.deepEqual(kitchen.planPinPct,[21.8,48]);
  assert.deepEqual(LOWER_GF_PRESETS.g13_lounge.p,[-6.3,.85,.6]);
  assert.deepEqual(LOWER_GF_PRESETS.g13_lounge.t,[-8.8,.2,-.9]);
  assert.equal(floor,-.7); assert.ok(Math.abs(y-(floor+1.55))<1e-9);
  const room=LOWER_GF_ROOMS.find(r=>r.id==='g13_living')!;
  assert.ok(insidePolygon(x,z,room.polygonXZ));
});

test('G13 kitchen candidate clears conservative dining fallback, counter run, wall and door sweep envelopes',()=>{
  const table=LOWER_GF_FURNITURE.find(f=>f.id==='g13_dining')!;
  // Actual fitted table half-depth .42, half-length .67; old direct spawn above it.
  assert.equal(rectangleDistance(localXZ(-6.4,-.4,table.position,table.rotY),.67,.42),0);
  assert.ok(rectangleDistance(localXZ(x,z,table.position,table.rotY),.67,.42)>.25);
  // Procedural fallback tabletop spans .62x.42 half extents; chairs at ±.31/±.53
  // with max seat/back half extents ~.24/.25; loaded chair upper bound ≤.23/.26
  // and offsets ±.32/±.52. Pad both conservatively, not exact mesh occupancy.
  assert.ok(rectangleDistance(localXZ(x,z,table.position,table.rotY),.72,.82)>.25);
  const counter=LOWER_GF_FURNITURE.find(f=>f.id==='g13_kitchen')!;
  assert.equal(counter.lengthM,2.6);
  // Conservative envelope of full procedural counter, irrespective of appliance bays:
  // worktop len+.02, depth .65, upstand, doors/handles and .72-depth shadow.
  assert.ok(rectangleDistance(localXZ(x,z,counter.position,counter.rotY),counter.lengthM/2+.08,.40)>.25);
  for(const wall of LOWER_GF_WALLS){
    const half=(wall.thicknessM??WALL_TYPE_SPECS[wall.wallType].thicknessMm/1000)/2;
    assert.ok(segmentDistance(x,z,wall.start,wall.end)-half>.25,`Near ${wall.id}`);
  }
  // Entire leaf swing disk is a conservative bound including both closed and open
  // states, leaf depth/handles; do not rely on initialOpen for spawn clearance.
  for(const door of LOWER_GF_DOORS.filter(d=>d.id.startsWith('g13_'))){
    assert.ok(Math.hypot(x-door.hinge[0],z-door.hinge[2])-(door.width+.08)>.25,`Near ${door.id}`);
  }
});

test('actual fitted dining-table triangle hits original body column, misses current kitchen spawn',()=>{
  const result=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/qa-lgf-dining-spawn.mjs'],{encoding:'utf8'}));
  assert.equal(result.sha256,'39a3f02e829b35ebabbb167151741a436425faba033f88c8dc110ce44902e283');
  const old=result.results.find((r:{name:string})=>r.name==='frozen-original-g13-kitchen');
  const current=result.results.find((r:{name:string})=>r.name==='current-g13-kitchen');
  assert.deepEqual(old.bodyColumnTopSurfaceHit.point,[-6.4,.05,-.4]);
  assert.equal(current.bodyColumnTopSurfaceHit,null);
  assert.ok(current.horizontal.every((r:{tableOnlyBlocked:boolean})=>!r.tableOnlyBlocked));
});

test('candidate direct camera clears fitted model bounds audit without claiming full triangle scene clearance',()=>{
  const result=JSON.parse(execFileSync(process.execPath,['--import','tsx','scripts/qa-lgf-preset-bounds.mjs'],{encoding:'utf8'}));
  assert.equal(result.fittedSlots,33);assert.equal(result.uniqueModels,10);
  const old=result.results.find((r:{preset:string})=>r.preset==='frozen_original_g13_kitchen');
  const current=result.results.find((r:{preset:string})=>r.preset==='g13_kitchen');
  assert.ok(old.assetAabbHits.some((r:{id:string})=>r.id==='g13_dining'));
  assert.deepEqual(current.wallHits,[]);assert.deepEqual(current.assetAabbHits,[]);
  assert.ok(current.nearestEyeAssetAabb.distanceM>.25);
});
