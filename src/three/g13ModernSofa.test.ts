import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LOWER_GF_FURNITURE, LOWER_GF_WALLS, lowerGfFloorYAt } from '../data/lowerGfPlan';
import { G13_CURRENT_SOFA_ENVELOPE, G13_PROTOTYPE_BLUE, g13ModernSofaRequested, makeG13ModernSofa, useG13ModernSofa } from './g13ModernSofa';
import { seatPathClear, sofaSeatLocalPose } from '../utils/g13Seat';
import { placementCollisionBox, segmentCollisionBox } from '../utils/walkCollision';

const almost = (a: number,b:number) => assert.ok(Math.abs(a-b)<1e-6, `${a} !== ${b}`);
test('modern sofa review exact flag and slot: G11/G12/typical unchanged', () => {
  for (const q of ['', '?g13ModernSofaReview=0', '?g13ModernSofaReview=%31', '?%6713ModernSofaReview=1', '?g13ModernSofaReview=1&g13ModernSofaReview=1']) assert.equal(g13ModernSofaRequested(q),false);
  assert.equal(g13ModernSofaRequested('?g13ModernSofaReview=1'),true);
  for(const id of ['g11_sofa','g12_sofa','tb_sofa','g13_ctable']) assert.equal(useG13ModernSofa(id,true),false);
  assert.equal(useG13ModernSofa('g13_sofa',false),false);
  assert.equal(useG13ModernSofa('g13_sofa',true),true);
});
test('two seats, backs, arms, four feet and procedural cloth fit exact rendered donor envelope', () => {
  const p=makeG13ModernSofa();
  const b=new THREE.Box3().setFromObject(p.content), dims=b.getSize(new THREE.Vector3()).toArray();
  dims.forEach((v,i)=>almost(v,G13_CURRENT_SOFA_ENVELOPE[i])); almost(b.min.y,0);
  almost(b.min.x+b.max.x,0); almost(b.min.z+b.max.z,0);
  const meshes=p.content.children as THREE.Mesh[];
  assert.equal(meshes.filter(m=>/^Sofa_Seat_/.test(m.name)).length,2);
  assert.equal(meshes.filter(m=>/^Sofa_Back_Cushion_/.test(m.name)).length,2);
  assert.equal(meshes.filter(m=>/^Sofa_Arm_/.test(m.name)).length,2);
  assert.equal(meshes.filter(m=>/^Sofa_Tapered_Wood_Foot_/.test(m.name)).length,4);
  assert.equal(p.colliders.length,8);
  const seat=meshes.find(m=>m.name==='Sofa_Seat_R')!;
  assert.ok(p.colliders.includes(seat));
  const fabric=seat.material as THREE.MeshPhysicalMaterial;
  assert.equal(fabric.color.getHex(),G13_PROTOTYPE_BLUE);assert.equal(fabric.metalness,0);
  assert.ok(fabric.normalMap instanceof THREE.DataTexture);
  assert.equal(fabric.map,null);assert.equal(fabric.roughnessMap,null);
  assert.ok(fabric.normalMap.image.data instanceof Uint8Array);
  for(const resource of p.resources) resource.dispose();
});
test('prototype retains existing placement and has seat/restore candidate path in source table/wall subset', () => {
  const src=LOWER_GF_FURNITURE.find(f=>f.id==='g13_sofa')!;
  const coffee=LOWER_GF_FURNITURE.find(f=>f.id==='g13_ctable')!;
  const p=makeG13ModernSofa(), outer=new THREE.Group();
  outer.name='Furn_g13_sofa';outer.position.fromArray(src.position);outer.rotation.y=src.rotY;
  // Outer placement scale must remain in metres: only internal content fitted.
  outer.add(p.content);outer.updateMatrixWorld(true);
  assert.deepEqual(outer.position.toArray(),[-8.598,-.7,-1.821]);assert.equal(outer.rotation.y,.2638);
  assert.deepEqual(outer.scale.toArray(),[1,1,1]);
  const localMin=new THREE.Vector3(-G13_CURRENT_SOFA_ENVELOPE[0]/2,0,-G13_CURRENT_SOFA_ENVELOPE[2]/2);
  const localMax=new THREE.Vector3(G13_CURRENT_SOFA_ENVELOPE[0]/2,.84,G13_CURRENT_SOFA_ENVELOPE[2]/2);
  const obstacles=LOWER_GF_WALLS.map(w=>segmentCollisionBox(w.id,...w.start,...w.end,(w.thicknessM??.132)+.06));
  obstacles.push(placementCollisionBox('source-coffee-envelope',coffee.position,[1.14,.43,.72],coffee.rotY,1));
  let safe=0;
  for(let x=-1.25;x<=1.25;x+=.05) for(let z=.65;z<=1.4;z+=.05){
    const stand=[x,1.55,z] as const;
    const seat=sofaSeatLocalPose(stand,{xMin:localMin.x,xMax:localMax.x,zMin:localMin.z,zMax:localMax.z,yMax:localMax.y});
    if(!seat)continue;
    assert.ok(seat[1]>localMax.y+.14);
    const from=outer.localToWorld(new THREE.Vector3().fromArray(stand)).toArray();
    const to=outer.localToWorld(new THREE.Vector3().fromArray(seat)).toArray();
    const floor=lowerGfFloorYAt(from[0],from[2]);
    if(seatPathClear(from,to,obstacles,floor)&&seatPathClear(to,from,obstacles,floor)) safe++;
  }
  assert.ok(safe>0);
  for(const resource of p.resources) resource.dispose();
});
