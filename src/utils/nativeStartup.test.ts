import assert from 'node:assert/strict';
import test from 'node:test';
import { createNativeReadinessGate, mapStartupMessage, projectSceneReady, startMapStartupDeadline, MAP_STARTUP_SLOW_MS, MAP_STARTUP_HARD_MS } from './nativeStartup';

const url='https://example.com/project.glb';
const size=20245304;
const asset={name:url,initiatorType:'xmlhttprequest',responseStatus:200,decodedBodySize:size,responseEnd:19000};

test('requires exact full native transfer after install and subsequent steady map',()=>{
  assert.equal(projectSceneReady(asset,url,1500,24500,size),true);
  assert.equal(projectSceneReady({...asset,initiatorType:'fetch'},url,1500,24500,size),true);
  assert.equal(projectSceneReady(asset,url,1500,18000,size),false);
  assert.equal(projectSceneReady(asset,url,20000,24500,size),false);
  assert.equal(projectSceneReady({...asset,responseStatus:206,decodedBodySize:131072},url,1500,24500,size),false);
  assert.equal(projectSceneReady({...asset,decodedBodySize:17881812},url,1500,24500,size),false);
  assert.equal(projectSceneReady({...asset,responseStatus:403},url,1500,24500,size),false);
  assert.equal(projectSceneReady({...asset,responseStatus:429},url,1500,24500,size),false);
  assert.equal(projectSceneReady({...asset,name:'https://example.com/other.glb'},url,1500,24500,size),false);
});

test('completed transfer observed late can reconcile existing subsequent steady; earlier steady is unsafe',()=>{
  const gate=createNativeReadinessGate(url,1500,size);
  assert.equal(gate.observeSteady(true,18000),false);
  assert.equal(gate.observeTransfer(asset),false);
  assert.equal(gate.observeSteady(true,24500),true);
  assert.equal(gate.observeSteady(false,25000),false);
  assert.equal(gate.observeSteady(true,26000),true);
  const late=createNativeReadinessGate(url,1500,size);
  assert.equal(late.observeSteady(true,24500),false);
  assert.equal(late.observeTransfer(asset),true);
});

function fakeClock(){
  let now=0;const timers=new Map<number,{at:number;fn:()=>void;cancelled:boolean}>();let id=0;
  return {
    setTimeout(fn:()=>void,ms:number){const key=++id;timers.set(key,{at:now+ms,fn,cancelled:false});return key;},
    clearTimeout(key:unknown){const t=timers.get(Number(key));if(t)t.cancelled=true;},
    advance(ms:number,evenCancelled=false){now+=ms;for(const [key,t] of [...timers]){if(t.at<=now){timers.delete(key);if(!t.cancelled||evenCancelled)t.fn();}}},
  };
}

test('native transfer with never-steady and steady with no resource both hit the safe Building deadline',()=>{
  for(const mode of ['never-steady','no-resource']){
    const clock=fakeClock(),events:string[]=[];
    const guard=startMapStartupDeadline(()=>events.push('slow'),()=>events.push('Building'),clock);
    const gate=createNativeReadinessGate(url,1500,size);
    if(mode==='never-steady')assert.equal(gate.observeTransfer(asset),false);
    else assert.equal(gate.observeSteady(true,24500),false);
    assert.equal(gate.ready(),false);
    clock.advance(MAP_STARTUP_SLOW_MS-1);assert.deepEqual(events,[]);
    clock.advance(1);assert.deepEqual(events,['slow']);
    clock.advance(MAP_STARTUP_HARD_MS-MAP_STARTUP_SLOW_MS);assert.deepEqual(events,['slow','Building']);
    guard.cancel();clock.advance(100000,true);assert.deepEqual(events,['slow','Building']);
  }
});

test('hanging API import and explicit auth/quota errors cannot disable the hard fallback',()=>{
  for(const mode of ['api-pending','auth-failure','quota-exceeded']){
    const clock=fakeClock(),events:string[]=[];
    startMapStartupDeadline(()=>events.push('slow'),()=>events.push('Building'),clock);
    // An API error is shown by the viewport, not a readiness success. No resource/steady proof exists.
    if(mode!=='api-pending')events.push(mode);
    clock.advance(MAP_STARTUP_HARD_MS);
    assert.equal(events.at(-1),'Building');
  }
});

test('normal success and stale cancelled attempt timers never redirect a newer map',()=>{
  const clock=fakeClock(),events:string[]=[];
  const first=startMapStartupDeadline(()=>events.push('old slow'),()=>events.push('old Building'),clock);
  clock.advance(10000);first.cancel();
  const second=startMapStartupDeadline(()=>events.push('new slow'),()=>events.push('new Building'),clock);
  const gate=createNativeReadinessGate(url,1500,size);gate.observeTransfer(asset);
  assert.equal(gate.observeSteady(true,24500),true);second.cancel();
  // Force delivery of stale callbacks even after a clearTimeout to exercise generation cancellation.
  clock.advance(100000,true);assert.deepEqual(events,[]);
});

test('progress never treats range preflight or old bytes as a completed native model',()=>{
  const gate=createNativeReadinessGate(url,1500,size);
  assert.equal(gate.hasTransfer(),false);
  gate.observeTransfer({...asset,responseStatus:206,decodedBodySize:131072});
  gate.observeTransfer({...asset,decodedBodySize:size-1});
  assert.equal(gate.hasTransfer(),false);
  gate.observeTransfer(asset);
  assert.equal(gate.hasTransfer(),true);
  assert.equal(gate.ready(),false);
  gate.observeSteady(true,24500);
  assert.equal(gate.ready(),true);
});

test('startup copy is observed-stage specific; failure and slow override all stages',()=>{
  assert.match(mapStartupMessage('loading','connecting',true),/Connecting/);
  assert.match(mapStartupMessage('loading','checking',true),/Checking/);
  assert.match(mapStartupMessage('loading','loading-scene',true),/Loading the project model/);
  assert.match(mapStartupMessage('loading','waiting-city',true),/model received/);
  assert.match(mapStartupMessage('loading','waiting-city',false),/Connecting to Google/);
  assert.match(mapStartupMessage('failed','waiting-city',true),/unavailable/);
  assert.match(mapStartupMessage('slow','waiting-city',true),/longer/);
});
