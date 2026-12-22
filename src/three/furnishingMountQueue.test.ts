import test from 'node:test';
import assert from 'node:assert/strict';
import { createFurnishingMountQueue } from './furnishingMountQueue';

test('completed models are mounted once, active unit first, bounded per take and fair to other units', () => {
  const q=createFurnishingMountQueue(), mounted:string[]=[];
  const slots=['g11_old','g12_next','g13_one','g13_two','g13_three','g13_four','g13_five','g13_six'];
  for(const slotId of slots) assert(q.enqueue({slotId,insert:()=>mounted.push(slotId)}));
  assert.equal(q.size,8);
  for(let i=0;i<8;i++){const next=q.takeOne('g13');assert(next);assert.equal(q.size,7-i);next.insert();}
  assert.deepEqual(mounted,['g13_one','g13_two','g13_three','g13_four','g11_old','g13_five','g13_six','g12_next']);
  assert.equal(q.takeOne('all'),null);
});
test('route priority may change each frame; cancel releases pending and rejects late completion',()=>{
  const q=createFurnishingMountQueue(), logs:string[]=[];
  for(const slotId of ['g11_a','g12_a','g13_a'])q.enqueue({slotId,insert:()=>logs.push(slotId)});
  q.takeOne('g13')?.insert();q.takeOne('g12')?.insert();assert.deepEqual(logs,['g13_a','g12_a']);
  q.cancel();assert.equal(q.size,0);assert.equal(q.takeOne('g11'),null);assert.equal(q.enqueue({slotId:'late',insert:()=>logs.push('late')}),false);assert.deepEqual(logs,['g13_a','g12_a']);
});
