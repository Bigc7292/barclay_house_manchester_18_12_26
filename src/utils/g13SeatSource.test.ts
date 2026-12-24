import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LOWER_GF_FURNITURE, LOWER_GF_WALLS, lowerGfFloorYAt } from '../data/lowerGfPlan';
import { MASTER_ASSET_CATALOG } from '../data/furnishingManifest';
import { sofaSeatLocalPose, seatPathClear } from './g13Seat';
import { segmentCollisionBox, type WalkCollisionBox } from './walkCollision';

// Read authored GLTF position accessor bounds and node transforms; no renderer,
// network, external asset access or fabricated layout. Matches uniform-box
// bottom-center fit for the two current donor slots.
function donorBounds(key: 'sofa_main' | 'coffee_table') {
  const spec = MASTER_ASSET_CATALOG[key];
  const g = JSON.parse(readFileSync('public' + spec.url, 'utf8'));
  const pieces: THREE.Box3[] = [];
  function visit(index: number, parent: THREE.Matrix4) {
    const n = g.nodes[index];
    const mat = n.matrix ? new THREE.Matrix4().fromArray(n.matrix) : new THREE.Matrix4().compose(
      new THREE.Vector3().fromArray(n.translation ?? [0,0,0]),
      new THREE.Quaternion().fromArray(n.rotation ?? [0,0,0,1]),
      new THREE.Vector3().fromArray(n.scale ?? [1,1,1]));
    mat.premultiply(parent);
    if (n.mesh !== undefined) for (const p of g.meshes[n.mesh].primitives) {
      const accessor = g.accessors[p.attributes.POSITION];
      pieces.push(new THREE.Box3(new THREE.Vector3().fromArray(accessor.min), new THREE.Vector3().fromArray(accessor.max)).applyMatrix4(mat));
    }
    for (const child of n.children ?? []) visit(child, mat);
  }
  for (const i of g.scenes[g.scene].nodes) visit(i, new THREE.Matrix4());
  const raw = pieces.reduce((bb, p) => bb.union(p), new THREE.Box3());
  const size = raw.getSize(new THREE.Vector3()).toArray();
  assert.equal(spec.fitMode,'uniform_box');
  assert.equal(spec.anchorMode,'bottom_center');
  const k = Math.min(...spec.targetDimsM.map((v,i) => v/size[i]));
  const center = raw.getCenter(new THREE.Vector3()); center.y = raw.min.y;
  for (const p of pieces) { p.min.sub(center).multiplyScalar(k); p.max.sub(center).multiplyScalar(k); }
  return { pieces, fitted: pieces.reduce((bb,p) => bb.union(p), new THREE.Box3()) };
}

test('source sofa donor has at least one near-front eye approach clear of current coffee table and full wall boxes', () => {
  const sofa = LOWER_GF_FURNITURE.find(f => f.id === 'g13_sofa')!;
  const table = LOWER_GF_FURNITURE.find(f => f.id === 'g13_ctable')!;
  const sm = new THREE.Matrix4().makeRotationY(sofa.rotY).setPosition(...sofa.position);
  const tm = new THREE.Matrix4().makeRotationY(table.rotY).setPosition(...table.position);
  const sb = donorBounds('sofa_main').fitted;
  const tableBoxes = donorBounds('coffee_table').pieces;
  const boxes: WalkCollisionBox[] = tableBoxes.map((p,i) => {
    const b=p.clone().applyMatrix4(tm), c=b.getCenter(new THREE.Vector3()), size=b.getSize(new THREE.Vector3());
    return {id:'coffee-'+i,cx:c.x,cz:c.z,hx:size.x/2,hz:size.z/2,minY:b.min.y,maxY:b.max.y};
  });
  // Full wall segments are deliberately conservative for this local check.
  for(const wall of LOWER_GF_WALLS) boxes.push(segmentCollisionBox(wall.id,...wall.start,...wall.end,(wall.thicknessM??.132)+.06));
  let safe = 0;
  for(let x=-1.25;x<=1.25;x+=.05) for(let z=.65;z<=1.4;z+=.05) {
    const stand=[x,1.55,z] as const;
    const seat=sofaSeatLocalPose(stand,{xMin:sb.min.x,xMax:sb.max.x,zMin:sb.min.z,zMax:sb.max.z,yMax:sb.max.y});
    if(!seat) continue;
    const from=new THREE.Vector3().fromArray(stand).applyMatrix4(sm).toArray();
    const to=new THREE.Vector3().fromArray(seat).applyMatrix4(sm).toArray();
    const floor=lowerGfFloorYAt(from[0],from[2]);
    if(seatPathClear(from,to,boxes,floor) && seatPathClear(to,from,boxes,floor)) safe++;
  }
  assert.ok(safe > 0, 'No safe near-front approach found in source sofa/table/wall subset');
});
