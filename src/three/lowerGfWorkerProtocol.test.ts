import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createLatestWorkerStateQueue,workerInitialState,type WorkerStateIntent} from './lowerGfWorkerProtocol';
import {createLowerGfCanvas,createLowerGfTextureLoader} from './lowerGfCanvas';
test('bounded desired-state transport waits for real render returns, not accepted acknowledgements',()=>{
 const sent:WorkerStateIntent[]=[];
 const q=createLatestWorkerStateQueue(x=>sent.push(x));
 let s=workerInitialState();
 for(let i=0;i<1000;i++){s={...s,yaw:i*.01};q.set(s);}
 assert.equal(sent.length,0);
 q.onAccepted(0);assert.equal(sent.length,0);
 q.onRenderReturned(0);assert.equal(sent.length,1);
 assert.equal(sent[0].seq,1000);assert.equal(sent[0].state.yaw,9.99);
 q.set({...s,main:false});q.set({...s,main:false,lamps:true});
 q.onAccepted(1000);assert.equal(sent.length,1);
 q.onRenderReturned(999);q.onRenderReturned(1001);assert.equal(sent.length,1);
 q.onRenderReturned(1000);assert.equal(sent.length,2);
 assert.deepEqual(sent[1],{kind:'state',seq:1002,state:{...s,main:false,lamps:true}});
 q.onRenderReturned(1000);assert.equal(sent.length,2);
 q.onRenderReturned(1002);assert.equal(q.returned,1002);assert.equal(q.accepted,1002);
});
test('public DOM adapter returns the original canvas/TextureLoader implementation',()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'document');
 const stub={tag:'canvas'};
 Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:(name:string)=>{assert.equal(name,'canvas');return stub;}}});
 try{assert.equal(createLowerGfCanvas(),stub);assert.equal((createLowerGfTextureLoader() as any).constructor.name,'TextureLoader');}
 finally{if(previous)Object.defineProperty(globalThis,'document',previous);else Reflect.deleteProperty(globalThis,'document');}
});
test('worker matches source lighting profile and exact production builder default feature expressions',()=>{
 const app=readFileSync('src/components/ThreeLowerGfViewer.tsx','utf8');
 const worker=readFileSync('src/three/lowerGfWorkerScene.ts','utf8');
 const profile=(s:string)=>s.slice(s.indexOf('const lgfLightingProfiles:'),s.indexOf('const applyTimeOfDay =')).trim();
 assert.equal(profile(worker),profile(app));
 const selected=app.split('\n').filter(x=>/^\s+g13\w+: (releasedInteriorFeature|g13\w+Requested)/.test(x));
 assert.ok(selected.length>=14);
 for(const line of selected){
  assert.ok(worker.includes(line.replaceAll('window.location.search','search').replaceAll('activePresetRef.current',"'lgf_all'").trim()),line);
 }
 assert.match(worker,/buildLowerGfScene\(\{/);
 assert.match(worker,/shadowMap.enabled=true/);
 assert.match(worker,/sunLight.shadow.mapSize.set\(1024,1024\)/);
 assert.match(worker,/renderer.render\(scene,camera\);[\s\S]*kind:'render-returned'/);
});
