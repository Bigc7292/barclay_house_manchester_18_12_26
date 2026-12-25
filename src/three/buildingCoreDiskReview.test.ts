import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { BUILDING_CORE_DISK_CAP, BUILDING_CORE_DISK_NAME, CORE_DISK_HEADROOM, CORE_DISK_TTL_MS, buildingCoreDiskRequested, buildingCoreDiskEligible, buildingCoreDiskTraceRequested, coreDiskBudgetAllows, createBuildingCoreDiskSession, type CoreDiskClock, type CoreDiskStorage, type CoreDiskTrace } from './buildingCoreDiskReview';
import { westCornerReviewRequested } from './westCornerReviewRoute';
import { westUpperGfReviewRequested } from './westUpperGfReview';
const original=new Uint8Array([1,2,3,4]), lock={bytes:4,sha256:createHash('sha256').update(original).digest('hex')};
const origin='https://example.test',key=origin+'/stage/plain.glb?bh-core-disk-entry=1',now=1_800_000_000_000;
const copy=()=>original.slice().buffer;
const sig=()=>new AbortController().signal;
const validResponse=(body:BodyInit=original,hash=lock.sha256,written=now)=>new Response(body,{headers:{'x-bh-core-sha256':hash,'x-bh-core-bytes':String(lock.bytes),'x-bh-core-written-ms':String(written)}});
const allowed={usage:10,quota:CORE_DISK_HEADROOM+BUILDING_CORE_DISK_CAP*2+10};
function fakeStorage(entry?:Response,other?:string){
 const items=new Map<string,Response>(),ops:string[]=[];
 if(entry)items.set(key,entry);if(other)items.set(other,new Response('other'));
 const cache={
  async keys(){ops.push('keys');return [...items.keys()].map(u=>new Request(u));},
  async match(r:RequestInfo|URL){ops.push('match:'+String(r));return items.get(String(r))?.clone();},
  async put(r:RequestInfo|URL,v:Response){ops.push('put:'+String(r));items.set(String(r),v.clone());},
  async delete(r:RequestInfo|URL){ops.push('delete:'+String(r));return items.delete(String(r));},
 };
 const storage:CoreDiskStorage={
  async has(n){ops.push('has:'+n);assert.equal(n,BUILDING_CORE_DISK_NAME);return items.size>0;},
  async open(n){ops.push('open:'+n);assert.equal(n,BUILDING_CORE_DISK_NAME);return cache;},
 };
 return {items,ops,cache,storage};
}
function fakeClock(){
 let id=0,visible=true;
 const frames=new Map<number,()=>void>(),idle=new Map<number,()=>void>(),timers=new Map<number,()=>void>();
 const clock:CoreDiskClock={now:()=>now,visible:()=>visible,
  requestFrame:cb=>{frames.set(++id,cb);return id},cancelFrame:n=>{frames.delete(n)},
  requestIdle:cb=>{idle.set(++id,cb);return id},cancelIdle:n=>{idle.delete(n)},
  timeout:cb=>{timers.set(++id,cb);return id as unknown as ReturnType<typeof setTimeout>},
  clearTimeout:n=>{timers.delete(n as unknown as number)},
 };
 const run=(m:Map<number,()=>void>)=>{for(const [id,cb] of [...m]){m.delete(id);cb();}};
 return {clock,frames,idle,timers,frame:()=>run(frames),idleNow:()=>run(idle),expire:()=>run(timers),hide:()=>{visible=false}};
}
// Correctness fixtures are not GPU/CPU timing benchmarks; explicit timeout test still uses 10 ms.
function setup(fs=fakeStorage(),budget=allowed,ms=2000,trace?:CoreDiskTrace){
 const fc=fakeClock(),states:string[]=[];
 const session=createBuildingCoreDiskSession({lock,origin,storage:fs.storage,estimate:async()=>budget,clock:fc.clock,state:s=>states.push(s),trace,readMs:ms,writeMs:2000});
 return {...fs,...fc,states,session};
}
async function until(check:()=>boolean){
 for(let i=0;i<200;i++){if(check())return;await new Promise(r=>setTimeout(r,10));}
 assert.fail('asynchronous state missing');
}
test('guarded default, strict rollback/invalid, conservative quota plus exact cap',()=>{
 for(const q of ['?buildingCoreDiskReview=0','?buildingCoreDiskReview=1&buildingCoreDiskReview=1','?buildingCoreDiskReview=true'])assert.equal(buildingCoreDiskRequested(q,true),false);
 assert.equal(buildingCoreDiskRequested('',false),false);assert.equal(buildingCoreDiskRequested('',true),true);
 assert.equal(buildingCoreDiskRequested('?buildingCoreDiskReview=1',false),false);assert.equal(buildingCoreDiskRequested('?buildingCoreDiskReview=1',true),true);
 assert.equal(coreDiskBudgetAllows(allowed,BUILDING_CORE_DISK_CAP),true);
 assert.equal(coreDiskBudgetAllows(allowed,BUILDING_CORE_DISK_CAP+1),false);
 assert.equal(coreDiskBudgetAllows({usage:10,quota:CORE_DISK_HEADROOM+BUILDING_CORE_DISK_CAP*2+9},BUILDING_CORE_DISK_CAP),false);
 for(const x of [undefined,{}, {usage:-1,quota:1e9},{usage:10,quota:NaN},{usage:20,quota:10}])assert.equal(coreDiskBudgetAllows(x,4),false);
});
test('valid exact stored body hits, no network, no retained write',async()=>{
 const x=setup(fakeStorage(validResponse()));let network=0;
 assert.deepEqual(new Uint8Array(await x.session.load(async()=>{network++;return copy()},sig())),original);
 assert.equal(network,0);assert.deepEqual(x.states,['hit']);
 x.session.afterFirstDraw();assert.equal(x.frames.size,0);
 assert.ok(x.ops.includes('match:'+key));assert.ok(!x.ops.includes('put:'+key));
});
test('wrong version, expired/future timestamp, bad hash, wrong length and oversized body evict only own key and use verified network',async()=>{
 for(const bad of [
  validResponse(original,'f'.repeat(64)),validResponse(original,lock.sha256,now-CORE_DISK_TTL_MS-1),validResponse(original,lock.sha256,now+1),
  validResponse(new Uint8Array([4,3,2,1])),validResponse(new Uint8Array([1,2,3])),validResponse(new Uint8Array([1,2,3,4,5])),
 ]){
  const x=setup(fakeStorage(bad));let n=0;
  assert.deepEqual(new Uint8Array(await x.session.load(async()=>{n++;return copy()},sig())),original);assert.equal(n,1);
  assert.ok(x.ops.includes('delete:'+key));assert.equal(x.items.size,0);x.session.dispose();
 }
});
test('miss writes one exact fixed-version entry only after first actual draw, two RAF and idle',async()=>{
 const x=setup();await x.session.load(async()=>copy(),sig());
 assert.deepEqual(x.states,['miss','pending-first-frame']);assert.ok(!x.ops.some(o=>o.startsWith('put:')));
 x.session.afterFirstDraw();x.frame();assert.equal(x.idle.size,0);x.frame();assert.equal(x.idle.size,1);
 x.idleNow();await until(()=>x.states.includes('stored'));
 assert.equal(x.items.size,1);assert.deepEqual([...x.items.keys()],[key]);assert.equal(x.items.get(key)?.headers.get('x-bh-core-sha256'),lock.sha256);
 assert.deepEqual(new Uint8Array(await x.items.get(key)!.clone().arrayBuffer()),original);
 assert.equal(x.ops.filter(o=>o.startsWith('put:')).length,1);assert.equal(x.timers.size,0);
});
test('quota insufficiency skips actual cache creation/write, miss remains ordinary network',async()=>{
 const x=setup(fakeStorage(),{usage:0,quota:1});
 await x.session.load(async()=>copy(),sig());x.session.afterFirstDraw();x.frame();x.frame();x.idleNow();await until(()=>x.states.includes('write-skipped-budget'));
 assert.deepEqual(x.ops,['has:'+BUILDING_CORE_DISK_NAME]);assert.equal(x.items.size,0);
});
test('foreign entry in app namespace fails closed, never deletes or adds other content',async()=>{
 const other=origin+'/unrelated',x=setup(fakeStorage(undefined,other));
 await x.session.load(async()=>copy(),sig());x.session.afterFirstDraw();x.frame();x.frame();x.idleNow();await until(()=>x.states.includes('write-skipped-owner'));
 assert.deepEqual([...x.items.keys()],[other]);assert.ok(!x.ops.some(o=>o.startsWith('delete:')||o.startsWith('put:')));
});
test('dispose or pending expiry cancels all scheduled jobs, never writes',async()=>{
 for(const action of ['dispose','expire','hidden']){
  const x=setup();await x.session.load(async()=>copy(),sig());x.session.afterFirstDraw();x.frame();
  if(action==='dispose')x.session.dispose();else if(action==='expire')x.expire();else{x.hide();x.frame();x.idleNow();await until(()=>x.states.includes('write-skipped-view'));}
  x.frame();x.idleNow();assert.equal(x.items.size,0);assert.ok(!x.ops.some(o=>o.startsWith('put:')));assert.equal(x.timers.size,0);
 }
});
test('pending network bytes changed after verification do not persist',async()=>{
 const x=setup(),raw=copy();await x.session.load(async()=>raw,sig());new Uint8Array(raw)[0]=9;
 x.session.afterFirstDraw();x.frame();x.frame();x.idleNow();await until(()=>x.states.includes('write-skipped-hash'));
 assert.equal(x.items.size,0);
});
test('cache body stream timeout cancels excess read and falls back once; abort never network',async()=>{
 let cancelled=false,network=0;
 const stalled=new Response(new ReadableStream({cancel(){cancelled=true;}}),{headers:{'x-bh-core-sha256':lock.sha256,'x-bh-core-bytes':String(lock.bytes),'x-bh-core-written-ms':String(now)}});
 const fs=fakeStorage(validResponse());fs.cache.match=async()=>stalled;
 const x=setup(fs,allowed,10);
 assert.deepEqual(new Uint8Array(await x.session.load(async()=>{network++;return copy()},sig())),original);
 assert.equal(network,1);await until(()=>cancelled);x.session.dispose();
 const y=setup(fakeStorage(validResponse())),controller=new AbortController();controller.abort();
 await assert.rejects(y.session.load(async()=>{network++;return copy()},controller.signal));assert.equal(network,1);
});
test('storage API error fails back to exact original network without new storage and invalid lock cannot create session',async()=>{
 const fs=fakeStorage();fs.storage.has=async()=>{throw Error('storage blocked')};
 const x=setup(fs);assert.deepEqual(new Uint8Array(await x.session.load(async()=>copy(),sig())),original);x.session.dispose();
 assert.throws(()=>createBuildingCoreDiskSession({lock:{...lock,bytes:BUILDING_CORE_DISK_CAP+1},origin,storage:fs.storage,estimate:async()=>allowed,clock:x.clock}),/Invalid/);
 assert.throws(()=>createBuildingCoreDiskSession({lock,origin:'https://example.test/path',storage:fs.storage,estimate:async()=>allowed,clock:x.clock}),/Invalid/);
});

