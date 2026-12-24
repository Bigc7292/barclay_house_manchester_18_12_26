import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {interiorRoomClearance} from './interiorRoomClearance';
describe('room HUD relative clearance',()=>{
  it('moves mini-map below measured wrapped room panel in portrait and landscape',()=>{
    for(const [top,bottom,height] of [[79.5,225.5,134],[79.5,126,34],[48,160.25,96],[0,200,188]]){
      const gap=interiorRoomClearance(top,bottom,height);
      assert.ok(gap!==null&&top+gap-bottom>=8);
    }
    assert.equal(interiorRoomClearance(79.5,225.5,134),154);
    assert.equal(interiorRoomClearance(79.5,126,34),55);
    assert.equal(interiorRoomClearance(48,160.25,96),121);
  });
  it('removes inset when clean view or malformed bounds hide panel',()=>{
    assert.equal(interiorRoomClearance(0,0,0),null);
    assert.equal(interiorRoomClearance(79.5,79.5,-1),null);
    assert.equal(interiorRoomClearance(NaN,225,134),null);
    assert.equal(interiorRoomClearance(79,Infinity,134),null);
  });
});
