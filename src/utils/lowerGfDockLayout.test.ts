import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {lowerGfDockClearance,lowerGfDockLayoutRequested} from './lowerGfDockLayout';
import {twoBedDockLayoutRequested} from './twoBedDockLayout';

describe('Lower GF dock independent review canary',()=>{
  it('only enables the single explicit Lower GF flag; typical rollback is independent',()=>{
    assert.equal(lowerGfDockLayoutRequested('?lowerGfDock=1'),true);
    assert.equal(lowerGfDockLayoutRequested('?space=lowergf&lowerGfDock=1&interiorDock=0'),true);
    assert.equal(twoBedDockLayoutRequested('?lowerGfDock=1&interiorDock=0'),false);
    for(const s of ['', '?lowerGfDock=0','?lowerGfDock=','?lowerGfDock=true','?lowerGfDock=1&lowerGfDock=1','?lowerGfDock=0&lowerGfDock=1','?interiorDock=1']){
      assert.equal(lowerGfDockLayoutRequested(s),false,s);
    }
  });
  it('maintains an 8px gap over the true rendered dock top at all measured viewport sizes',()=>{
    for(const [bottom,top] of [[844,733],[844,477],[720,502],[900,682],[390,250],[844,844]]){
      const clearance=lowerGfDockClearance(bottom,top);
      assert.ok(bottom-clearance<=top-8);
    }
    assert.equal(lowerGfDockClearance(720,502),226);
    assert.equal(lowerGfDockClearance(844,733),119);
    assert.equal(lowerGfDockClearance(720,501.25),227);
    assert.equal(lowerGfDockClearance(NaN,502),0);
    assert.equal(lowerGfDockClearance(720,Infinity),0);
    assert.equal(lowerGfDockClearance(720,740),0);
  });
});
