import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {reflectedKeyWarmRequested,deriveReflectedProgramKey,isolatedCompileView,createReflectedKeyWarm} from './lowerGfReflectedKeyWarm';
const color={outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping};
function keyFor(m:T.Material&{defines?:Record<string,unknown>},shader:string,variant='0',{
 output=T.SRGBColorSpace,tone=m.toneMapped?T.ACESFilmicToneMapping:T.NoToneMapping,custom=m.customProgramCacheKey(),
}:{output?:string;tone?:number;custom?:string}={}){
 const prefix=shader.split(',');for(const n in m.defines)prefix.push(n,String(m.defines[n]??''));
 const fields=Array.from({length:56},()=> '0');fields[0]='highp';fields[1]=output;fields[49]=String(tone);fields[53]=variant;fields[55]=T.SRGBColorSpace;
 return [...prefix,...fields,custom].join(',');
}
test('strict independent opt-in target key exact layout, material class/defines/custom tail guard',()=>{
 for(const q of ['','?lgfMirrorKeyWarm=0','?lgfMirrorKeyWarm=%31','?lgfMirrorKeyWarm=1&lgfMirrorKeyWarm=1'])assert.equal(reflectedKeyWarmRequested(q),false);
 assert.equal(reflectedKeyWarmRequested('?lgfRuntimePoints=1&lgfMirrorKeyWarm=1'),true);
 const std=new T.MeshStandardMaterial(),p=new T.MeshPhysicalMaterial({clearcoat:.9}),b=new T.MeshBasicMaterial({toneMapped:false}),sh=new T.ShaderMaterial();
 for(const [m,id] of [[std,'physical'],[p,'physical'],[b,'basic'],[sh,'23,24']] as const){
  m.customProgramCacheKey=()=> 'exact custom key,comma allowed only tail';
  const screen=keyFor(m,id),target=keyFor(m,id,'0',{output:T.LinearSRGBColorSpace,tone:T.NoToneMapping});
  assert.equal(deriveReflectedProgramKey(screen,m,color),target);
  assert.equal(deriveReflectedProgramKey(screen,m,{...color,toneMapping:T.NoToneMapping}),null);
  assert.equal(deriveReflectedProgramKey(screen+'unexpected',m,color),null);
 }
 assert.equal(deriveReflectedProgramKey('anything',new T.RawShaderMaterial(),color),null);
});
test('isolated compile view exact original material and geometry, no child traversal, retains instancing flags',()=>{
 const m=new T.MeshStandardMaterial(),g=new T.BoxGeometry(),o=new T.InstancedMesh(g,[m,new T.MeshBasicMaterial()],3);
 o.add(new T.Group());const view=isolatedCompileView(o,g,m) as T.InstancedMesh;
 assert.equal(view.isInstancedMesh,true);assert.equal(view.geometry,g);assert.equal(view.material,m);assert.equal(view.instanceMatrix,o.instanceMatrix);
 const visited:T.Object3D[]=[];view.traverse(n=>visited.push(n));assert.deepEqual(visited,[view]);assert.equal(o.children.length,1);assert.equal(Array.isArray(o.material),true);
});
function setup(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(),mat=new T.MeshStandardMaterial(),g=new T.BoxGeometry(),a=new T.Mesh(g,mat),b=new T.Mesh(new T.BoxGeometry(),mat);
 scene.add(a,b);const mirror=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:4});
 scene.add(Object.assign(new T.Object3D(),{isReflector:true,getRenderTarget:()=>mirror}));
 const key=keyFor(mat,'physical'),targetKey=deriveReflectedProgramKey(key,mat,color)!;
 const primary={id:1,cacheKey:key,program:{},isReady:()=>true,getUniforms:()=>{}};
 let ready=false,uniforms=0,polls=0,calls=0,draws=0,scoped=false,disposed=0,active=true,enabled=true,wrong=false,errors=false;
 const reflected={id:2,cacheKey:targetKey,program:{},isReady:()=>{polls++;return ready;},getUniforms:()=>{assert.equal(ready,true);uniforms++;},diagnostics:{runnable:true}};
 let current:T.WebGLRenderTarget|null=null,currentProgram=primary as typeof primary|typeof reflected;
 const last=new Map<T.Material,typeof primary|typeof reflected>();
 let viewport=new T.Vector4(1,2,800,600),scissor=new T.Vector4(3,4,100,100),scissorTest=true;
 const rr={...color,info:{programs:[primary] as (typeof primary|typeof reflected)[]},shadowMap:{autoUpdate:true},debug:{onShaderError:null},
  properties:{get:(m:T.Material)=>({currentProgram:last.get(m)})},
  getRenderTarget:()=>current,setRenderTarget:(t:T.WebGLRenderTarget|null)=>{current=t;if(t&&t!==mirror)t.addEventListener('dispose',()=>disposed++);},
  getViewport:(v:T.Vector4)=>v.copy(viewport),setViewport:(v:T.Vector4)=>{viewport=v.clone();},
  getScissor:(v:T.Vector4)=>v.copy(scissor),setScissor:(v:T.Vector4)=>{scissor=v.clone();},getScissorTest:()=>scissorTest,setScissorTest:(v:boolean)=>{scissorTest=v;},
  renderBufferDirect:(_c:any,_s:any,_g:any,m:T.Material,_o:any,_group:any)=>{draws++;last.set(m,currentProgram);},
  compile:(view:T.Mesh,_c:T.Camera,targetScene:T.Scene)=>{
   calls++;assert.equal(view.geometry,g);assert.equal(view.material,mat);assert.deepEqual(view.children,[]);assert.equal(targetScene,scene);assert.equal(scoped,true);assert.equal(rr.shadowMap.autoUpdate,false);
   if(errors)throw Error('compile failed');
   if(!wrong)rr.info.programs.push(reflected);
   return new Set([mat]);
  },
 };
 const original=rr.renderBufferDirect,jobs=new Map<number,(d:{timeRemaining():number})=>void>(),notices:any[]=[];let job=0;
 const warm=createReflectedKeyWarm({renderer:rr as unknown as T.WebGLRenderer,scene,camera:cam,
  runtimeScope:draw=>{scoped=true;try{draw();}finally{scoped=false;}},isIdle:()=>active,isEnabled:()=>enabled,report:n=>notices.push(n),schedule:fn=>{jobs.set(++job,fn);return job;},cancel:i=>{jobs.delete(i);}});
 const run=()=>{const e=[...jobs][0];assert.ok(e);jobs.delete(e[0]);e[1]({timeRemaining:()=>10});};
 const draw=(mesh=a)=>rr.renderBufferDirect(cam,scene,mesh.geometry,mat,mesh,null);
 return {warm,rr,scene,draw,b,mirror,reflected,original,jobs,notices,run,
  stats:()=>({polls,uniforms,calls,draws,disposed,current,viewport:viewport.toArray(),scissor:scissor.toArray(),scissorTest}),
  setReady:()=>ready=true,setWrong:()=>wrong=true,setError:()=>errors=true,setMirror:()=>{current=mirror;currentProgram=reflected;},setScreen:()=>{current=null;currentProgram=primary;},setActive:(v:boolean)=>active=v,setEnabled:(v:boolean)=>enabled=v};
}
test('exact source program dedup, no lazy uniform read before KHR, restores render state and original wrapper',()=>{
 const x=setup();x.draw();x.draw(x.b);x.warm.kick();x.setActive(false);x.run();assert.equal(x.stats().calls,0);
 x.setActive(true);x.warm.kick();x.run();assert.equal(x.stats().calls,1);assert.equal(x.stats().uniforms,0);assert.equal(x.notices.at(-1).pending,1);
 // Link not ready; queue may report idle but cannot initialize.
 x.run();assert.equal(x.stats().uniforms,0);x.setReady();x.run();assert.equal(x.stats().uniforms,1);assert.equal(x.notices.at(-1).ready,1);
 x.run();assert.equal(x.stats().calls,1);
 assert.deepEqual(x.stats().viewport,[1,2,800,600]);assert.deepEqual(x.stats().scissor,[3,4,100,100]);assert.equal(x.rr.shadowMap.autoUpdate,true);
 x.setMirror();x.draw();x.setScreen();x.warm.kick();assert.equal(x.notices.at(-1).cacheReadyAtMirror,1);assert.equal(x.notices.at(-1).missingAtMirror,0);
 x.warm.dispose();assert.equal(x.rr.renderBufferDirect,x.original);assert.equal(x.jobs.size,0);assert.equal(x.stats().disposed,1);
});
test('unseen/mismatched expected program never claims ready and original real mirror draws unchanged',()=>{
 const x=setup();x.setWrong();x.draw();x.warm.kick();x.run();assert.equal(x.notices.at(-1).ready,0);assert.equal(x.notices.at(-1).misses,1);
 x.setMirror();x.draw();x.setScreen();x.warm.kick();assert.equal(x.notices.at(-1).missingAtMirror,1);assert.equal(x.stats().draws,2);x.warm.dispose();
});
test('compile exception restores state before bounded stop, no extra drawing or retry',()=>{
 const x=setup();x.setError();x.draw();x.warm.kick();x.run();assert.equal(x.notices.at(-1).status,'bounded-stop');assert.match(x.notices.at(-1).reason,/compile failed/);
 assert.equal(x.stats().current,null);assert.equal(x.rr.shadowMap.autoUpdate,true);assert.equal(x.stats().disposed,1);assert.equal(x.rr.renderBufferDirect,x.original);x.warm.kick();assert.equal(x.jobs.size,0);
});
