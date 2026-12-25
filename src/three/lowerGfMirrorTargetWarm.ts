import * as T from 'three';
const MAX_JOBS=120,DISPATCH_LIMIT_MS=100,POLL_LIMIT_MS=3000;
type WarmProgram={id:number;program:unknown;isReady?:()=>boolean};
type WarmMesh=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
export function mirrorWarmRequested(search:string){
 const v=new URLSearchParams(search).getAll('lgfMirrorWarm');
 return v.length===1&&v[0]==='1'&&search.replace(/^\?/,'').split('&').includes('lgfMirrorWarm=1');
}
/** Workload hint only: representative exact source material+geometry state.
 * Never claim complete reflected scene shader coverage from this list. */
export function mirrorWarmMeshCandidates(scene:T.Scene){
 const items=new Map<string,WarmMesh>();
 scene.traverseVisible(obj=>{
  if(!(obj instanceof T.Mesh)||obj.children.length||Array.isArray(obj.material)||!(obj.material instanceof T.MeshStandardMaterial)||obj.material.transparent&&obj.material.side===T.DoubleSide&&!obj.material.forceSinglePass)return;
  const m=obj as WarmMesh;
  // Existing actual object is used for compile, not a synthetic clone.
  // Dedup only shared exact geometry/material identities, with object render traits.
  const instanced=obj instanceof T.InstancedMesh;
  const flags=[m.receiveShadow,instanced,obj instanceof T.SkinnedMesh,obj instanceof T.BatchedMesh,
   instanced&&!!obj.instanceColor,instanced&&!!obj.morphTexture,!!m.morphTargetInfluences];
  const key=[m.material.uuid,m.material.version,m.geometry.uuid,...flags].join('/');
  if(!items.has(key))items.set(key,m);
 });
 return items;
}
export function mirrorTargetMatches(target:T.WebGLRenderTarget){
 return target.texture.type===T.HalfFloatType&&target.texture.colorSpace===T.NoColorSpace&&target.samples===4&&target.depthBuffer===true;
}
/** Snapshot exact program object identities before primary rendering can
 * change materialProperties.currentProgram. Includes transparent-side variants
 * newly reported by renderer, and any existing reflected variant reused. */
export function captureWarmPrograms(before:ReadonlySet<WarmProgram>,after:readonly WarmProgram[],current:readonly (WarmProgram|undefined)[]){
 return [...new Set([...after.filter(p=>!before.has(p)),...current.filter((p):p is WarmProgram=>!!p)])];
}
type WarmNotice={status:'working'|'idle'|'bounded-stop';reason?:string;jobs:number;readyPrograms:number;pendingPrograms:number;lastDispatchMs?:number;createdPrograms:number};
/** One exact current mesh within the real target scene. Only call idle and
 * outside draw scope. Same renderer, no pixel rendering or altered mirrors.
 * Equivalent 1x1 offscreen HalfFloat/4xMSAA target selects same r187
 * NoToneMapping/working-color-space program parameters as actual 512 mirror
 * target. Restore render target, viewport, scissor and shadow flag on every
 * path. No swap or shadow-quality adjustment. */
