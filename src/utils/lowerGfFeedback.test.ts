import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createLowerGfFeedback, lowerGfWalkButton, type LowerGfInteractionStatus } from './lowerGfFeedback';

test('does not become ready at initialization or before first successful draw', () => {
  const statuses: LowerGfInteractionStatus[] = [];
  const f = createLowerGfFeedback(s => statuses.push(s));
  const token = f.frameToken(false);
  assert.deepEqual(statuses, ['loading']);
  assert.equal(f.frameFinished(token, false), true);
  assert.deepEqual(statuses, ['loading','ready']);
  assert.equal(f.frameFinished(f.frameToken(false), false), false);
  assert.equal(statuses.length,2);
});
test('initial flight, chained replacement and delayed software draw cannot claim arrival', () => {
  const statuses: LowerGfInteractionStatus[] = [];
  const f=createLowerGfFeedback(s=>statuses.push(s));
  f.flightStarted();
  const first=f.frameToken(true);
  assert.equal(f.frameFinished(first,true),true);
  f.flightStarted();
  f.frameFinished(first,false); // completion of stale first frame
  assert.deepEqual(statuses,['loading','moving']);
  f.frameFinished(f.frameToken(false),false);
  assert.deepEqual(statuses,['loading','moving','ready']);
  const old=f.frameToken(false);
  f.flightStarted();f.frameFinished(old,false);
  assert.deepEqual(statuses,['loading','moving','ready','moving']);
  f.frameFinished(f.frameToken(false),false);
  assert.equal(statuses.at(-1),'ready');
});
test('errors and disposed attempts cannot publish stale readiness; fresh retry can recover', () => {
  const statuses: LowerGfInteractionStatus[] = [];
  const f=createLowerGfFeedback(s=>statuses.push(s)); const pending=f.frameToken(false);
  f.fail();assert.equal(f.frameFinished(pending,false),false);
  assert.equal(statuses.at(-1),'error');
  f.dispose();f.flightStarted();f.frameFinished(pending,false);
  assert.equal(statuses.at(-1),'loading');
  const next=createLowerGfFeedback(s=>statuses.push(s));next.frameFinished(next.frameToken(false),false);
  assert.equal(statuses.at(-1),'ready');
});
test('both responsive buttons use truthful labels and disabled state', () => {
  assert.deepEqual(lowerGfWalkButton('loading',true),{disabled:true,busy:true,label:'Preparing…'});
  assert.deepEqual(lowerGfWalkButton('moving',true),{disabled:true,busy:true,label:'Moving…'});
  assert.deepEqual(lowerGfWalkButton('error',false),{disabled:true,busy:false,label:'3D unavailable'});
  assert.deepEqual(lowerGfWalkButton('ready',true),{disabled:false,busy:false,label:'Exit Walk'});
  assert.equal(lowerGfWalkButton('ready',false).label,'Walk');
});
