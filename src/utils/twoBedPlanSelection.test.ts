import test from 'node:test';
import assert from 'node:assert/strict';
import {selectTwoBedPlanRoom} from './twoBedPlanSelection';
test('unavailable 3D room selection stays in 2D and changes only its highlight',()=>{
  const calls:string[]=[];
  selectTwoBedPlanRoom(true,'i_bed1',p=>calls.push('highlight:'+p),p=>calls.push('navigate:'+p),()=>calls.push('close'));
  assert.deepEqual(calls,['highlight:i_bed1']);
});
test('normal 3D selection still enters the selected room and closes the sheet',()=>{
  const calls:string[]=[];
  selectTwoBedPlanRoom(false,'i_kitchen',p=>calls.push('highlight:'+p),p=>calls.push('navigate:'+p),()=>calls.push('close'));
  assert.deepEqual(calls,['navigate:i_kitchen','close']);
});
