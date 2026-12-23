import test from 'node:test';
import assert from 'node:assert/strict';
import {bindInteriorPointerOwner,createInteriorPointerOwner,interiorPointerOwnerRequested} from './interiorPointerOwner';
test('pointer owner default; 0/malformed/duplicate rolls back',()=>{
  for(const q of ['?walkPointerOwner=0','?walkPointerOwner=','?walkPointerOwner=2','?walkPointerOwner=1&walkPointerOwner=1'])assert.equal(interiorPointerOwnerRequested(q),false);
  for(const q of ['','?walkPointerOwner=1'])assert.equal(interiorPointerOwnerRequested(q),true);
});
test('owner rejects other contacts and missing capture',()=>{
 const o=createInteriorPointerOwner();assert.equal(o.claim(0),true);assert.equal(o.claim(1),false);assert.equal(o.motion(1,true),'ignore');assert.equal(o.motion(0,true),'move');assert.equal(o.motion(0,false),'reset');assert.equal(o.reset(),0);assert.equal(o.owns(0),false);assert.equal(o.claim(1),true);
});
function fixture(){
 class Ring extends EventTarget {
   captured=new Set<number>();fail=false;
   setPointerCapture(id:number){if(this.fail)throw Error('capture unavailable');this.captured.add(id);}
   hasPointerCapture(id:number){return this.captured.has(id);}
   releasePointerCapture(id:number){this.captured.delete(id);send(this,'lostpointercapture',id);}
 }
 function send(target:EventTarget,type:string,id=0,button=0){const e=new Event(type,{cancelable:true});Object.assign(e,{pointerId:id,button});target.dispatchEvent(e);}
 const ring=new Ring(),view=new EventTarget(),doc=Object.assign(new EventTarget(),{hidden:false});let updates:number[]=[];let centers=0;
 const cleanup=bindInteriorPointerOwner(ring as unknown as HTMLElement,e=>updates.push(e.pointerId),()=>{centers++;},view as unknown as Window,doc as unknown as Document);
 return {ring,view,doc,send,cleanup,updates,centers:()=>centers};
}
test('first contact retains control, unrelated releases ignored, owner normal release and reclaim',()=>{
 const f=fixture();f.send(f.ring,'pointerdown',1);f.send(f.ring,'pointerdown',2);f.send(f.ring,'pointermove',2);f.send(f.view,'pointerup',2);assert.deepEqual(f.updates,[1]);assert.equal(f.centers(),0);f.send(f.ring,'pointermove',1);f.send(f.view,'pointerup',1);assert.equal(f.centers(),1);assert.equal(f.ring.captured.size,0);f.send(f.ring,'pointerdown',2);assert.deepEqual(f.updates,[1,1,2]);f.cleanup();
});
test('missing capture on ring and outside move clears before pointerup; no silent recapture',()=>{
 const f=fixture();f.send(f.ring,'pointerdown',1);f.ring.captured.clear();f.send(f.view,'pointermove',1);assert.equal(f.centers(),1);f.send(f.ring,'pointermove',1);assert.deepEqual(f.updates,[1]);f.send(f.ring,'pointerdown',2);f.ring.captured.clear();f.send(f.ring,'pointermove',2);assert.equal(f.centers(),2);f.cleanup();
});
test('lost, cancel, blur, hidden and cleanup reset and release',()=>{
 const f=fixture();f.send(f.ring,'pointerdown',1);f.send(f.ring,'lostpointercapture',1);f.send(f.ring,'pointerdown',2);f.send(f.view,'pointercancel',2);f.send(f.ring,'pointerdown',3);f.send(f.view,'blur');f.send(f.ring,'pointerdown',4);f.doc.hidden=true;f.send(f.doc,'visibilitychange');assert.equal(f.centers(),4);assert.equal(f.ring.captured.size,0);f.send(f.ring,'pointerdown',5);f.cleanup();assert.equal(f.centers(),5);assert.equal(f.ring.captured.size,0);f.send(f.ring,'pointerdown',6);assert.deepEqual(f.updates,[1,2,3,4,5]);
});
test('capture failure and secondary mouse button never move',()=>{
 const f=fixture();f.ring.fail=true;f.send(f.ring,'pointerdown',1);assert.equal(f.centers(),1);f.ring.fail=false;f.send(f.ring,'pointerdown',2,2);assert.deepEqual(f.updates,[]);f.send(f.ring,'pointerdown',3);assert.deepEqual(f.updates,[3]);f.cleanup();
});
