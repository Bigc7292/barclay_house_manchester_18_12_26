import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {apartmentFurnishingPriority,readApartmentAdmissionEntry,sameApartmentAdmissionEntry,type ApartmentWalkEntry} from './apartmentAssetAdmission';
import {AssetLoadAdmissionQueue} from './assetLoadAdmissionQueue';
import {effectiveAssetLoadPriority,effectiveAssetAdmission,promoteAssetLoadPriority,takeNextAssetJob,type AssetLoadPriorityToken} from './g13AssetPriorityReview';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
import {LOWER_GF_CORE_REPLACEMENTS,LOWER_GF_EXTRA_PLACEMENTS,LOWER_GF_EXTERIOR_PLACEMENTS,MASTER_ASSET_CATALOG,TWOBED_FURNISHING_PLACEMENTS} from '../data/furnishingManifest';

const lower='http://127.0.0.1:5478/?space=lowergf&unit=g12&preset=g12_bed2&walk=1&model=project&tod=noon&apartmentAssetAdmissionReview=1';
const typical='http://localhost:5478/?space=interior&preset=i_kitchen&walk=1&model=project&tod=noon&apartmentAssetAdmissionReview=1';
test('direct local single-room Walk only; flag/query/host malformed or conflict fails closed',()=>{
 assert.deepEqual(readApartmentAdmissionEntry(lower),{space:'lowergf',unit:'g12',preset:'g12_bed2'});
 assert.deepEqual(readApartmentAdmissionEntry(typical),{space:'interior',preset:'i_kitchen'});
 assert.ok(readApartmentAdmissionEntry(lower+'&mode=pro'));
 for(const href of [lower.replace('127.0.0.1:5478','example.com'),lower.replace('http:','https:'),lower.replace('g12_bed2','lgf_all'),lower.replace('g12_bed2','g12_overview'),lower.replace('g12_bed2','g11_bed'),lower.replace('walk=1','walk=0'),lower.replace('Review=1','Review=%31'),lower+'&apartmentAssetAdmissionReview=1',lower+'&g13AssetPriorityReview=1',lower+'&unknown=1',lower+'#foo',typical+'&unit=g12',typical.replace('i_kitchen','interior'),lower.replace('space=lowergf','space=map3d'),lower.replace('space=lowergf','space=building')])assert.equal(readApartmentAdmissionEntry(href),null,href);
 assert.ok(sameApartmentAdmissionEntry(readApartmentAdmissionEntry(lower)!,lower));
 assert.equal(sameApartmentAdmissionEntry(readApartmentAdmissionEntry(lower)!,lower.replace('g12_bed2','g12_bed1')),false);
});

test('strict selected room priority: collidable, essential parent/light, then room decor, same unit and outside',()=>{
 let active=true;const scope={entry:readApartmentAdmissionEntry(lower)!,active:()=>active};
 const rank=(id:string,room:string,key:string,collidable=false)=>apartmentFurnishingPriority(scope,id,room,key,collidable)!;
 assert.equal(rank('g12_bed2','g12_bed2','double_bed',true).level,3);
 assert.equal(rank('g12_bed2_ns','g12_bed2','bedside_nightstand').level,3);
 assert.equal(rank('g12_bed2_ns_prop_0','g12_bed2','bedside_lamp').level,3);
 assert.equal(rank('g12_bed2_plant','G.12 Bedroom 2','plant_floor_medium').level,2);
 assert.equal(rank('g12_bed1','g12_bed1','double_bed',true).level,1);
 assert.equal(rank('g13_bed2','g13_bed2','double_bed',true).level,0);
 assert.equal(rank('ext_tree','Rochdale Canal Towpath','canal_tree_large').level,0);
 assert.equal(rank('g11_bed','g12_bed2','double_bed',true).level,0); // IDs must agree with room
 const t={entry:readApartmentAdmissionEntry(typical)!,active:()=>active};
 assert.equal(apartmentFurnishingPriority(t,'tb_fridge_freezer','Kitchen','fridge_freezer',true)?.level,3);
 assert.equal(apartmentFurnishingPriority(t,'tb_kettle','Kitchen','kitchen_kettle')?.level,2);
 assert.equal(apartmentFurnishingPriority(t,'tb_sofa','Living & Dining Room','sofa_main',true)?.level,0);
 const token=rank('g12_bed2','g12_bed2','double_bed',true);
 assert.ok(effectiveAssetAdmission(token));active=false;
 assert.equal(effectiveAssetAdmission(token),false);assert.equal(effectiveAssetLoadPriority(token),0);
 assert.equal(apartmentFurnishingPriority(undefined,'g12_bed2','g12_bed2','double_bed',true),undefined);
});