export function createLowerGfMirrorWarm(options:{
 renderer:T.WebGLRenderer;scene:T.Scene;camera:T.PerspectiveCamera;
 runtimeScope:(draw:()=>void)=>void;
 isIdle:()=>boolean;
 report:(n:WarmNotice)=>void;
 schedule:(cb:(deadline:{timeRemaining():number})=>void)=>number;
 cancel:(id:number)=>void;
}){
 const {renderer,scene,camera}=options;
 let stopped=false,task:number|null=null,jobs=0,readyPrograms=0,createdPrograms=0,dispatch=0;
 const processed=new Set<string>();
 const pending=new Map<WarmProgram,number>();
 const ready=new Set<WarmProgram>();
 const target=new T.WebGLRenderTarget(1,1,{samples:4,type:T.HalfFloatType});
 const probeCamera=camera.clone();
 function report(status:WarmNotice['status'],reason?:string){options.report({status,reason,jobs,readyPrograms,pendingPrograms:pending.size,lastDispatchMs:dispatch,createdPrograms});}
 function stop(reason:string){if(stopped)return;stopped=true;if(task!==null){options.cancel(task);task=null;}target.dispose();pending.clear();report('bounded-stop',reason);}
 function schedule(){if(stopped||task!==null)return;task=options.schedule(step);}
 function step(deadline:{timeRemaining():number}){
  task=null;if(stopped)return;
  // Never compile or poll while camera/pointer/render scheduler is active.
  if(!options.isIdle()||renderer.getRenderTarget()!==null||deadline.timeRemaining()<4)return;
  if(jobs>=MAX_JOBS){stop('job cap reached');return;}
  const pollStart=performance.now();
  for(const [p,started] of pending){
   if(!p.program||typeof p.isReady!=='function'){stop('Unexpected program ownership');return;}
   if(performance.now()-started>POLL_LIMIT_MS){stop('KHR program poll deadline');return;}
   try{if(p.isReady()){pending.delete(p);if(!ready.has(p)){ready.add(p);readyPrograms++;}}}catch(e){stop(String(e));return;}
  }
  if(performance.now()-pollStart>DISPATCH_LIMIT_MS){stop('KHR polling exceeded 100ms');return;}
  if(pending.size>=2){report('working');schedule();return;}
  const next=[...mirrorWarmMeshCandidates(scene)].find(([id])=>!processed.has(id));
  if(!next){report('idle');if(pending.size)schedule();return;}
  const [key,mesh]=next;
  // Check that actual loaded Reflector targets still match the pinned source.
  let compatible=true;scene.traverse(obj=>{
   const possible=obj as T.Object3D & {isReflector?:boolean;getRenderTarget?:()=>T.WebGLRenderTarget};
   if(possible.isReflector&&(!possible.getRenderTarget||!mirrorTargetMatches(possible.getRenderTarget())))compatible=false;
  });
  if(!compatible||!mirrorTargetMatches(target)){stop('Unknown mirror target format');return;}
  const oldTarget=renderer.getRenderTarget(),oldViewport=renderer.getViewport(new T.Vector4()),oldScissor=renderer.getScissor(new T.Vector4()),oldScissorTest=renderer.getScissorTest(),oldAuto=renderer.shadowMap.autoUpdate;
  const before=new Set(renderer.info.programs as unknown as WarmProgram[]??[]);
  const began=performance.now();let compiled:Set<T.Material>|undefined,compileFailure:unknown;
  try{
   probeCamera.copy(camera);probeCamera.updateMatrixWorld(true);
   renderer.shadowMap.autoUpdate=false;
   renderer.setRenderTarget(target);
   options.runtimeScope(()=>{
    // Mesh has no children/light subtree; target scene gathered once by compile.
    compiled=renderer.compile(mesh,probeCamera,scene);
   });
  }catch(e){compileFailure=e;}
  finally{
   renderer.setRenderTarget(oldTarget);renderer.setViewport(oldViewport);renderer.setScissor(oldScissor);renderer.setScissorTest(oldScissorTest);renderer.shadowMap.autoUpdate=oldAuto;
  }
  if(compileFailure!==undefined){stop(String(compileFailure));return;}
  dispatch=performance.now()-began;jobs++;processed.add(key);
  const after=renderer.info.programs as unknown as WarmProgram[]??[];
  const current=[...(compiled??[])].map(mat=>(renderer.properties.get(mat) as {currentProgram?:WarmProgram}).currentProgram);
  const exact=captureWarmPrograms(before,after,current);
  createdPrograms+=after.filter(p=>!before.has(p)).length;
  if(dispatch>DISPATCH_LIMIT_MS){stop('Synchronous compile dispatch exceeded 100ms');return;}
  for(const p of exact){
   if(!p.program||typeof p.isReady!=='function'){stop('KHR program identity unavailable');return;}
   try{if(!ready.has(p)&&!pending.has(p)){if(p.isReady()){ready.add(p);readyPrograms++;}else pending.set(p,performance.now());}}catch(e){stop(String(e));return;}
  }
  if(performance.now()-began>DISPATCH_LIMIT_MS){stop('Compile and KHR polling exceeded 100ms');return;}
  report('working');
  schedule();
 }
 return {kick:schedule,dispose(){if(stopped)return;stopped=true;if(task!==null)options.cancel(task);task=null;pending.clear();target.dispose();}};
}
