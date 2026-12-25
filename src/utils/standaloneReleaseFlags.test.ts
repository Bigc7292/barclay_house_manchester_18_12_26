import {test} from 'node:test';
import assert from 'node:assert/strict';
import {standalonePhysicalInteractionsRequested} from './standalonePhysicalInteractions';
import {standaloneClearanceRequested} from '../three/standaloneClearanceReview';
import {standaloneNamedDoorsRequested} from '../three/standaloneNamedDoorsReview';
test('verified standalone features default active; each =0 only disables its own group',()=>{
 const matrix=[standalonePhysicalInteractionsRequested,standaloneClearanceRequested,standaloneNamedDoorsRequested];
 const keys=['standalonePhysicalInteractions','standaloneClearanceReview','standaloneNamedDoorsReview'];
 assert.deepEqual(matrix.map(f=>f('?space=interior')), [true,true,true]);
 for(let i=0;i<keys.length;i++){
  assert.deepEqual(matrix.map(f=>f('?'+keys[i]+'=0')),matrix.map((_,j)=>i!==j));
  assert.deepEqual(matrix.map(f=>f('?interiorRelease=0&'+keys[i]+'=1')),[false,false,false]);
  assert.equal(matrix[i]('?'+keys[i]+'=%31'),false);
  assert.equal(matrix[i]('?'+keys[i]+'=1&'+keys[i]+'=1'),false);
 }
 assert.deepEqual(matrix.map(f=>f('?interiorRelease=1&interiorRelease=0')),[false,false,false]);
});
