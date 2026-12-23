import test from 'node:test';import assert from 'node:assert/strict';
import {classifyEarlyWindow,earlyActionPolicy,equalObservedEarlySequence} from './qa-light-gate-policy.mjs';
const registered=s=>s.light===true;
test('real opportunity, pending, and terminal-censored are distinct',()=>{
  assert.equal(classifyEarlyWindow({progress:{allTerminal:false},light:true},registered),'available');
  assert.equal(classifyEarlyWindow({progress:{allTerminal:false},light:false},registered),'pending');
  assert.equal(classifyEarlyWindow({progress:{allTerminal:true},light:true},registered),'terminal');
  assert.equal(classifyEarlyWindow({},registered),'pending');
});
test('candidate matches original censored optional lamp path; exploratory probes actual availability',()=>{
  assert.equal(earlyActionPolicy({candidate:false,exploratory:false}),'probe-real-window');
  assert.equal(earlyActionPolicy({candidate:true,exploratory:false,baselineOutcome:'censored'}),'match-censored-baseline');
  assert.equal(earlyActionPolicy({candidate:true,exploratory:false,baselineOutcome:'observed'}),'probe-real-window');
  assert.equal(earlyActionPolicy({candidate:true,exploratory:true,baselineOutcome:'censored'}),'probe-real-window');
});
test('same early observed controls only; differing real action opportunity is unmatched',()=>{
  const old={early:{tv:{outcome:'observed'},lamp:{outcome:'censored'}}};
  assert.ok(equalObservedEarlySequence(old,{early:{tv:{outcome:'observed'},lamp:{outcome:'matched-censoring'}}}));
  assert.equal(equalObservedEarlySequence(old,{early:{tv:{outcome:'censored'},lamp:{outcome:'censored'}}}),false);
  assert.equal(equalObservedEarlySequence(old,{early:{tv:{outcome:'observed'},lamp:{outcome:'observed'}}}),false);
});

 test('a delivered click after terminal differs from a truly unavailable opportunity',()=>{assert.equal(equalObservedEarlySequence({early:{tv:{outcome:'censored-input-delivered-after-terminal',executed:true}}},{early:{tv:{outcome:'matched-censoring'}}}),false);});
