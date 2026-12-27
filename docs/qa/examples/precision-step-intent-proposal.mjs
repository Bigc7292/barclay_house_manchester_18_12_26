import assert from 'node:assert/strict';
// Source-proposal state machine; NOT wired into visitor UI or physics.
export const MAX_STEP_M=.01;
export function proposedStepIntent(state,event){
 // SOURCE-ONLY proposal for a future optional visitor precision mode, not actual QA or native input.
 // A missing release holds the latch; arbitrary elapsed time causes no translation.
 assert.equal(state.mode,'precision-proposal');
 const fail=(reason)=>({state:{...state,hold:true},step:0,reason});
 if(state.hold)return {state,step:0,reason:'HOLD'};
 if(event.kind==='blur'||event.kind==='hidden'||event.kind==='cancel')return fail('lifecycle requires explicit rearm');
 if(event.kind==='raf'||event.kind==='timer')return {state,step:0,reason:'no time-driven movement'};
 if(event.trusted!==true)return {state,step:0,reason:'untrusted input ignored'};
 if(event.focused!==true||event.visibility!=='visible')return fail('focus or visibility HOLD');
 if(event.kind==='keyup'){
  if(event.code!==state.held)return fail('unmatched release');
  return {state:{...state,held:null},step:0,reason:'release only'};
 }
 if(event.kind!=='keydown'||!['KeyW','KeyS'].includes(event.code)||typeof event.repeat!=='boolean')return fail('unsupported input');
 if(state.held!==null){
  if(state.held===event.code)return {state,step:0,reason:'latched; repeated input ignored'};
  return fail('conflicting held key');
 }
 if(event.repeat)return fail('repeat without latch');
 return {state:{...state,held:event.code},step:event.code==='KeyW'?MAX_STEP_M:-MAX_STEP_M,reason:'one discrete step intent only'};
}
export const initialState=()=>({mode:'precision-proposal',held:null,hold:false});