const flush=()=>new Promise<void>(resolve=>setImmediate(resolve));
function controlledQueue(capacity:number){
 const posted:(()=>void)[]=[];const started:string[]=[];const done=new Map<string,()=>void>();let running=0,maxRunning=0;
 const q=new AssetLoadAdmissionQueue(capacity,fn=>posted.push(fn));
 const submit=(id:string,token:AssetLoadPriorityToken)=>q.enqueue(()=>{started.push(id);running++;maxRunning=Math.max(maxRunning,running);return new Promise<void>(resolve=>done.set(id,()=>{running--;done.delete(id);resolve();}));},token);
 return{posted,started,done,q,submit,max:()=>maxRunning};
}
test('default starts original four synchronously, next on release; no timers or ordering change',async()=>{
 const h=controlledQueue(4);const jobs=['a','b','c','d','e','f'].map(id=>h.submit(id,{level:0}));
 assert.deepEqual(h.started,['a','b','c','d']);assert.equal(h.posted.length,0);
 h.done.get('b')!();await flush();assert.deepEqual(h.started,['a','b','c','d','e']);
 h.done.get('d')!();await flush();assert.deepEqual(h.started,['a','b','c','d','e','f']);for(const finish of [...h.done.values()])finish();await Promise.all(jobs);assert.equal(h.max(),4);assert.equal(h.posted.length,0);
});
test('review collects full synchronous initial batch, stable rank-3 starts first, posts next tick between completed families; no duplicate/no dropped job',async()=>{
 const h=controlledQueue(4),active=()=>true,initial=[['offA',0],['decor',2],['otherRoom',1],['critical1',3],['critical2',3],['offB',0],['critical3',3],['critical4',3]] as const;
 const jobs=initial.map(([id,level])=>h.submit(id,{level,active,deferAdmission:active}));
 assert.deepEqual(h.started,[]);assert.equal(h.posted.length,1);h.posted.shift()!();assert.deepEqual(h.started,['critical1','critical2','critical3','critical4']);
 h.done.get('critical2')!();h.done.get('critical3')!();await flush();assert.equal(h.posted.length,1);assert.equal(h.started.length,4);
 h.posted.shift()!();assert.deepEqual(h.started.slice(-2),['decor','otherRoom']);
 for(const finish of [...h.done.values()])finish();await flush();assert.equal(h.posted.length,1);h.posted.shift()!();assert.deepEqual(h.started.slice(-2),['offA','offB']);
 for(const finish of [...h.done.values()])finish();await Promise.all(jobs);assert.deepEqual([...h.started].sort(),initial.map(([id])=>id).sort());assert.equal(h.max(),4);assert.equal(h.posted.length,0);
});
test('waiting shared normalized identity can be promoted; scope change returns remaining jobs to FIFO, no restart',async()=>{
 const h=controlledQueue(2);let valid=true;const active=()=>valid;
 const old:AssetLoadPriorityToken={level:0,active,deferAdmission:active};const high:AssetLoadPriorityToken={level:3,active,deferAdmission:active};
 const jobs=[h.submit('older',old),h.submit('mid',{level:1,active,deferAdmission:active}),h.submit('new',high),h.submit('last',{level:2,active,deferAdmission:active})];
 assert.equal(old.waiting,true);promoteAssetLoadPriority(old,high);h.posted.shift()!();assert.deepEqual(h.started,['older','new']);
 const runningRank=old.level;promoteAssetLoadPriority(old,{level:2,active});assert.equal(old.level,runningRank);
 valid=false;for(const finish of [...h.done.values()])finish();await flush();assert.deepEqual(h.started,['older','new','mid','last']);assert.equal(h.posted.length,0);for(const finish of [...h.done.values()])finish();await Promise.all(jobs);
});
test('scope changes before first posted pump return all waiting jobs to original order',async()=>{
 const h=controlledQueue(2);let active=true;const check=()=>active;const jobs=[h.submit('old',{level:0,active:check,deferAdmission:check}),h.submit('rank3',{level:3,active:check,deferAdmission:check}),h.submit('rank2',{level:2,active:check,deferAdmission:check})];active=false;h.posted.shift()!();assert.deepEqual(h.started,['old','rank3']);h.done.get('old')!();await flush();assert.deepEqual(h.started,['old','rank3','rank2']);for(const finish of [...h.done.values()])finish();await Promise.all(jobs);
});
test('rejection and synchronously thrown loader release slot, all jobs still settle; failed posting and throwing scope fail closed',async()=>{
 const h=controlledQueue(1),active=()=>true;
 const a=h.q.enqueue(async()=>{throw new Error('asset rejected')},{level:2,active,deferAdmission:active});a.catch(()=>{});
 const b=h.q.enqueue(()=>{throw Error('loader threw')},{level:1,active,deferAdmission:active});b.catch(()=>{});
 const c=h.submit('remaining',{level:0,active,deferAdmission:active});h.posted.shift()!();await assert.rejects(a,/asset rejected/);await flush();h.posted.shift()!();await assert.rejects(b,/loader threw/);await flush();h.posted.shift()!();h.done.get('remaining')!();await c;assert.deepEqual(h.started,['remaining']);
 const fallback=new AssetLoadAdmissionQueue(1,()=>{throw Error('timer unavailable')});assert.equal(await fallback.enqueue(async()=>7,{level:2,active,deferAdmission:active}),7);
 assert.equal(effectiveAssetAdmission({level:0,deferAdmission:()=>{throw Error('invalid route')}}),false);
});

