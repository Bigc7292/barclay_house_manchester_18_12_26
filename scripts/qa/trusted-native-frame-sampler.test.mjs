import test from 'node:test';import assert from 'node:assert/strict';import {createFrameSampler} from './trusted-native-frame-sampler.mjs';
const p=(t,z,d=0)=>({time:t,x:0,z,acceptedDistanceM:d});
test('repeated snapshots do not count as native frames',()=>{let s=createFrameSampler(p(1,0),{goal:[0,0,1]});for(let i=0;i<15;i++)assert.equal(s.sample(p(1,0),100*i),'WAIT_DISTINCT_FRAME');assert.equal(s.stats().unique,0);assert.equal(s.stats().stalls,0)});
test('initial idle RAF zero is not a motion failure',()=>{let s=createFrameSampler(p(1,0),{goal:[0,0,1]});assert.equal(s.sample(p(2,0),1000),'WAIT_ZERO_DT');assert.equal(s.sample(p(3,.11,.11),3500),'CONTINUE');assert.equal(s.stats().stalls,0)});
test('actual distinct stationary frames terminate without forced movement',()=>{let s=createFrameSampler(p(1,0),{goal:[0,0,1]});for(let i=2;i<=5;i++)s.sample(p(i,0),i*100);assert.equal(s.sample(p(6,0),600),'HOLD_DISTINCT_FRAME_STALL');});
test('wall-clock deadline independent from sample count',()=>{let s=createFrameSampler(p(1,0),{goal:[0,0,1],slowPastMs:1000});assert.equal(s.sample(p(1,0),1001),'HOLD_NO_PROGRESS_DEADLINE')});
test('goal and overshoot stop ordinary input',()=>{let s=createFrameSampler(p(1,.9),{goal:[0,0,1]});assert.equal(s.sample(p(2,1,.1),500),'GOAL');s=createFrameSampler(p(1,.9),{goal:[0,0,1]});assert.equal(s.sample(p(2,1.2,.3),500),'OVERSHOOT_REPLAN')});
