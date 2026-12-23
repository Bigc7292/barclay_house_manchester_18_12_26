import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {twoBedDockClearance,twoBedDockLayoutRequested} from './twoBedDockLayout';
describe('two-bed mobile navigation layout',()=>{
  it('defaults and separate rollback fail closed',()=>{
    assert.equal(twoBedDockLayoutRequested(''),true);assert.equal(twoBedDockLayoutRequested('?interiorDock=1'),true);
    for(const s of ['?interiorDock=0','?interiorDock=','?interiorDock=true','?interiorDock=1&interiorDock=1'])assert.equal(twoBedDockLayoutRequested(s),false);
  });
  it('keeps existing walk controls above measured dock for expanded and compact',()=>{
    for(const [bottom,top] of [[844,460],[844,748],[390,250],[690,400],[844,844]]){
      const clearance=twoBedDockClearance(bottom,top);
      assert.ok(bottom-clearance<=top-8);
    }
    assert.equal(twoBedDockClearance(844,748),104);
    assert.equal(twoBedDockClearance(844,460),392);
    assert.equal(twoBedDockClearance(NaN,460),0);
  });
});
