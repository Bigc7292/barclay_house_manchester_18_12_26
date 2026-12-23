import test from 'node:test';
import assert from 'node:assert/strict';
import {CANONICAL,DEPLOY,SOURCE,ORDER,SHA,POLICY,REFERENCE_PNG,BYTES,PREFIX,SHELL,overlapMetrics,validateArm,pairSummary,argsStrict,validatePlan} from './matched-metrics.mjs';

const expected={variant:'baseline',orderIndex:0,pairId:'test-only',prefixSha:'prefix-mock'};
function fixture(){
 return {baseline:CANONICAL,deployment:DEPLOY,source:SOURCE,pairId:'test-only',orderIndex:0,variant:'baseline',mode:'desktop',viewport:[1360,850],health:'PASS',
 renderer:'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11)',playwright:'same',browserVersion:'same',policy:POLICY,priorShellBytesMatch:true,screenshotSha:REFERENCE_PNG,
 assetLocalIntercept:{sha256:SHA.baseline,bytes:BYTES,requests:[{range:'bytes=0-196607',status:206,bytes:PREFIX,sha256:'prefix-mock',observedWall:5,fulfilledWall:10},{range:null,status:200,bytes:BYTES,sha256:SHA.baseline,observedWall:40,fulfilledWall:50}]},
 nativeTransfers:[{code:206,bytes:PREFIX,range:'bytes 0-196607/22511836'},{code:200,bytes:BYTES,range:null}],
 intercepts:Object.entries(SHELL).map(([path,sha256])=>({path,sha256})),errors:[],responses:{'maps.googleapis.com 200':1,'keyhole-pa.googleapis.com 200':1},
 stages:[{name:'cold-native',result:'PASS',knownPose:{heading:10,tilt:68,range:86},after:{native:true,guard:false,nativeMounts:1,pose:{heading:10,tilt:68,range:86},space:'map3d',model:'project',preset:'street',tod:'noon',t:220},
 timing:{navToSteady:200,navToReleased:222},trace:{observers:{longtask:true,resource:true},dropped:{events:0,frames:0},nativeAttach:{dropped:0,events:[
  {kind:'effect',instance:1,t:1},{kind:'preflight-start',instance:1,t:2},{kind:'preflight-return',instance:1,t:11,bytes:BYTES},
  {kind:'sdk-import-start',instance:1,t:12},{kind:'sdk-import-return',instance:1,t:13},{kind:'gate-install',instance:1,t:14,installedAt:13},
  {kind:'model-constructor-src-start',instance:1,t:15},{kind:'model-constructor-src-return',instance:1,t:16},{kind:'elements-prepared',instance:1,t:17,count:21},
  {kind:'append-start',instance:1,t:29},{kind:'append-return',instance:1,t:30},{kind:'attach-return',instance:1,t:30},
  {kind:'resource-observed',instance:1,fetch:true,status:206,bytes:PREFIX,start:5,end:10,t:31},
  {kind:'resource-observed',instance:1,xhr:true,status:200,bytes:BYTES,start:40,end:100,t:170},
  {kind:'steady-event',instance:1,steady:true,eventAt:200,t:201},{kind:'ready-frame-requested',instance:1,t:202},{kind:'ready-frame-callback',instance:1,t:205}]},
 events:[{kind:'native-mount',t:29},{kind:'native-resource',status:206,decodedBytes:PREFIX,initiator:'fetch',start:5,end:10,t:20},
  {kind:'native-resource',status:200,decodedBytes:BYTES,initiator:'xmlhttprequest',start:40,end:100,t:170},{kind:'longtask',at:80,duration:70,t:170},
  {kind:'longtask',at:150,duration:60,t:211},{kind:'steady',steady:true,eventAt:200,t:201}],
 frames:{p95:70,max:80,n:4,above250:0},frameIntervals:[{t:150,dt:70},{t:220,dt:70}]}}]}
}
test('clip uses responseEnd, not observer delivery, both boundary-spanning tasks included',()=>{
 const m=overlapMetrics(100,200,[{at:80,duration:70},{at:150,duration:60}],[{t:150,dt:70},{t:220,dt:70}]);
 assert.equal(m.windowMs,100);assert.equal(m.longTasks.unionMs,100);assert.equal(m.longTasks.maxMs,50);assert.equal(m.raf.p95Ms,50);assert.equal(m.rafCoverage,1)
});
test('overlapping task records union separately from sum',()=>{const m=overlapMetrics(100,200,[{at:100,duration:75},{at:125,duration:75}],[{t:200,dt:100}]);assert.equal(m.longTasks.unionMs,100);assert.equal(m.longTasks.sumMs,150)});
test('bad timing or incomplete RAF coverage cannot pass',()=>{
 assert.throws(()=>overlapMetrics(100,90,[],[]),/INVALID_PRIMARY_WINDOW/);
 assert.throws(()=>overlapMetrics(100,200,[],[{t:110,dt:10}]),/RAF_WINDOW_COVERAGE_INCOMPLETE/);
});
test('exact valid synthetic arm passes and recomputes independent clocks',()=>{
 const m=validateArm(fixture(),expected);assert.equal(m.primary.responseEndMs,100);assert.equal(m.primary.trueSteadyMs,200);assert.equal(m.secondary.observerLagMs,70);assert.equal(m.secondary.appendToRequestMs,10)
});
for(const [label,mutate] of [
 ['asset mismatch',r=>r.assetLocalIntercept.sha256='wrong'],
 ['wrong order',r=>r.orderIndex=1],
 ['duplicate request',r=>r.assetLocalIntercept.requests.push(r.assetLocalIntercept.requests[1])],
 ['bad visual',r=>r.screenshotSha='wrong'],
 ['unexpected shell',r=>r.intercepts[0].sha256='wrong'],
 ['guard not cleared',r=>r.stages[0].after.guard=true],
 ['no latest true event',r=>r.stages[0].trace.nativeAttach.events.push({kind:'steady-event',steady:false,t:202})],
 ['observed full mismatch',r=>r.stages[0].trace.events[2].end=101],
 ['old instance',r=>r.stages[0].trace.nativeAttach.events.find(x=>x.kind==='resource-observed'&&x.xhr).instance=2],
 ['stale range instance',r=>r.stages[0].trace.nativeAttach.events.find(x=>x.kind==='resource-observed'&&x.fetch).instance=2],
 ['stale ready request instance',r=>r.stages[0].trace.nativeAttach.events.find(x=>x.kind==='ready-frame-requested').instance=2],
 ['native SDK event error',r=>r.stages[0].trace.events.push({kind:'map-error',t:210})],
 ['generic Google 200 not tiles',r=>delete r.responses['keyhole-pa.googleapis.com 200']],
 ['different steady original event',r=>r.stages[0].trace.events.find(x=>x.kind==='steady').eventAt=180],
 ['missing gate mark',r=>r.stages[0].trace.nativeAttach.events=r.stages[0].trace.nativeAttach.events.filter(x=>x.kind!=='gate-install')],
 ['range after preflight',r=>r.stages[0].trace.nativeAttach.events.find(x=>x.kind==='resource-observed'&&x.fetch).end=20],
 ['prefix total wrong',r=>r.stages[0].trace.nativeAttach.events.find(x=>x.kind==='preflight-return').bytes=196608],
 ['extra observed resource',r=>r.stages[0].trace.events.push({kind:'native-resource',status:500,t:220})],
 ['trace dropped',r=>r.stages[0].trace.dropped.frames=1],
 ['observer unavailable',r=>r.stages[0].trace.observers.longtask=false],
 ['page error',r=>r.errors.push({kind:'pageerror'})],
 ['no screenshot readiness',r=>r.stages[0].result='HOLD']
])test('fail closed: '+label,()=>{const r=fixture();mutate(r);assert.throws(()=>validateArm(r,expected))});
test('cancellation only is permitted',()=>{const r=fixture();r.errors.push({kind:'requestfailed',cancelled:true});assert.doesNotThrow(()=>validateArm(r,expected))});
test('pair summary cannot auto-release',()=>{const b=fixture();b.status='ARM_PASS';b.metrics=validateArm(b,expected);const c=structuredClone(b);c.metrics.primary.longTasks.unionMs-=5;const p=pairSummary(b,c);assert.equal(p.status,'MATCHED_DIAGNOSTIC_COMPLETE_RELEASE_HOLD');assert.equal(p.encouraging,true);c.metrics.secondary.wholeDocumentFrames.p95+=1;assert.equal(pairSummary(b,c).encouraging,false);c.status='HOLD';assert.throws(()=>pairSummary(b,c))});
test('strict argument parser rejects extra/duplicate keys',()=>{assert.deepEqual(argsStrict(['--a=foo'],['a']),{a:'foo'});assert.throws(()=>argsStrict(['--a=x','--a=y'],['a']));assert.throws(()=>argsStrict(['--b=x'],['a']))});

