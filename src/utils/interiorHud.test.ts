import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import {interiorHudRequested,interiorHudShortcutAllowed} from './interiorHud';
const h={code:'KeyH',repeat:false,altKey:false,ctrlKey:false,metaKey:false,shiftKey:false,isComposing:false,defaultPrevented:false};
describe('clean interior HUD review flag and shortcut',()=>{
  it('requires a single explicit opt-in, independent of both dock flags',()=>{
    assert.equal(interiorHudRequested('?interiorHud=1&lowerGfDock=0&interiorDock=1'),true);
    for(const q of ['','?interiorHud=0','?interiorHud=','?interiorHud=true','?interiorHud=1&interiorHud=1','?lowerGfDock=1','?interiorDock=1'])assert.equal(interiorHudRequested(q),false,q);
  });
  it('permits plain H only outside editing and dialogs',()=>{
    assert.equal(interiorHudShortcutAllowed(h,false,false),true);
    assert.equal(interiorHudShortcutAllowed(h,true,false),false);
    assert.equal(interiorHudShortcutAllowed(h,false,true),false);
    for(const key of ['repeat','altKey','ctrlKey','metaKey','shiftKey','isComposing','defaultPrevented'] as const){
      assert.equal(interiorHudShortcutAllowed({...h,[key]:true},false,false),false,key);
    }
    assert.equal(interiorHudShortcutAllowed({...h,code:'KeyW'},false,false),false);
  });
});
