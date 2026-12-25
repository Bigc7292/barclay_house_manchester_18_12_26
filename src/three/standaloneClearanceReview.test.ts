import * as THREE from 'three';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {standaloneClearanceRequested,STANDALONE_CLEARANCE_GROUPS,standaloneClearanceOffset,standaloneClearanceBox,standaloneClearanceYaw,originalStandalonePlacement,exactLegacyDiningChair,exactStandaloneBed2Walls} from './standaloneClearanceReview';
import {typicalWalkBoxes} from './typicalUnitInteractions';
test('public clearance default and strict rollback, original manifest unmodified',()=>{
 assert.ok(standaloneClearanceRequested('?standaloneClearanceReview=1'));
 assert.equal(standaloneClearanceRequested(''),true);
 for(const q of ['?standaloneClearanceReview=0','?interiorRelease=0','?interiorRelease=0&standaloneClearanceReview=1','?standaloneClearanceReview=%31','?standaloneClearanceReview=1&standaloneClearanceReview=0'])assert.equal(standaloneClearanceRequested(q),false);
 assert.deepEqual(originalStandalonePlacement('tb_bed2_wardrobe')?.position,[.12,0,-1.62]);
 assert.deepEqual(originalStandalonePlacement('tb_bed2_mirror')?.position,[1.22,.34,-1.48]);
 const ids=STANDALONE_CLEARANCE_GROUPS.flat();assert.equal(new Set(ids).size,8);
 for(const id of ids)assert.ok(originalStandalonePlacement(id)&&standaloneClearanceOffset(id));
});
test('only exact scoped boxes shift, preserving all dimensions, angle, height and non-target identity',()=>{
 const boxes=typicalWalkBoxes();
 const moved=boxes.map(standaloneClearanceBox);
 for(let i=0;i<boxes.length;i++){
  const before=boxes[i],after=moved[i],offset=standaloneClearanceOffset(before.id);
  if(!offset)assert.equal(before,after);
  else assert.deepEqual(after,{...before,cx:before.cx+offset[0],cz:before.cz+offset[1]});
 }
 assert.deepEqual(moved.filter((b,i)=>b!==boxes[i]).map(b=>b.id).sort(),['tb_bed2_wardrobe','tb_dining_table','tb_dining_chair_0','tb_dining_chair_1','tb_dining_chair_2','tb_dining_chair_3'].sort());
});

test('exact GLTFLoader multi-primitive original chair group only; never arbitrary group or ambiguous identity',()=>{
 const group=new THREE.Group();group.name='Dining_chair_odger_1';
 const shell=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({name:'Chair_shell_cream_baked'}));shell.name='Legs';
 const legs=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({name:'Chair_legs_black_baked'}));legs.name='Legs_1';group.add(shell,legs);
 const map=new Map([[group.name,[group]]]);
 assert.equal(exactLegacyDiningChair(map,'tb_dining_chair_1'),group);
 assert.equal(exactLegacyDiningChair(map,'tb_dining_chair_0'),null);
 assert.equal(exactLegacyDiningChair(new Map([[group.name,[group,group.clone()]]]),'tb_dining_chair_1'),null);
 const extra=new THREE.Mesh();group.add(extra);assert.equal(exactLegacyDiningChair(map,'tb_dining_chair_1'),null);group.remove(extra);
 shell.material.name='wrong';assert.equal(exactLegacyDiningChair(map,'tb_dining_chair_1'),null);
});

test('exact measured sloped partition identities and minimal wardrobe/mirror target',()=>{
 const west=new THREE.Mesh(new THREE.BoxGeometry(3.1804757657827216,2.999937603579677,.11997033742812721));west.name='Wall_bed1_bed2';west.position.set(-.7211875915527344,1.5,-2.6934149265289307);west.rotation.y=-1.4315173497484268;
 const south=new THREE.Mesh(new THREE.BoxGeometry(1.8298287910633335,3,.12012085329105841));south.name='Wall_bed2_south001';south.position.set(1.3882737159729004,1.5,-1.3571479320526123);south.rotation.y=.12565029994405258;
 const nodes=new Map([[west.name,[west]],[south.name,[south]]]);assert.ok(exactStandaloneBed2Walls(nodes));
 const ward=originalStandalonePlacement('tb_bed2_wardrobe')!,wo=standaloneClearanceOffset(ward.id)!;
 assert.ok(Math.abs(ward.position[0]+wo[0]-.85)<1e-8&&Math.abs(ward.position[2]+wo[1]+1.73)<1e-8);
 assert.equal(standaloneClearanceYaw(ward.id),null);
 const mir=originalStandalonePlacement('tb_bed2_mirror')!,mo=standaloneClearanceOffset(mir.id)!;
 const pos=[mir.position[0]+mo[0],mir.position[2]+mo[1]],yaw=standaloneClearanceYaw(mir.id)!;
 const normal=[Math.sin(yaw),Math.cos(yaw)];
 const clearance=(pos[0]-west.position.x)*normal[0]+(pos[1]-west.position.z)*normal[1]-.11997033742812721/2-.045/2;
 assert.ok(Math.abs(clearance-.006)<1e-9);
 west.position.x+=.01;assert.equal(exactStandaloneBed2Walls(nodes),false);
});
