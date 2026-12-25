import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {mirrorWarmRequested,mirrorWarmMeshCandidates,mirrorTargetMatches,captureWarmPrograms,createLowerGfMirrorWarm} from './lowerGfMirrorTargetWarm';

test('mirror warm strict raw opt-in only',()=>{
 for(const q of ['','?lgfMirrorWarm=0','?lgfMirrorWarm=01','?lgfMirrorWarm=%31','?lgfMirrorWarm=1&lgfMirrorWarm=1'])assert.equal(mirrorWarmRequested(q),false);
 assert.equal(mirrorWarmRequested('?lgfRuntimePoints=1&lgfMirrorWarm=1'),true);
});
test('actual visible source representatives dedup only exact geometry/material/traits, reject unsupported nodes',()=>{
 const s=new T.Scene(),g=new T.BoxGeometry(),m=new T.MeshPhysicalMaterial();
 const a=new T.Mesh(g,m),b=new T.Mesh(g,m),c=new T.Mesh(g,m);c.receiveShadow=true;
 const hidden=new T.Mesh(g,new T.MeshStandardMaterial());hidden.visible=false;
 const parent=new T.Mesh(g,new T.MeshStandardMaterial());parent.add(new T.Group());
 const multi=new T.Mesh(g,[m,m]),transparent=new T.Mesh(g,new T.MeshStandardMaterial({transparent:true,side:T.DoubleSide}));
 s.add(a,b,c,hidden,parent,multi,transparent,new T.Mesh(g,new T.MeshBasicMaterial()));
 assert.deepEqual([...mirrorWarmMeshCandidates(s).values()],[a,c]);
 m.needsUpdate=true;assert.deepEqual([...mirrorWarmMeshCandidates(s).values()],[a,c]);
});
test('mirror target exact format and real program object identity, not mutable material pointer',()=>{
 const t=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:4});
 assert.equal(mirrorTargetMatches(t),true);t.samples=0;assert.equal(mirrorTargetMatches(t),false);
 const p={id:1,program:{}},q={id:2,program:{}},r={id:3,program:{}};
 assert.deepEqual(captureWarmPrograms(new Set([p,q]),[p,q,r],[q,r]),[r,q]);t.dispose();
});
function setup(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const mat=new T.MeshStandardMaterial(),mesh=new T.Mesh(new T.BoxGeometry(),mat);scene.add(mesh);
 let current:T.WebGLRenderTarget|null=null;let viewport=new T.Vector4(1,2,800,600),scissor=new T.Vector4(1,1,600,400),scissorTest=true;
 let ready=false,active=true,fail=false,disposed=0,calls=0,scoped=false;
 const prog={id:2,program:{},isReady:()=>ready},prior={id:1,program:{},isReady:()=>true};
 const jobs=new Map<number,(d:{timeRemaining():number})=>void>();let id=0;const messages:any[]=[];
 const renderer={
  shadowMap:{autoUpdate:true},info:{programs:[prior]},properties:{get:()=>({currentProgram:prog})},
  getRenderTarget:()=>current,setRenderTarget:(v:T.WebGLRenderTarget|null)=>{current=v;if(v){assert.ok(mirrorTargetMatches(v));v.addEventListener('dispose',()=>disposed++);}},
  getViewport:(v:T.Vector4)=>v.copy(viewport),setViewport:(v:T.Vector4)=>{viewport=v.clone();},
  getScissor:(v:T.Vector4)=>v.copy(scissor),setScissor:(v:T.Vector4)=>{scissor=v.clone();},
  getScissorTest:()=>scissorTest,setScissorTest:(v:boolean)=>{scissorTest=v;},
  compile:(obj:T.Object3D,cam:T.Camera,targetScene:T.Scene)=>{
   calls++;assert.equal(obj,mesh);assert.notEqual(cam,camera);assert.equal(targetScene,scene);
   assert.equal(scoped,true);assert.equal(renderer.shadowMap.autoUpdate,false);assert.ok(current);
   if(fail)throw Error('simulated compile failure');
   renderer.info.programs.push(prog);return new Set([mat]);
  }
 };
 const warm=createLowerGfMirrorWarm({renderer:renderer as unknown as T.WebGLRenderer,scene,camera,
  runtimeScope:draw=>{scoped=true;try{draw();}finally{scoped=false;}},
  isIdle:()=>active,report:n=>messages.push(n),
  schedule:fn=>{jobs.set(++id,fn);return id;},cancel:n=>{jobs.delete(n);},
 });
 const run=(budget=10)=>{const entry=[...jobs][0];assert.ok(entry);jobs.delete(entry[0]);entry[1]({timeRemaining:()=>budget});};
 return {warm,scene,renderer,jobs,messages,run,stats:()=>({calls,disposed,current,viewport:viewport.toArray(),scissor:scissor.toArray(),scissorTest}),
  setReady:()=>ready=true,setActive:(v:boolean)=>active=v,setFail:()=>fail=true};
}
test('idle compile uses real leaf/targetScene, no render, restores state, pending KHR then exact ready',()=>{
 const x=setup();x.warm.kick();x.setActive(false);x.run();assert.equal(x.stats().calls,0);
 x.setActive(true);x.warm.kick();x.run(3);assert.equal(x.stats().calls,0);
 x.warm.kick();x.run();assert.equal(x.messages.at(-1).pendingPrograms,1);
 assert.deepEqual(x.stats(),{calls:1,disposed:0,current:null,viewport:[1,2,800,600],scissor:[1,1,600,400],scissorTest:true});
 assert.equal(x.renderer.shadowMap.autoUpdate,true);x.setReady();x.run();assert.equal(x.messages.at(-1).readyPrograms,1);
 assert.equal(x.messages.at(-1).createdPrograms,1);x.warm.kick();x.warm.dispose();assert.equal(x.jobs.size,0);assert.equal(x.stats().disposed,1);
});
test('compile error restores state and disposes probe only, no retry',()=>{
 const x=setup();x.setFail();x.warm.kick();x.run();assert.equal(x.messages.at(-1).status,'bounded-stop');assert.match(x.messages.at(-1).reason,/simulated/);
 assert.equal(x.stats().current,null);assert.equal(x.stats().disposed,1);assert.equal(x.renderer.shadowMap.autoUpdate,true);
 x.warm.kick();assert.equal(x.jobs.size,0);
});
test('unknown actual reflector target prevents dispatch',()=>{
 const x=setup();const mirror=Object.assign(new T.Object3D(),{isReflector:true,getRenderTarget:()=>new T.WebGLRenderTarget(512,512)});
 x.scene.add(mirror);x.warm.kick();x.run();assert.equal(x.stats().calls,0);assert.match(x.messages.at(-1).reason,/Unknown mirror/);
});