test('real source catalogue registration parity, selected room priorities and all declared slots remain; no asset skip',()=>{
 const lowerCore=LOWER_GF_FURNITURE.flatMap(f=>{const r=LOWER_GF_CORE_REPLACEMENTS[f.kind];return r?[{id:f.id,key:r.assetKey,room:f.roomId,collidable:f.collidable},...(r.decorProps??[]).map((d,i)=>({id:`${f.id}_prop_${i}`,key:d.assetKey,room:f.roomId,collidable:false}))]:[]});
 const lowerSlots=[...lowerCore,...LOWER_GF_EXTRA_PLACEMENTS.map(f=>({id:f.id,key:f.assetKey,room:f.roomLabel,collidable:f.collidable})),...LOWER_GF_EXTERIOR_PLACEMENTS.map(f=>({id:f.id,key:f.assetKey,room:'Rochdale Canal Towpath',collidable:false}))];
 const typicalSlots=TWOBED_FURNISHING_PLACEMENTS.map(f=>({id:f.id,key:f.assetKey,room:f.roomLabel,collidable:f.collidable}));
 for(const entry of [readApartmentAdmissionEntry(lower)!,readApartmentAdmissionEntry(typical)!,{space:'lowergf',unit:'g11',preset:'g11_lounge'} as const]){
  const slots=entry.space==='lowergf'?lowerSlots:typicalSlots,scope={entry,active:()=>true};
  const jobs=slots.map(f=>({...f,priority:apartmentFurnishingPriority(scope,f.id,f.room,f.key,f.collidable)}));
  const sorted=[] as typeof jobs;const copy=[...jobs];while(copy.length)sorted.push(takeNextAssetJob(copy)!);
  assert.deepEqual(sorted.map(x=>x.id).sort(),slots.map(x=>x.id).sort());
  assert.ok(sorted.slice(0,3).every(x=>x.priority?.level===3));
  // Real current source declared furniture paths, never transformed/removed by ranker.
  assert.deepEqual(sorted.map(x=>[x.id,MASTER_ASSET_CATALOG[x.key].url]).sort(),slots.map(x=>[x.id,MASTER_ASSET_CATALOG[x.key].url]).sort());
  console.log(entry,'declared slots',slots.length,'critical',jobs.filter(x=>x.priority?.level===3).length,'room',jobs.filter(x=>x.priority?.level===2).length,'same unit',jobs.filter(x=>x.priority?.level===1).length);
 }
 const lowerScene=readFileSync(new URL('./buildLowerGfScene.ts',import.meta.url),'utf8'),typicalViewer=readFileSync(new URL('../components/ThreeBarclayViewer.tsx',import.meta.url),'utf8'),loader=readFileSync(new URL('./barclayAssetLoader.ts',import.meta.url),'utf8');
 assert.equal([...lowerScene.matchAll(/initialAdmissionPriority: apartmentFurnishingPriority\(/g)].length,4);
 assert.equal([...typicalViewer.matchAll(/initialAdmissionPriority: apartmentFurnishingPriority\(/g)].length,1);
 assert.match(loader,/loadPriority: opts.initialAdmissionPriority \?\? opts.loadPriority/);
 assert.match(loader,/const key = makeCacheKey\(url, targetDimsM, fitMode, anchorMode, yawOffsetRad\);/);
 assert.match(loader,/opts\.onLoaded\?\.\(slotGroup, spec, size\);/);
});

test('registration-batch first four distinct normalized source jobs are current-room critical, including lower shared-master promotion',()=>{
 type Registration={id:string;key:keyof typeof MASTER_ASSET_CATALOG;room:string;collidable?:boolean;initial:boolean;dims?:readonly[number,number,number]};
 const core:Registration[]=LOWER_GF_FURNITURE.flatMap(f=>{const r=LOWER_GF_CORE_REPLACEMENTS[f.kind];return r?[{id:f.id,key:r.assetKey,room:f.roomId,collidable:f.collidable,initial:true}]:[]}); // dependent props register only after parent load
 const lower:Registration[]=[...core,...LOWER_GF_EXTRA_PLACEMENTS.filter(f=>f.id!=='g12_floor_lamp').map(f=>({id:f.id,key:f.assetKey,room:f.roomLabel,collidable:f.collidable,initial:true,dims:f.targetDimsOverride})),...LOWER_GF_EXTERIOR_PLACEMENTS.map(f=>({id:f.id,key:f.assetKey,room:'Rochdale Canal Towpath',initial:true}))];
 const typical:Registration[]=TWOBED_FURNISHING_PLACEMENTS.map(f=>({id:f.id,key:f.assetKey,room:f.roomLabel,collidable:f.collidable,initial:true,dims:f.targetDimsOverride}));
 const jobKeys=(entry:ApartmentWalkEntry,slots:Registration[])=>{
  const masters=new Map<string,{key:Registration['key'];priority:AssetLoadPriorityToken;subscribers:string[]}>();
  for(const s of slots){const spec=MASTER_ASSET_CATALOG[s.key];if(spec.renderMode!=='model'||!spec.url)continue;const key=`${spec.url}|${(s.dims??spec.targetDimsM).join('x')}|${spec.fitMode??'uniform_box'}|${spec.anchorMode??'bottom_center'}|${(spec.yawOffsetRad??0).toFixed(4)}`;
   const token=apartmentFurnishingPriority({entry,active:()=>true},s.id,s.room,s.key,s.collidable)!;token.waiting=true;
   const prev=masters.get(key);if(prev){prev.subscribers.push(s.id);promoteAssetLoadPriority(prev.priority,token);}else masters.set(key,{key:s.key,priority:token,subscribers:[s.id]});
  }
  const order=[...masters.values()],waiting=[...order],review=[] as typeof order;while(waiting.length)review.push(takeNextAssetJob(waiting)!);
  return {normal:order.slice(0,4),first:review.slice(0,4),review};
 };
 const room=jobKeys(readApartmentAdmissionEntry('http://127.0.0.1:5478/?space=lowergf&unit=g12&preset=g12_bed2&walk=1&model=project&tod=noon&apartmentAssetAdmissionReview=1')!,lower);
 assert.deepEqual(room.normal.map(x=>x.key),['sofa_main','coffee_table','tv_console','plant_floor_tall']);
 assert.deepEqual(room.first.map(x=>x.key),['double_bed','bedside_nightstand','fitted_wardrobe','study_desk']);
 assert.ok(room.first.every(x=>x.subscribers.some(id=>id.startsWith('g12_'))));
 const kitchen=jobKeys(readApartmentAdmissionEntry('http://127.0.0.1:5478/?space=interior&preset=i_kitchen&walk=1&model=project&tod=noon&apartmentAssetAdmissionReview=1')!,typical);
 assert.deepEqual(kitchen.normal.map(x=>x.key),['sofa_main','coffee_table','coffee_table_bowl','coffee_table_candles']);
 assert.deepEqual(kitchen.first.map(x=>x.key),['kitchen_range_cooker','cooker_hood','fridge_freezer','kitchen_washing_machine']);
 assert.ok(kitchen.first.every(x=>x.priority.level===3));
});