test('old-version entry is replaced with exactly one current-version key after successful refresh',async()=>{
 const x=setup(fakeStorage(validResponse(original,'f'.repeat(64))));
 await x.session.load(async()=>copy(),sig());x.session.afterFirstDraw();x.frame();x.frame();x.idleNow();await until(()=>x.states.includes('stored'));
 assert.deepEqual([...x.items.keys()],[key]);assert.equal(x.items.get(key)!.headers.get('x-bh-core-sha256'),lock.sha256);
 assert.equal(x.ops.filter(o=>o==='delete:'+key).length,1);assert.equal(x.ops.filter(o=>o==='put:'+key).length,1);
});
test('browser quota failure after estimate does not retry, change UI, or add extra entries',async()=>{
 const fs=fakeStorage();let puts=0;fs.cache.put=async()=>{puts++;throw new DOMException('quota','QuotaExceededError')};
 const x=setup(fs);
 assert.deepEqual(new Uint8Array(await x.session.load(async()=>copy(),sig())),original);
 x.session.afterFirstDraw();x.frame();x.frame();x.idleNow();await until(()=>x.states.includes('write-unavailable'));
 assert.equal(puts,1);assert.equal(x.items.size,0);
});

test('guarded automatic storage only in exact modern desktop eligibility',()=>{
 const ok={secure:true,visible:true,width:1280,coarse:false,mobile:false,memoryGiB:8,saveData:false,storageSupported:true,idleSupported:true};
 assert.equal(buildingCoreDiskEligible(ok),true);
 for(const change of [{secure:false},{visible:false},{width:899},{width:NaN},{coarse:true},{mobile:true},{memoryGiB:undefined},{memoryGiB:4},{memoryGiB:Infinity},{saveData:true},{storageSupported:false},{idleSupported:false}]){
  assert.equal(buildingCoreDiskEligible({...ok,...change}),false,JSON.stringify(change));
 }
});
test('ordinary verified west upper-GF route only; prior/fallback/original/other mode do not access disk',()=>{
 for(const [search,mountedBuilding,expected] of [
  ['',true,true],['?buildingCoreDiskReview=1',true,true],['?buildingCoreDiskReview=0',true,false],
  ['?buildingCoreDiskReview=1&buildingCoreDiskReview=1',true,false],['?buildingCoreDiskReview=broken',true,false],
  ['?westCornerReview=0',true,false],['?westCornerReview=bad',true,false],['?westUpperGfReview=0',true,false],
  ['?westUpperGfReview=1&westUpperGfReview=1',true,false],['?canonicalOriginal=1',true,false],
  ['',false,false],['?buildingCoreDiskReview=1',false,false],
 ] as const){
  const west=westCornerReviewRequested(search,mountedBuilding);
  assert.equal(buildingCoreDiskRequested(search,west&&westUpperGfReviewRequested(search,west)),expected,search);
 }
});


