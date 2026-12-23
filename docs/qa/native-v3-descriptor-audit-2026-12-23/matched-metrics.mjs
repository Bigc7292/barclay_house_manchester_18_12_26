import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';

export const CANONICAL='e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7';
export const DEPLOY='dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48';
export const SOURCE='e845a21807a933e4385c2ce4ea039909fb1492ba';
export const ORDER=Object.freeze(['baseline','candidate']);
export const BYTES=22511836, PREFIX=196608, POLICY='same-origin-route-fulfill-no-store-exact-206-then-200-v1';
export const SHA=Object.freeze({
 baseline:'6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03',
 candidate:'523cfe7b9751a83d808b5328f0ac6cc3c88ca037389d6c693f9f8e2ce3123125'
});
export const TILE_HOST='keyhole-pa.googleapis.com';
export const isExpectedRenderer=renderer=>/ANGLE.*Iris.*Direct3D11/i.test(renderer??'');
export const REFERENCE_PNG='45202690a278cfab434f54f96f559d368ad150b5426652fd5747807bf73aad9b';
export const SHELL=Object.freeze({
 '/':'2e3489e0a81d638a7bdec09af5c5a3e11c518ae1a466fcd3b2d8c0bc8e3e2516',
 '/assets/index-CpcXO6aH.js':'15f548f139681d4243a8923c346c947424b7216a5ce1a8abbfb0b2d2ff6161c3',
 '/assets/index-OAW8VQQ7.css':'9dcaae64e702f1ee9c775261acb30fe4e942cbb55ba844cd4f511bd6fcbde7fb',
 '/assets/GoogleMap3DSurroundings-iZpwe44l.js':'56fc97517d107ba4e891a7c2529a52becd536c5d7cabc59d6ba4677fa954dbc3',
 '/assets/nativeReplacement-CRw_FcMI.js':'690182893f387ebc3eeb4c4f1d79a4f088b35d392263fad4a5fc852c09271f02'
});
export const sha=b=>createHash('sha256').update(b).digest('hex');
export function argsStrict(argv,allowed){
 const o={};for(const token of argv){const m=/^--([a-z][a-z0-9-]*)=(.+)$/.exec(token);
  assert(m&&allowed.includes(m[1])&&!Object.hasOwn(o,m[1]),'INVALID_OR_DUPLICATE_ARGUMENT');o[m[1]]=m[2]}return o
}
export function assertShell(dist){
 for(const [url,digest] of Object.entries(SHELL)){
  const local=path.join(dist,url==='/'?'index.html':url.slice(1));
  assert.equal(sha(fs.readFileSync(local)),digest,'SHELL_HASH_MISMATCH')
 }
}
export function validatePlan(plan,{pairId,variant,orderIndex}){
 assert.equal(plan.pairId,pairId);assert.deepEqual(plan.order,ORDER);assert.equal(ORDER[orderIndex],variant);
 assert.equal(plan.policy,POLICY);assert.equal(plan.source,SOURCE);assert.equal(plan.canonical,CANONICAL);assert.equal(plan.deployment,DEPLOY);
 assert.equal(plan.assetBytes,BYTES);assert.equal(plan.prefixBytes,PREFIX);assert.deepEqual(plan.sha256,SHA);
 assert.equal(plan.mode,'desktop');assert.deepEqual(plan.viewport,[1360,850]);assert.equal(plan.maxArms,2);assert.equal(plan.attemptsPerArm,1);
 for(const v of ORDER)assert(/^[a-f0-9]{64}$/.test(plan.prefixSha?.[v]??''),'INVALID_PREFIX_SHA');
}
export function assertAsset(variant,body){
 assert(ORDER.includes(variant));assert.equal(body.length,BYTES,'ASSET_LENGTH_MISMATCH');
 assert.equal(sha(body),SHA[variant],'ASSET_SHA_MISMATCH');
 return sha(body.subarray(0,PREFIX))
}
const finite=(v)=>typeof v==='number'&&Number.isFinite(v);
function only(a,reason){assert.equal(a.length,1,reason);return a[0]}
function near(a,b){return finite(a)&&finite(b)&&Math.abs(a-b)<1}
function clip(a,b,start,end){const l=Math.max(a,start),r=Math.min(b,end);return r>l?[l,r]:null}
function mergedLength(intervals){
 let total=0,last=null;
 for(const [a,b] of [...intervals].sort((x,y)=>x[0]-y[0])){
  if(!last||a>last[1]){if(last)total+=last[1]-last[0];last=[a,b]}else last[1]=Math.max(last[1],b)
 }return total+(last?last[1]-last[0]:0)
}
function durations(intervals){return intervals.map(([a,b])=>b-a).sort((a,b)=>a-b)}
function stats(intervals){const x=durations(intervals);return {count:x.length,sumMs:x.reduce((v,n)=>v+n,0),
 unionMs:mergedLength(intervals),maxMs:x.at(-1)??0,p95Ms:x[Math.floor((x.length-1)*.95)]??0,above250:x.filter(v=>v>250).length}}
