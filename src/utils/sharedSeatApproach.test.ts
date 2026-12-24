import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseDonorSeatApproach,tvSlotNames} from './sharedUnitInteractions';
const b={xMin:-.83,xMax:.83,zMin:-.35,zMax:.35,yMax:.84};
const identity=(p:readonly[number,number,number])=>p;
test('each unit seat faces its own television and short approach fails closed for far clicks or blocked standing route',()=>{
 assert.deepEqual(tvSlotNames('g12'),['AssetSlot_g12_tv','Furn_g12_tv']);
 assert.deepEqual(tvSlotNames('g11'),['AssetSlot_g11_tv','Furn_g11_tv']);
 assert.equal(chooseDonorSeatApproach([0,1.55,3],b,identity,[],[],0,()=>true,()=>0),null);
 assert.equal(chooseDonorSeatApproach([.35,1.55,.9],b,identity,[],[],0,()=>false,()=>0),null);
 const valid=chooseDonorSeatApproach([.35,1.55,.9],b,identity,[],[],0,()=>true,()=>0);
 assert.ok(valid);assert.ok(Math.hypot(valid.entry[0]-.35,valid.entry[2]-.9)<=.2);
});
