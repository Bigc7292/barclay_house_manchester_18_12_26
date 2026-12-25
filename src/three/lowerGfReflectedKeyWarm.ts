import * as T from 'three';
import {mirrorTargetMatches} from './lowerGfMirrorTargetWarm';

type ExactProgram={id:number;cacheKey:string;program:unknown;isReady:()=>boolean;getUniforms:()=>unknown;diagnostics?:{runnable:boolean}};
type ExactMaterial=T.Material&{defines?:Record<string,unknown>;isShaderMaterial?:boolean;isRawShaderMaterial?:boolean};
type RenderObject=T.Object3D&{geometry?:T.BufferGeometry;material?:T.Material|T.Material[]};
type Representative={object:RenderObject;geometry:T.BufferGeometry;material:ExactMaterial;screenKey:string;targetKey:string};
const shaderIDs:Record<string,string>={MeshStandardMaterial:'physical',MeshPhysicalMaterial:'physical',MeshBasicMaterial:'basic',LineBasicMaterial:'basic',LineDashedMaterial:'dashed',PointsMaterial:'points',SpriteMaterial:'sprite',MeshDepthMaterial:'depth',MeshDistanceMaterial:'distance',MeshNormalMaterial:'normal',ShadowMaterial:'shadow'};
const MAX_KEYS=64,MAX_JOBS=48,MAX_PENDING=4,MAX_MS=20000,POLL_MS=6000,STEP_LIMIT_MS=100;
export function reflectedKeyWarmRequested(search:string){
 const vs=new URLSearchParams(search).getAll('lgfMirrorKeyWarm');
 return vs.length===1&&vs[0]==='1'&&search.replace(/^\?/,'').split('&').includes('lgfMirrorKeyWarm=1');
}
/** Guarded r187 key layout, proved on actual 26 reflected keys.
 * Validate exact prefix, material defines, precision, output/tone fields,
 * renderer's final output and exact custom tail before changing two fields.
 * Never split/guess arbitrary custom material cache suffix. */
export function deriveReflectedProgramKey(screenKey:string,material:ExactMaterial,renderer:Pick<T.WebGLRenderer,'outputColorSpace'|'toneMapping'>){
 if(T.REVISION!=='187'||material.isRawShaderMaterial||renderer.outputColorSpace!==T.SRGBColorSpace||renderer.toneMapping!==T.ACESFilmicToneMapping)return null;
 const token=screenKey.split(',');
 const shader=shaderIDs[material.type];
 let prefix:string[];
 if(shader)prefix=[shader];
 else if(material.isShaderMaterial&&/^\d+$/.test(token[0]??'')&&/^\d+$/.test(token[1]??''))prefix=token.slice(0,2);
 else return null;
 if(material.defines)for(const name in material.defines){
  const v=String(material.defines[name]??'');
  if(name.includes(',')||v.includes(','))return null;
  prefix.push(name,v);
 }
 if(!prefix.every((x,i)=>token[i]===x))return null;
 const out=prefix.length+1,tone=out+48,finalOutput=out+54;
 if(!/^(highp|mediump|lowp)$/.test(token[out-1]??'')||
   token[out]!==T.SRGBColorSpace||token[tone]!==String(material.toneMapped?renderer.toneMapping:T.NoToneMapping)||
   token[finalOutput]!==renderer.outputColorSpace||
   token.slice(finalOutput+1).join(',')!==material.customProgramCacheKey())return null;
 token[out]=T.LinearSRGBColorSpace;token[tone]=String(T.NoToneMapping);
 return token.join(',');
}
/** Compile only one real geometry/material feature combination.
 * Three r187 compile traverses (view) and uses real object traits inherited
 * from source (instancing/skinning/batching/morph data); material is original
 * and actual targetScene supplies lights/fog/environment. No parent child
 * or material-tree mutation, no clone texture/geometry, no draw. */