test('diagnostic trace strictly loopback-only and rejects ambiguous flags',()=>{
 for(const host of ['127.0.0.1','localhost','[::1]'])assert.equal(buildingCoreDiskTraceRequested('?buildingCoreDiskTrace=1',host),true);
 for(const q of ['', '?buildingCoreDiskTrace=0','?buildingCoreDiskTrace=1&buildingCoreDiskTrace=1','?buildingCoreDiskTrace=true'])assert.equal(buildingCoreDiskTraceRequested(q,'localhost'),false);
 assert.equal(buildingCoreDiskTraceRequested('?buildingCoreDiskTrace=1','barclayhousemanchestergf.vercel.app'),false);
});
test('timing diagnostic preserves exact write semantics including sink errors',async()=>{
 const events:string[]=[];
 const x=setup(fakeStorage(),allowed,2000,(phase)=>{events.push(phase);if(phase==='hash-start')throw Error('diagnostic sink')});
 await x.session.load(async()=>copy(),sig());x.session.afterFirstDraw();x.frame();x.frame();x.idleNow();await until(()=>x.states.includes('stored'));
 const expected=['read-start','read-end','state-miss','network-start','network-verified','lease-start','state-pending-first-frame','after-first-draw','post-draw-raf-one','post-draw-raf-two','idle-requested','idle-admitted','quota-start','quota-end','hash-start','hash-end','owner-start','owner-end','state-writing','put-start','put-end','state-stored'];
 assert.deepEqual(events,expected);assert.equal(x.items.size,1);assert.deepEqual(new Uint8Array(await x.items.get(key)!.clone().arrayBuffer()),original);
});
test('diagnostic distinguishes lease expiry before post-draw admission without retaining body',async()=>{
 const events:string[]=[];const x=setup(fakeStorage(),allowed,2000,(phase)=>events.push(phase));
 await x.session.load(async()=>copy(),sig());x.session.afterFirstDraw();x.frame();x.expire();x.frame();x.idleNow();
 assert.ok(events.includes('lease-expiry-fired'));assert.ok(!events.includes('idle-admitted'));assert.ok(!events.includes('hash-start'));assert.equal(x.items.size,0);
 assert.deepEqual(x.states,['miss','pending-first-frame','write-expired']);
});
