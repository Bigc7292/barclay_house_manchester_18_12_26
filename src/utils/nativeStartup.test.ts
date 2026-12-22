import assert from 'node:assert/strict';
import test from 'node:test';
import {createNativeReadinessGate, projectSceneReady, nativeProjectPhase,recordNativeProjectPhase,type NativeProjectStartup} from './nativeStartup';
const url='https://example.test/project.glb',bytes=20245304;
const asset={name:url,initiatorType:'xmlhttprequest',responseStatus:200,decodedBodySize:bytes,startTime:1700,responseEnd:19000};

test('waits for the exact validated full transfer and later steady',()=>{
  assert.equal(projectSceneReady(asset,url,1500,24500,bytes),true);
  assert.equal(projectSceneReady(asset,url,1500,18000,bytes),false);
  assert.equal(projectSceneReady(asset,url,20000,24500,bytes),false);
  assert.equal(projectSceneReady({...asset,responseStatus:206,decodedBodySize:131072},url,1500,24500,bytes),false);
  assert.equal(projectSceneReady({...asset,decodedBodySize:bytes-1},url,1500,24500,bytes),false);
  assert.equal(projectSceneReady({...asset,responseStatus:500},url,1500,24500,bytes),false);
  assert.equal(projectSceneReady({...asset,initiatorType:'img'},url,1500,24500,bytes),false);
  assert.equal(projectSceneReady({...asset,initiatorType:'fetch'},url,1500,24500,bytes),true);
  // A full fetch used for preflight began before attachment, even if the completion
  // timestamp is rounded to the same instant as installation.
  assert.equal(projectSceneReady({...asset,initiatorType:'fetch',startTime:1000,responseEnd:1500},url,1500,24500,bytes),false);
  assert.equal(projectSceneReady({...asset,responseStatus:0},url,1500,24500,bytes),true);
  // A cached/revalidated 304 is legitimate only if it exposes the entire decoded body.
  assert.equal(projectSceneReady({...asset,responseStatus:304},url,1500,24500,bytes),true);
  assert.equal(projectSceneReady({...asset,responseStatus:304,decodedBodySize:0},url,1500,24500,bytes),false);
  assert.equal(projectSceneReady({...asset,name:'https://example.test/other.glb'},url,1500,24500,bytes),false);
});
test('late observer delivery after steady reconciles without requiring another map event',()=>{
  const gate=createNativeReadinessGate(url,1500,bytes);
  assert.equal(gate.observeSteady(true,24500),false);
  assert.equal(gate.observeTransfer(asset),true);
  assert.equal(gate.ready(),true);
});
test('steady before full response or a later nonsteady cannot reveal a stale frame',()=>{
  const gate=createNativeReadinessGate(url,1500,bytes);
  assert.equal(gate.observeSteady(true,18000),false);
  assert.equal(gate.observeTransfer(asset),false);
  assert.equal(gate.observeSteady(true,24500),true);
  assert.equal(gate.observeSteady(false,24501),false);
  assert.equal(gate.ready(),false);
  assert.equal(gate.observeSteady(true,24502),true);
});
test('new native attachment rejects earlier transfer even with same URL',()=>{
  const gate=createNativeReadinessGate(url,20000,bytes);
  gate.observeTransfer(asset);
  assert.equal(gate.observeSteady(true,24500),false);
  assert.equal(gate.observeTransfer({...asset,startTime:20500,responseEnd:22500}),true);
});
test('initial project and original-to-project have separate loading/ready phases',()=>{
  const first={},second={};
  let record:NativeProjectStartup=null;
  assert.equal(nativeProjectPhase(record,null),'idle');
  assert.equal(nativeProjectPhase(record,first),'loading');
  record=recordNativeProjectPhase(record,first,first,'ready');
  assert.equal(nativeProjectPhase(record,first),'ready');
  assert.equal(nativeProjectPhase(record,null),'idle');
  assert.equal(nativeProjectPhase(record,second),'loading');
  record=recordNativeProjectPhase(record,second,first,'ready');
  assert.equal(nativeProjectPhase(record,second),'loading');
  record=recordNativeProjectPhase(record,second,second,'slow');
  assert.equal(nativeProjectPhase(record,second),'slow');
  record=recordNativeProjectPhase(record,second,second,'ready');
  assert.equal(nativeProjectPhase(record,second),'ready');
});
test('stale delayed soft timer and old ready callback cannot overwrite current state',()=>{
  const first={},second={};
  let record=recordNativeProjectPhase(null,second,second,'ready');
  assert.equal(recordNativeProjectPhase(record,second,first,'slow'),record);
  assert.equal(recordNativeProjectPhase(record,second,second,'slow'),record);
  assert.equal(recordNativeProjectPhase(record,null,first,'ready'),record);
  assert.equal(nativeProjectPhase(record,null),'idle');
});