export function isolatedCompileView(object:RenderObject,geometry:T.BufferGeometry,material:T.Material):T.Object3D{
 const view=Object.create(object) as RenderObject;
 Object.defineProperties(view,{geometry:{value:geometry},material:{value:material},children:{value:[]},visible:{value:true}});
 return view;
}
type WarmNotice={status:'working'|'idle'|'bounded-stop';reason?:string;observed:number;queued:number;jobs:number;pending:number;ready:number;misses:number;unknown:number;lastMs:number;maxMs:number;cacheReadyAtMirror:number;missingAtMirror:number;firstMirrorSeen:boolean};
type Options={renderer:T.WebGLRenderer;scene:T.Scene;camera:T.PerspectiveCamera;runtimeScope:(draw:()=>void)=>void;isIdle:()=>boolean;isEnabled:()=>boolean;report:(n:WarmNotice)=>void;schedule:(cb:(d:{timeRemaining():number})=>void)=>number;cancel:(id:number)=>void;};
function alive(rep:Representative){
 if(rep.object.geometry!==rep.geometry)return false;
 const m=rep.object.material;
 return (Array.isArray(m)?m.includes(rep.material):m===rep.material)&&rep.object.parent!==null;
}
export function createReflectedKeyWarm(options:Options){
 const {renderer,scene,camera}=options;
 const target=new T.WebGLRenderTarget(1,1,{samples:4,type:T.HalfFloatType});
 const probeCamera=camera.clone();
 const observed=new Map<string,Representative>(),seenScreen=new Map<number,string|null>(),finished=new Set<string>(),bad=new Set<string>();
 const pending=new Map<string,{program:ExactProgram;started:number}>();
 const verifiedPrograms=new Map<string,ExactProgram>();
 const knownMirrorTargets=new Set<T.WebGLRenderTarget>(),mirrorMissed=new Set<string>();
 let stopped=false,task:number|null=null,start:number|null=null,jobs=0,misses=0,unknown=0,lastMs=0,maxMs=0,firstMirrorSeen=false,cacheReadyAtMirror=0,missingAtMirror=0,mirrorReportDirty=false;
 const programArray=()=>renderer.info.programs as unknown as ExactProgram[]??[];
 function report(status:WarmNotice['status'],reason?:string){
  options.report({status,reason,observed:observed.size,queued:[...observed.keys()].filter(k=>!finished.has(k)&&!bad.has(k)&&!pending.has(k)).length,jobs,pending:pending.size,ready:finished.size,misses,unknown,lastMs,maxMs,cacheReadyAtMirror,missingAtMirror,firstMirrorSeen});
 }
 function stop(reason:string){if(stopped)return;stopped=true;if(task!==null){options.cancel(task);task=null;}if(renderer.renderBufferDirect===wrapper)renderer.renderBufferDirect=original;pending.clear();target.dispose();report('bounded-stop',reason);}
 function dispose(){if(stopped)return;stopped=true;if(task!==null)options.cancel(task);task=null;if(renderer.renderBufferDirect===wrapper)renderer.renderBufferDirect=original;pending.clear();target.dispose();}
 const original=renderer.renderBufferDirect;
 const wrapper:typeof renderer.renderBufferDirect=function(cam,sc,geo,mat,obj,group){
  const result=original.call(renderer,cam,sc,geo,mat,obj,group);
  if(stopped||!options.isEnabled())return result;
  const rt=renderer.getRenderTarget();
  // Only collect real primary screen program identity, not a speculative
  // feature signature or a snapshot of mutable currentProgram before draw.
  const properties=renderer.properties.get(mat) as {currentProgram?:ExactProgram};
  const p=properties.currentProgram;
  if(rt===null&&p&&typeof p.cacheKey==='string'){
   if(!seenScreen.has(p.id)){
    if(seenScreen.size>=128){unknown++;return result;}
    if(observed.size>=MAX_KEYS){seenScreen.set(p.id,null);unknown++;return result;}
    const key=deriveReflectedProgramKey(p.cacheKey,mat,renderer);
    seenScreen.set(p.id,key);if(!key){unknown++;return result;}
    if(!observed.has(key)||!alive(observed.get(key)!)){
     observed.set(key,{object:obj,geometry:geo,material:mat,screenKey:p.cacheKey,targetKey:key});
    }
   }else{const key=seenScreen.get(p.id);if(key&&observed.has(key)&&!alive(observed.get(key)!))observed.set(key,{object:obj,geometry:geo,material:mat,screenKey:p.cacheKey,targetKey:key});}
  }else if(rt){
   if(!knownMirrorTargets.has(rt)&&mirrorTargetMatches(rt))trackLoadedMirrors();
   if(!knownMirrorTargets.has(rt))return result;
   if(!firstMirrorSeen){
    firstMirrorSeen=true;cacheReadyAtMirror=finished.size;mirrorReportDirty=true;
   }
   if(p&&typeof p.cacheKey==='string'&&verifiedPrograms.get(p.cacheKey)!==p&&!mirrorMissed.has(p.cacheKey)){
    bad.add(p.cacheKey);mirrorMissed.add(p.cacheKey);pending.delete(p.cacheKey);missingAtMirror++;mirrorReportDirty=true;
   }
  }
  return result;
 };
 renderer.renderBufferDirect=wrapper;
 function schedule(){if(!stopped&&task===null)task=options.schedule(step);}
 function checkTime(began:number){lastMs=performance.now()-began;maxMs=Math.max(maxMs,lastMs);if(lastMs>STEP_LIMIT_MS){stop('synchronous idle operation exceeded 100ms');return false;}return true;}
 function trackLoadedMirrors(){
  scene.traverse(obj=>{
   const r=obj as T.Object3D&{isReflector?:boolean;getRenderTarget?:()=>T.WebGLRenderTarget};
   if(r.isReflector&&r.getRenderTarget)knownMirrorTargets.add(r.getRenderTarget());
  });
  return [...knownMirrorTargets].every(mirrorTargetMatches)&&mirrorTargetMatches(target);
 }
 function exactOwned(p:ExactProgram,k:string){return !!p.program&&p.cacheKey===k&&programArray().includes(p)&&typeof p.isReady==='function'&&typeof p.getUniforms==='function';}
 function attachKnownPrograms(){
  for(const p of programArray()){
   const key=p.cacheKey;
   if(pending.size<MAX_PENDING&&observed.has(key)&&!bad.has(key)&&!finished.has(key)&&!pending.has(key)&&exactOwned(p,key)){
    pending.set(key,{program:p,started:performance.now()});
   }
  }
 }
 function step(deadline:{timeRemaining():number}){
  task=null;if(stopped)return;
  if(!options.isEnabled()){stop('runtime point guard rejected');return;}
  // No time-based fake ready or mirror blocking; one admitted idle operation.
  if(!options.isIdle()||renderer.getRenderTarget()!==null)return;
  if(deadline.timeRemaining()<4){schedule();return;}
  start??=performance.now();if(performance.now()-start>MAX_MS){stop('idle warm time cap');return;}
  const began=performance.now();
  if(!trackLoadedMirrors()){stop('unsupported actual mirror target');return;}
  for(const [key,value] of pending){
   const p=value.program;
   if(!exactOwned(p,key)){pending.delete(key);bad.add(key);misses++;continue;}
   if(performance.now()-value.started>POLL_MS){stop('KHR completion deadline');return;}
   let ready=false;
   try{ready=p.isReady();}catch(e){stop(String(e));return;}
   if(!ready)continue;
   if(deadline.timeRemaining()<4){schedule();return;}
   // The *normal* lazy onFirstUse (diagnostics, uniforms, attributes) is
   // done only after KHR completion. No diagnostic/GL behavior disabled.
   try{p.getUniforms();}catch(e){stop(String(e));return;}
   pending.delete(key);
   if(p.diagnostics?.runnable===false){stop('program first-use shader diagnostics failed');return;}
   finished.add(key);verifiedPrograms.set(key,p);
   if(!checkTime(began))return;
   report('working');schedule();return;
  }
  if(!checkTime(began))return;
  if(pending.size>=MAX_PENDING){report('working');schedule();return;}
  if(jobs>=MAX_JOBS){if(pending.size){schedule();return;}stop('unique compile job cap reached');return;}
  const next=[...observed].find(([k])=>!finished.has(k)&&!bad.has(k)&&!pending.has(k));
  if(!next){report('idle');if(pending.size)schedule();return;}
  const [key,rep]=next;
  if(rep.material.transparent&&rep.material.side===T.DoubleSide&&!rep.material.forceSinglePass&&pending.size>MAX_PENDING-2){schedule();return;}
  if(!alive(rep)||deriveReflectedProgramKey(rep.screenKey,rep.material,renderer)!==key){bad.add(key);misses++;report('working');schedule();return;}
  const already=programArray().find(p=>p.cacheKey===key&&exactOwned(p,key));
  if(already){pending.set(key,{program:already,started:performance.now()});report('working');schedule();return;}
  if(deadline.timeRemaining()<4){schedule();return;}
  const viewport=renderer.getViewport(new T.Vector4()),scissor=renderer.getScissor(new T.Vector4()),scissorTest=renderer.getScissorTest(),shadow=renderer.shadowMap.autoUpdate;
  let failure:unknown;
  try{
   probeCamera.copy(camera);probeCamera.updateMatrixWorld(true);
   renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);
   options.runtimeScope(()=>{renderer.compile(isolatedCompileView(rep.object,rep.geometry,rep.material),probeCamera,scene);});
  }catch(e){failure=e;}
  finally{renderer.setRenderTarget(null);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);renderer.shadowMap.autoUpdate=shadow;}
  jobs++;
  if(failure!==undefined){stop(String(failure));return;}
  // Validate actual cache key acquired in original renderer. A double-sided
  // transparent compile may produce both sides; each only accepted if it
  // was actually observed/derived, never pretend all keys are ready.
  attachKnownPrograms();
  if(!pending.has(key)){bad.add(key);misses++;}
  if(!checkTime(began))return;
  report('working');schedule();
 }
 return {kick(){
  if(stopped)return;
  // Register late actual mirror targets at a safe post-frame boundary.
  // A currently unknown target isn't modified or skipped.
  for(const [key,p] of verifiedPrograms)if(!exactOwned(p,key)){verifiedPrograms.delete(key);finished.delete(key);}
  if(mirrorReportDirty){mirrorReportDirty=false;report('working');}
  schedule();
 },dispose};
}
