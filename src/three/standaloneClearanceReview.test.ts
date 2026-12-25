import * as THREE from 'three';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {standaloneClearanceRequested,STANDALONE_CLEARANCE_GROUPS,standaloneClearanceOffset,standaloneClearanceBox,originalStandalonePlacement,exactLegacyDiningChair} from './standaloneClearanceReview';
import {typicalWalkBoxes} from './typicalUnitInteractions';
test('private clearance flag exact, original manifest unmodified',()=>{
 assert.ok(standaloneClearanceRequested('?standaloneClearanceReview=1'));
 for(const q of ['', '?standaloneClearanceReview=%31','?standaloneClearanceReview=1&standaloneClearanceReview=0'])assert.equal(standaloneClearanceRequested(q),false);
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
