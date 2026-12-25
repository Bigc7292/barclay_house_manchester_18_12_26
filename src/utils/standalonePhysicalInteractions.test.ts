import {test} from 'node:test';
import assert from 'node:assert/strict';
import {standalonePhysicalInteractionsRequested,standalonePhysicalRoom,standaloneWardrobeId,standaloneFridgeRoom} from './standalonePhysicalInteractions';
test('public default and independent strict rollback',()=>{
 assert.equal(standalonePhysicalInteractionsRequested('?standalonePhysicalInteractions=1'),true);
 assert.equal(standalonePhysicalInteractionsRequested(''),true);
 for(const q of ['?standalonePhysicalInteractions=0','?interiorRelease=0','?interiorRelease=0&standalonePhysicalInteractions=1','?standalonePhysicalInteractions=%31','?standalonePhysicalInteractions=1&standalonePhysicalInteractions=0'])assert.equal(standalonePhysicalInteractionsRequested(q),false);
});
test('physical bedroom ownership and open-plan fridge area are independent of camera preset',()=>{
 for(const [x,z,id] of [[-2.15,-2.1,'tb_bed1_wardrobe'],[1.8,-3.1,'tb_bed2_wardrobe']] as const)assert.equal(standaloneWardrobeId(standalonePhysicalRoom(x,z,true,false)),id);
 assert.equal(standaloneFridgeRoom(standalonePhysicalRoom(1.43,2.14,true,false)),true);
 assert.equal(standaloneFridgeRoom(standalonePhysicalRoom(2.6,2.9,true,false)),true);
 assert.equal(standaloneFridgeRoom(standalonePhysicalRoom(-.75,3.95,true,false)),false);
 for(const [x,z,walk,fly] of [[-2.15,-2.1,false,false],[-2.15,-2.1,true,true],[NaN,-2.1,true,false],[20,20,true,false]] as const)assert.equal(standalonePhysicalRoom(x,z,walk,fly),null);
});