test('predeclared plan binds both arms and exact single attempt',()=>{
 const plan={pairId:'test-only',order:ORDER,policy:POLICY,source:SOURCE,canonical:CANONICAL,deployment:DEPLOY,mode:'desktop',viewport:[1360,850],assetBytes:BYTES,prefixBytes:PREFIX,sha256:SHA,prefixSha:{baseline:'a'.repeat(64),candidate:'b'.repeat(64)},maxArms:2,attemptsPerArm:1};
 assert.doesNotThrow(()=>validatePlan(plan,expected));assert.throws(()=>validatePlan(plan,{...expected,orderIndex:1}));
 plan.attemptsPerArm=2;assert.throws(()=>validatePlan(plan,expected))
});
function addPostReadyTransient(r){
 const tr=r.stages[0].trace;
 tr.nativeAttach.events.push({kind:'steady-event',instance:1,steady:false,eventAt:210,t:210.1},{kind:'steady-event',instance:1,steady:true,eventAt:215,t:215.1});
 tr.events.push({kind:'steady',steady:false,eventAt:210,t:210.2},{kind:'steady',steady:true,eventAt:215,t:215.2});
 return r
}
test('legitimate same-instance true→ready→false→true authorizes original callback and measures latest true',()=>{
 const m=validateArm(addPostReadyTransient(fixture()),expected);
 assert.equal(m.secondary.authorizingSteadyEventMs,200);assert.equal(m.secondary.readyRequestMs,202);assert.equal(m.secondary.readyCallbackMs,205);
 assert.equal(m.primary.trueSteadyMs,215);assert.equal(m.primary.windowMs,115)
});
test('false after authorizing true but BEFORE ready callback is rejected even if final true',()=>{
 const r=addPostReadyTransient(fixture()),tr=r.stages[0].trace;
 const i=tr.nativeAttach.events.findIndex(x=>x.kind==='ready-frame-callback');
 tr.nativeAttach.events.splice(i,0,{kind:'steady-event',instance:1,steady:false,eventAt:203,t:203.1});
 tr.events.push({kind:'steady',steady:false,eventAt:203,t:203.2});
 tr.events.sort((a,b)=>a.t-b.t);
 assert.throws(()=>validateArm(r,expected),/NATIVE_FALSE_BEFORE_READY_CALLBACK/)
});
test('independently observed false before ready callback rejects missing native counterpart',()=>{
 const r=addPostReadyTransient(fixture()),tr=r.stages[0].trace;
 tr.events.push({kind:'steady',steady:false,eventAt:203,t:203.2});tr.events.sort((a,b)=>a.t-b.t);
 assert.throws(()=>validateArm(r,expected),/EXTERNAL_FALSE_BEFORE_READY_CALLBACK/)
});
test('stale authorizing true before full responseEnd cannot authorize ready despite later valid true',()=>{
 const r=addPostReadyTransient(fixture()),tr=r.stages[0].trace;
 const old=tr.nativeAttach.events.find(x=>x.kind==='steady-event');old.eventAt=80;
 tr.events.find(x=>x.kind==='steady').eventAt=80;
 assert.throws(()=>validateArm(r,expected),/READINESS_ORDER_INVALID/)
});
test('false before request cannot authorize readiness even if later final true',()=>{
 const r=addPostReadyTransient(fixture()),tr=r.stages[0].trace;
 const i=tr.nativeAttach.events.findIndex(x=>x.kind==='ready-frame-requested');
 tr.nativeAttach.events.splice(i,0,{kind:'steady-event',instance:1,steady:false,eventAt:201.5,t:201.6});
 tr.events.push({kind:'steady',steady:false,eventAt:201.5,t:201.7});tr.events.sort((a,b)=>a.t-b.t);
 assert.throws(()=>validateArm(r,expected),/NO_AUTHORIZING_TRUE_STEADY/)
});
test('initial authorizing event must match independent original event timestamp, not only final event',()=>{
 const r=addPostReadyTransient(fixture());r.stages[0].trace.events.find(x=>x.kind==='steady').eventAt=190;
 assert.throws(()=>validateArm(r,expected),/AUTHORIZING_STEADY_CROSSCHECK/)
});
test('transient latest false remains HOLD',()=>{
 const r=addPostReadyTransient(fixture()),tr=r.stages[0].trace;tr.nativeAttach.events.pop();tr.events.pop();
 assert.throws(()=>validateArm(r,expected),/NO_CURRENT_TRUE_STEADY/)
});
test('post-ready replacement instance still rejects even if later true',()=>{
 const r=addPostReadyTransient(fixture());r.stages[0].trace.nativeAttach.events.at(-1).instance=2;
 assert.throws(()=>validateArm(r,expected),/STALE_OR_INVALID_NATIVE_TRACE_INSTANCE/)
});
test('transient later true requires final observed guard still cleared',()=>{
 const r=addPostReadyTransient(fixture());r.stages[0].after.guard=true;
 assert.throws(()=>validateArm(r,expected))
});
test('final snapshot must follow latest current true, not stale guard snapshot',()=>{
 const r=addPostReadyTransient(fixture());r.stages[0].after.t=212;
 assert.throws(()=>validateArm(r,expected),/READINESS_ORDER_INVALID/)
});