export function overlapMetrics(start,end,longtasks,frames){
 assert(finite(start)&&finite(end)&&end>start,'INVALID_PRIMARY_WINDOW');
 const tasks=longtasks.map(x=>{assert(finite(x.at)&&finite(x.duration)&&x.duration>=50,'INVALID_LONGTASK');return clip(x.at,x.at+x.duration,start,end)}).filter(Boolean);
 const gaps=frames.map(x=>{assert(finite(x.t)&&finite(x.dt)&&x.dt>=0,'INVALID_RAF');return clip(x.t-x.dt,x.t,start,end)}).filter(Boolean);
 const lt=stats(tasks),raf=stats(gaps),windowMs=end-start;
 assert(raf.unionMs/windowMs>=.95,'RAF_WINDOW_COVERAGE_INCOMPLETE');
 assert(lt.unionMs<=windowMs+1&&raf.unionMs<=windowMs+1,'TIMESTAMP_ORIGIN_MISMATCH');
 return {responseEndMs:start,trueSteadyMs:end,windowMs,longTasks:lt,raf,rafCoverage:raf.unionMs/windowMs}
}
export function validateArm(report,expected){
 const {variant,orderIndex,pairId,prefixSha}=expected;
 assert.equal(report.baseline,CANONICAL);assert.equal(report.deployment,DEPLOY);assert.equal(report.source,SOURCE);
 assert.equal(report.pairId,pairId);assert.equal(report.orderIndex,orderIndex);assert.equal(report.variant,variant);assert.equal(ORDER[orderIndex],variant);
 assert.equal(report.mode,'desktop');assert.deepEqual(report.viewport,[1360,850]);assert.equal(report.health,'PASS');
 assert(isExpectedRenderer(report.renderer),'HARDWARE_RENDERER_MISMATCH');
 assert.equal(report.priorShellBytesMatch,true);assert.equal(report.policy,POLICY);
 assert.equal(report.screenshotSha,REFERENCE_PNG,'REFERENCE_VISUAL_MISMATCH');
 assert.equal(report.assetLocalIntercept.sha256,SHA[variant]);assert.equal(report.assetLocalIntercept.bytes,BYTES);
 const req=report.assetLocalIntercept.requests;
 assert.deepEqual(req.map(x=>({range:x.range,status:x.status,bytes:x.bytes,sha256:x.sha256})),[
  {range:'bytes=0-196607',status:206,bytes:PREFIX,sha256:prefixSha},{range:null,status:200,bytes:BYTES,sha256:SHA[variant]}
 ],'EXACT_LOCAL_REQUEST_CONTRACT');
 for(const x of req)assert(finite(x.observedWall)&&finite(x.fulfilledWall)&&x.fulfilledWall>=x.observedWall,'FULFILL_INCOMPLETE');
 assert.deepEqual(report.nativeTransfers.map(x=>({code:x.code,bytes:x.bytes,range:x.range})),[
  {code:206,bytes:PREFIX,range:'bytes 0-196607/22511836'},{code:200,bytes:BYTES,range:null}
 ],'EXACT_RESPONSE_CONTRACT');
 assert.equal(report.intercepts.length,Object.keys(SHELL).length,'SHELL_INTERCEPT_COUNT');
 for(const [p,h] of Object.entries(SHELL))assert.equal(only(report.intercepts.filter(x=>x.path===p),'SHELL_INTERCEPT_COUNT').sha256,h);
 assert(report.errors.every(e=>e.kind==='requestfailed'&&e.cancelled===true),'PAGE_OR_REQUEST_ERROR');
 for(const [k,v] of Object.entries(report.responses))assert(!(/google/i.test(k)&&/ (401|403|429)$/.test(k)&&v>0),'GOOGLE_HTTP_AUTH_QUOTA');
 // Native photorealistic tiles were observed on this specific Keyhole host in the
 // preceding actual V3 traces; generic Maps API and fonts are not evidence of tiles.
 const tile200=report.responses[TILE_HOST+' 200'];
 assert(Number.isInteger(tile200)&&tile200>0,'NO_NATIVE_TILE_HOST_200');
 const s=only(report.stages.filter(x=>x.name==='cold-native'),'COLD_STAGE_COUNT');
 assert.equal(s.result,'PASS');assert.equal(s.after.native,true);assert.equal(s.after.guard,false);
 assert.equal(s.after.nativeMounts,1);assert.deepEqual(s.knownPose,{heading:10,tilt:68,range:86});assert.deepEqual(s.after.pose,s.knownPose);
 assert.equal(s.after.space,'map3d');assert.equal(s.after.model,'project');assert.equal(s.after.preset,'street');assert.equal(s.after.tod,'noon');
 const tr=s.trace;assert(tr.observers?.longtask&&tr.observers?.resource,'OBSERVER_UNAVAILABLE');
 assert.equal(tr.dropped?.events,0);assert.equal(tr.dropped?.frames,0);assert.equal(tr.nativeAttach?.dropped,0);
 const e=tr.events,a=tr.nativeAttach.events;
 assert.equal(e.filter(x=>x.kind==='native-mount').length,1);assert.equal(e.filter(x=>x.kind==='native-unmount').length,0);
 assert(!e.some(x=>x.kind==='map-error'),'NATIVE_SDK_MAP_ERROR');
 assert(!a.some(x=>x.kind==='place-failure'||x.kind==='cleanup'),'NATIVE_PLACE_FAILED_OR_CLEANED_UP');
 const mark=k=>only(a.filter(x=>x.kind===k),'MARK_COUNT_'+k);
 const effect=mark('effect'),preflightStart=mark('preflight-start'),preflightReturn=mark('preflight-return');
 const sdkStart=mark('sdk-import-start'),sdkReturn=mark('sdk-import-return'),gate=mark('gate-install');
 const modelStart=mark('model-constructor-src-start'),modelReturn=mark('model-constructor-src-return');
 const elements=mark('elements-prepared'),appendStart=mark('append-start'),attach=mark('append-return'),attachReturn=mark('attach-return');
 assert.equal(preflightReturn.bytes,BYTES,'PREFLIGHT_TOTAL_MISMATCH');
 assert.equal(elements.count,21,'NATIVE_ELEMENT_COUNT_MISMATCH');
 const ordered=[effect,preflightStart,preflightReturn,sdkStart,sdkReturn,gate,modelStart,modelReturn,elements,appendStart,attach,attachReturn];
 for(let i=0;i<ordered.length;i++)assert(finite(ordered[i].t)&&(i===0||ordered[i].t>=ordered[i-1].t),'ATTACH_MARK_ORDER');
 assert(finite(gate.installedAt)&&gate.installedAt>=sdkStart.t&&gate.installedAt<=gate.t,'GATE_INSTALL_MARK_INVALID');
 assert(Number.isInteger(attach.instance)&&attach.instance>0,'INVALID_NATIVE_INSTANCE');
 assert(a.every(x=>x.instance===attach.instance&&finite(x.t)),'STALE_OR_INVALID_NATIVE_TRACE_INSTANCE');
 assert.equal(a.filter(x=>x.kind==='resource-observed').length,2,'NATIVE_RESOURCE_MARK_COUNT');
 assert.equal(e.filter(x=>x.kind==='native-resource').length,2,'EXTERNAL_RESOURCE_MARK_COUNT');
 const full=only(a.filter(x=>x.kind==='resource-observed'&&x.xhr&&x.status===200&&x.bytes===BYTES),'FULL_XHR_COUNT');
 const range=only(a.filter(x=>x.kind==='resource-observed'&&x.fetch&&x.status===206&&x.bytes===PREFIX),'PREFIX_OBSERVER_COUNT');
 assert(range.start>=preflightStart.t&&range.end>=range.start&&range.end<=preflightReturn.t&&full.start>=gate.installedAt&&full.start>=attachReturn.t,'PREFIX_OR_FULL_REQUEST_MARK_ORDER');
 const rfull=only(e.filter(x=>x.kind==='native-resource'&&x.status===200&&x.decodedBytes===BYTES&&x.initiator==='xmlhttprequest'),'FULL_RESOURCE_COUNT');
 const rrange=only(e.filter(x=>x.kind==='native-resource'&&x.status===206&&x.decodedBytes===PREFIX&&x.initiator==='fetch'),'PREFIX_RESOURCE_COUNT');
 assert(near(full.start,rfull.start)&&near(full.end,rfull.end)&&near(range.start,rrange.start)&&near(range.end,rrange.end),'INDEPENDENT_RESOURCE_CLOCK_MISMATCH');
 // The authorizing true event and final current true event may differ. A
 // legitimate same-instance steady→not-steady→steady sequence AFTER the
 // ready callback does not invalidate the already observed ready frame.
 const steadyEvents=a.filter(x=>x.kind==='steady-event'),externalSteady=e.filter(x=>x.kind==='steady');
 assert(steadyEvents.every(x=>finite(x.eventAt)&&x.t>=x.eventAt)&&externalSteady.every(x=>finite(x.eventAt)&&finite(x.t)&&x.t>=x.eventAt),'STEADY_CLOCK_INVALID');
 const latest=steadyEvents.at(-1),latestExternal=externalSteady.at(-1);
 assert(latest?.steady===true&&latestExternal?.steady===true,'NO_CURRENT_TRUE_STEADY');
 assert(near(latest.eventAt,latestExternal.eventAt),'STEADY_EVENT_CROSSCHECK');
 const lateReady=only(a.filter(x=>x.kind==='ready-frame-callback'),'READY_CALLBACK_COUNT');
 const requested=only(a.filter(x=>x.kind==='ready-frame-requested'),'READY_REQUEST_COUNT');
 const requestIndex=a.indexOf(requested),callbackIndex=a.indexOf(lateReady);
 assert(requestIndex>=0&&callbackIndex>requestIndex,'READY_MARK_SEQUENCE');
 const authorizing=a.slice(0,requestIndex).filter(x=>x.kind==='steady-event').at(-1);
 assert(authorizing?.steady===true,'NO_AUTHORIZING_TRUE_STEADY');
 const authorizingExternal=only(externalSteady.filter(x=>x.steady===true&&near(x.eventAt,authorizing.eventAt)),'AUTHORIZING_STEADY_CROSSCHECK');
 // Reject an actual false in either independent record before the ready
 // callback, even if another true followed it. Post-callback transient
 // activity is allowed only if both independent final records are true.
 assert(!a.slice(a.indexOf(authorizing)+1,callbackIndex).some(x=>x.kind==='steady-event'&&x.steady===false),'NATIVE_FALSE_BEFORE_READY_CALLBACK');
 assert(!externalSteady.some(x=>x.steady===false&&x.eventAt>=authorizing.eventAt&&x.eventAt<=lateReady.t),'EXTERNAL_FALSE_BEFORE_READY_CALLBACK');
 assert(full.start>=attach.t&&full.end>=full.start&&authorizing.eventAt>=full.end&&latest.eventAt>=authorizing.eventAt&&requested.t>=authorizing.t&&lateReady.t>=requested.t&&s.after.t>=Math.max(lateReady.t,latest.t,latestExternal.t),'READINESS_ORDER_INVALID');
 assert.equal(attach.instance,full.instance);assert.equal(attach.instance,range.instance);assert.equal(full.instance,latest.instance);assert.equal(latest.instance,requested.instance);assert.equal(latest.instance,lateReady.instance);assert.equal(latest.instance,authorizing.instance);
 const primary=overlapMetrics(full.end,latest.eventAt,e.filter(x=>x.kind==='longtask'),tr.frameIntervals);
 return {primary,secondary:{appendMs:attach.t,prefixEndMs:range.end,fullRequestStartMs:full.start,
  appendToRequestMs:full.start-attach.t,transferMs:full.end-full.start,observerLagMs:full.t-full.end,
  authorizingSteadyEventMs:authorizing.eventAt,authorizingSteadyDeliveryMs:authorizing.t,authorizingSteadyExternalDeliveryMs:authorizingExternal.t,readyRequestMs:requested.t,readyCallbackMs:lateReady.t,guardObservedMs:s.after.t,genuineSteadyEventDeliveryMs:latest.t,
  navToSteadyObservedMs:s.timing.navToSteady,navToGuardObservedWallMs:s.timing.navToReleased,
  wholeDocumentFrames:tr.frames,googleResponses:report.responses,tileHost200:tile200,steadyDeliverySkewMs:latestExternal.t-latest.t,nativeMounts:s.after.nativeMounts,
  screenshotSha:report.screenshotSha,fulfilledWallDurationsMs:req.map(x=>x.fulfilledWall-x.observedWall)}}
}
export function pairSummary(b,c){
 assert.equal(b.status,'ARM_PASS');assert.equal(c.status,'ARM_PASS');
 assert.equal(b.renderer,c.renderer,'RENDERER_CHANGED');assert.equal(b.playwright,c.playwright,'PLAYWRIGHT_CHANGED');assert.equal(b.browserVersion,c.browserVersion,'BROWSER_CHANGED');
 assert.equal(b.policy,c.policy);assert.equal(b.screenshotSha,c.screenshotSha);
 const before=b.metrics.primary,after=c.metrics.primary;
 const compare={windowMs:after.windowMs-before.windowMs,longTaskUnionMs:after.longTasks.unionMs-before.longTasks.unionMs,longTaskMaxMs:after.longTasks.maxMs-before.longTasks.maxMs,
 rafP95Ms:after.raf.p95Ms-before.raf.p95Ms,rafMaxMs:after.raf.maxMs-before.raf.maxMs,
 wholeRafP95Ms:c.metrics.secondary.wholeDocumentFrames.p95-b.metrics.secondary.wholeDocumentFrames.p95,
 appendToRequestMs:c.metrics.secondary.appendToRequestMs-b.metrics.secondary.appendToRequestMs,
 transferMs:c.metrics.secondary.transferMs-b.metrics.secondary.transferMs};
 // Never auto-release. A single ordered pair is a diagnostic, not a causal performance result.
 const encouraging=compare.longTaskUnionMs<0&&compare.longTaskMaxMs<=0&&compare.rafP95Ms<=0&&compare.rafMaxMs<=0&&compare.wholeRafP95Ms<=0&&compare.windowMs<=0;
 return {status:'MATCHED_DIAGNOSTIC_COMPLETE_RELEASE_HOLD',compare,encouraging,interpretation:'One ordered local-transport pair; SDK scheduling remains variable, no causal or hosted speed claim.'}
}
