import * as T from 'three';
import {nativeScreenTopology} from './typicalProgressiveNativeScreen';
import {exactTypicalPointCompileContexts,exactTypicalMirrorTargets,submitNativeTargetCompile,exactPcfDirectionalDepthMaterial} from './typicalProgressiveNativeTargetsProof';
import type {NativePassProof} from './typicalProgressivePreview';
import {applyTvChannelState,type InteractiveTvHandle} from './interactivePropsThree';
type Draw=T.Mesh|T.Line;
type Program={cacheKey?:string;isReady?:()=>boolean};
const isDraw=(o:T.Object3D):o is Draw=>(o as T.Mesh).isMesh===true||(o as T.Line).isLine===true;
const mats=(o:Draw)=>Array.isArray(o.material)?o.material:[o.material];
const belongs=(o:T.Object3D,root:T.Object3D)=>{for(let p:T.Object3D|null=o;p;p=p.parent)if(p===root)return true;return false;};
function virtualVisible(o:T.Object3D,ceiling:T.Object3D,pendant:T.Object3D,walk:boolean){
 for(let p:T.Object3D|null=o;p;p=p.parent){if(p===ceiling||p===pendant){if(!walk)return false;}else if(!p.visible)return false;}return true;
}
/** Exact single authored TV screen visual program alternate. Stock renderer
 * visual channel helper acts only on clone-owned material/light, never audio.
 * No source material or original channel is changed. */
export function makeExactWelcomeCompileVariant(root:T.Object3D,handle:InteractiveTvHandle,apply:typeof applyTvChannelState=applyTvChannelState){
 if(handle.id!=='tb_tv_display'||handle.unitId!=='twobed'||!['off','welcome'].includes(handle.channel))return null;
 const owners:T.Object3D[]=[];root.traverse(o=>{if(o.name==='AssetSlot_tb_tv_display'&&o.userData.slotId==='tb_tv_display'&&o.userData.assetKey==='tv_display')owners.push(o);});
 if(owners.length!==1||owners[0].parent!==root||handle.bounceLight.parent!==owners[0]||owners[0].userData.tvScreenMat!==handle.screenMat)return null;
 const screens:T.Mesh[]=[];owners[0].traverse(o=>{if((o as T.Mesh).isMesh&&o.name==='TV_ScreenMesh'&&(o as T.Mesh).material===handle.screenMat)screens.push(o as T.Mesh);});
 if(screens.length!==1)return null;
 if(handle.channel==='off'&&(handle.screenMat.map!==null||handle.screenMat.emissiveMap!==null||handle.bounceLight.intensity!==0))return null;
 if(handle.channel==='welcome'&&(!handle.screenMat.map||handle.screenMat.map!==handle.screenMat.emissiveMap||handle.bounceLight.intensity!==1.75))return null;
 const clone=handle.screenMat.clone();
 if(clone.customProgramCacheKey()!==handle.screenMat.customProgramCacheKey()){clone.dispose();return null;}
 const copy:InteractiveTvHandle={...handle,screenMat:clone,ledMat:null,bounceLight:handle.bounceLight.clone(false)};
 const alternate=handle.channel==='off'?'welcome':'off';
 try{apply(copy,alternate);}catch{clone.dispose();return null;}
 if(copy.channel!==alternate||alternate==='welcome'&&(!clone.map||clone.map!==clone.emissiveMap)||alternate==='off'&&(clone.map!==null||clone.emissiveMap!==null)){clone.dispose();return null;}
 return{screen:screens[0],material:clone,alternate};
}
type NativePass={id:string;target:T.WebGLRenderTarget|null;camera:T.Camera;targetScene:T.Scene;batches:T.Group[]};
export type NativePassPlan={passes:NativePass[];ownedDepth:Set<T.Material>;pointCurrent:12|13;sourceDraws:{orbit:number;walk:number}};
function createCompileLeaf(src:Draw,material:T.Material|T.Material[]):Draw{
 let leaf:Draw;
 if((src as T.LineSegments).isLineSegments)leaf=new T.LineSegments(src.geometry,material as T.LineBasicMaterial);
 else if((src as T.LineLoop).isLineLoop)leaf=new T.LineLoop(src.geometry,material as T.LineBasicMaterial);
 else if((src as T.Line).isLine)leaf=new T.Line(src.geometry,material as T.LineBasicMaterial);
 else leaf=new T.Mesh(src.geometry,material);
 leaf.castShadow=src.castShadow;leaf.receiveShadow=src.receiveShadow;leaf.layers.mask=src.layers.mask;leaf.frustumCulled=src.frustumCulled;leaf.matrixAutoUpdate=false;leaf.matrix.copy(src.matrixWorld);return leaf;
}
function batches(draws:Draw[],selector:(d:Draw)=>T.Material|T.Material[]|null,batchSize=8){
 const result:T.Group[]=[],seen=new Set<string>();
 for(const d of draws){
  const material=selector(d);if(!material)return null;
  const ids=Array.isArray(material)?material:[material],k=[d.type,d.geometry.uuid,d.castShadow,d.receiveShadow,d.layers.mask,...ids.map(m=>m.uuid)].join('|');
  if(seen.has(k))continue;seen.add(k);let b=result[result.length-1];if(!b||b.children.length>=batchSize){b=new T.Group();result.push(b);}b.add(createCompileLeaf(d,material));
 }
 return result;
}
/** Exact known source geometry/current + alternate ceiling visibility, real
 * existing mirror and shadow targets, no actual true-transmission source.
 * All compile-only objects never rendered and never parent source objects. */
export function makeExactTypicalNativePassPlan(source:T.Scene,root:T.Object3D,ceiling:T.Object3D,pendant:T.Object3D,camera:T.Camera,ownedDepth:Set<T.Material>,onReject?:(reason:string)=>void,welcomeHandle?:InteractiveTvHandle,applyWelcome:typeof applyTvChannelState=applyTvChannelState){
 const fail=(reason:string)=>{onReject?.(reason);return null;};
 if(!belongs(ceiling,root)||!/^Ceiling/.test(ceiling.name)||!(ceiling as T.Mesh).isMesh||ceiling.visible!==pendant.visible)return fail('ceiling-pendant-source-ref');
 const contexts=exactTypicalPointCompileContexts(source,root,pendant),mirrors=exactTypicalMirrorTargets(source,root,camera);
 if(!contexts)return fail('point-light-source-topology');if(!mirrors?.length)return fail('existing-mirror-targets');
 const shadowTarget=contexts.shadowLight.shadow.map as T.WebGLRenderTarget|null,shadowCamera=contexts.shadowLight.shadow.camera;if(!shadowTarget?.isWebGLRenderTarget)return fail('existing-shadow-target');
 const passList:NativePass[]=[],counts={orbit:0,walk:0},depthCache=new Map<T.Material,T.MeshDepthMaterial>();
 const tv=welcomeHandle?makeExactWelcomeCompileVariant(root,welcomeHandle,applyWelcome):null;if(welcomeHandle&&!tv)return fail('welcome-tv-source-variant');if(tv)ownedDepth.add(tv.material);
 // Native shadow pass precedes current-frame light setup, so during the
 // Walk/Orbit cutaway transition it may use old12-point context with newly
 // visible ceiling geometry (actual Line008000_1 key). Warm exact union of
 // actual source orbit+walk cast geometry in BOTH point contexts.
 const depthUnion:Draw[]=[];source.traverse(o=>{if(isDraw(o)&&o.castShadow&&o.layers.test(camera.layers)&&(virtualVisible(o,ceiling,pendant,false)||virtualVisible(o,ceiling,pendant,true)))depthUnion.push(o);});
 for(const walk of [false,true]){
  const mode=walk?'walk13':'orbit12',draws:Draw[]=[];let invalid=false;
  source.traverse(o=>{
   if(!isDraw(o)||!o.layers.test(camera.layers)||!virtualVisible(o,ceiling,pendant,walk))return;
   const m=o as T.Mesh;
   if((o as T.SkinnedMesh).isSkinnedMesh||(o as T.InstancedMesh).isInstancedMesh||(o as T.BatchedMesh).isBatchedMesh||m.morphTargetInfluences?.some(x=>x!==0)||!o.geometry?.isBufferGeometry||mats(o).some(x=>!x?.isMaterial||((x as T.MeshPhysicalMaterial).transmission??0)>0)){invalid=true;return;}
   draws.push(o);
  });
  if(invalid||!draws.length)return fail(mode+':unsupported-or-transmission-source');
  counts[walk?'walk':'orbit']=draws.length;
  const targetScene=(walk?13:12)===contexts.currentCount?source:(walk?contexts.walk:contexts.orbit);
  const screen=batches(draws,o=>o.material);if(!screen?.length)return fail(mode+':screen-empty');
  passList.push({id:mode+':screen',target:null,camera,targetScene,batches:screen});
  if(tv){const bs=batches([tv.screen],()=>tv.material);if(!bs?.length)return fail('welcome-screen-empty');passList.push({id:mode+':screen:tv-visual-'+tv.alternate,target:null,camera,targetScene,batches:bs});}
  for(const m of mirrors){
   const mirrorDraws=draws.filter(o=>o!==m.reflector&&o.layers.test(m.camera.layers)),bs=batches(mirrorDraws,o=>o.material);
   if(!bs?.length)return fail(mode+':mirror-empty:'+m.owner);passList.push({id:mode+':mirror:'+m.owner,target:m.target,camera:m.camera,targetScene,batches:bs});
   if(tv){const v=batches([tv.screen],()=>tv.material);if(!v?.length)return fail('welcome-mirror-empty');passList.push({id:mode+':mirror:'+m.owner+':tv-visual-'+tv.alternate,target:m.target,camera:m.camera,targetScene,batches:v});}
  }
  const depthDraws=depthUnion;
  const makeDepth=(m:T.Material)=>{let d=depthCache.get(m);if(!d){d=exactPcfDirectionalDepthMaterial(m)??undefined;if(!d)return null;if(!d.clipShadows)d.clippingPlanes=null;depthCache.set(m,d);ownedDepth.add(d);}return d;};
  const depth=batches(depthDraws,o=>{
   if((o as T.Mesh).customDepthMaterial)return null;
   const ds=mats(o).map(makeDepth);if(ds.some(x=>!x))return null;return Array.isArray(o.material)?ds as T.Material[]:ds[0]!;
  });
  if(!depth?.length)return fail(mode+':depth-empty-or-custom');
  passList.push({id:mode+':shadow',target:shadowTarget,camera:shadowCamera,targetScene:walk?contexts.walkDepth:contexts.orbitDepth,batches:depth});
  if(tv?.screen.castShadow){const vd=makeDepth(tv.material),bs=vd?batches([tv.screen],()=>vd):null;if(!bs?.length)return fail('welcome-depth-unproven');passList.push({id:mode+':shadow:tv-visual-'+tv.alternate,target:shadowTarget,camera:shadowCamera,targetScene:walk?contexts.walkDepth:contexts.orbitDepth,batches:bs});}
 }
 return{passes:passList,ownedDepth,pointCurrent:contexts.currentCount as 12|13,sourceDraws:counts};
}
type NativeRenderer=Pick<T.WebGLRenderer,'compileAsync'|'getRenderTarget'|'setRenderTarget'|'getViewport'|'setViewport'|'getScissor'|'setScissor'|'getScissorTest'|'setScissorTest'|'info'|'properties'|'shadowMap'>;
const actualPrograms=(renderer:NativeRenderer)=>renderer.info.programs as unknown as Program[]|null;
export function nativePreparedKeysReady(renderer:NativeRenderer,keys:readonly string[]){
 const p=actualPrograms(renderer);
 if(!p||!keys.length||new Set(keys).size!==keys.length)return false;
 return keys.every(k=>p.some(x=>x.cacheKey===k&&typeof x.isReady==='function'&&x.isReady()===true));
}
type Options={renderer:NativeRenderer;source:T.Scene;root:T.Object3D;ceiling:T.Object3D;pendant:T.Object3D;camera:T.Camera;ownedDepth:Set<T.Material>;deadline:number;alive:()=>boolean;yieldToInput:()=>Promise<void>;now?:()=>number;onBatch?:(pass:string,done:number,total:number)=>void;welcomeHandle?:InteractiveTvHandle;applyWelcome?:typeof applyTvChannelState};
export type NativeWarmResult={proof:NativePassProof|null;reason:string;completed:number;total:number;keys:string[];passes:Record<string,string[]>};
/** Actual native program-cache preparation, never an extra actual render.
 * Both current/alternate source light variants and existing native targets.
 * All actual source shader/material/geometry identities retained. Readiness
 * is not final image proof: compare actual full render keys/raw output later. */
export async function warmExactTypicalNativePasses(opts:Options):Promise<NativeWarmResult>{
 const now=opts.now??(()=>performance.now()),token=nativeScreenTopology(opts.source,opts.camera);let rejectReason='';const plan=makeExactTypicalNativePassPlan(opts.source,opts.root,opts.ceiling,opts.pendant,opts.camera,opts.ownedDepth,r=>{rejectReason=r;},opts.welcomeHandle,opts.applyWelcome);
 let completed=0;const union=new Set<string>(),passKeys:Record<string,string[]>={},total=plan?.passes.reduce((n,p)=>n+p.batches.length,0)??0;
 const out=(reason:string,proof:NativePassProof|null=null)=>({reason,proof,completed,total,keys:[...union].sort(),passes:passKeys});
 if(!plan||opts.renderer.shadowMap.type!==T.PCFShadowMap||!opts.renderer.shadowMap.enabled||opts.renderer.getRenderTarget()!==null)return out('native-context-unproven'+(rejectReason?':'+rejectReason:''));
 const viable=()=>opts.alive()&&now()<opts.deadline&&opts.renderer.getRenderTarget()===null&&nativeScreenTopology(opts.source,opts.camera)===token;
 for(const pass of plan.passes){
  const local=new Set<string>();passKeys[pass.id]=[];
  for(const batch of pass.batches){
   await opts.yieldToInput();if(!viable())return out('stale-or-deadline');
   const before=new Set(actualPrograms(opts.renderer)?.map(p=>p.cacheKey)??[]);
   let promise:Promise<unknown>;
   try{promise=pass.target?submitNativeTargetCompile(opts.renderer,pass.target,batch,pass.camera,pass.targetScene):opts.renderer.compileAsync(batch,pass.camera,pass.targetScene);}catch{return out('native-submit-failed');}
   let timer:ReturnType<typeof setTimeout>|undefined;
   try{const done=await Promise.race([promise.then(()=>true,()=>false),new Promise<boolean>(resolve=>{timer=setTimeout(()=>resolve(false),Math.max(0,opts.deadline-now()));})]);if(!done)return out('native-compile-timeout-or-failed');}finally{if(timer!==undefined)clearTimeout(timer);}
   if(!viable())return out('stale-or-deadline');
   const programs=actualPrograms(opts.renderer);
   if(!programs||programs.some(p=>typeof p.cacheKey!=='string'||typeof p.isReady!=='function'))return out('native-program-api-unproven');
   while(programs.some(p=>p.isReady!()!==true)){await opts.yieldToInput();if(!viable())return out('native-program-readiness-deadline');}
   for(const p of programs)if(!before.has(p.cacheKey)){local.add(p.cacheKey!);union.add(p.cacheKey!);}
   // Existing cache hits are equally valid. Collect actual currentProgram
   // identities per original material, plus newly created variant identities
   // above, retain depth temporary owners until renderer cleanup.
   for(const o of batch.children){
    const d=o as Draw;
    for(const m of mats(d)){
     const property=opts.renderer.properties.get(m) as {currentProgram?:Program};const k=property.currentProgram?.cacheKey;
     if(typeof k!=='string'||!nativePreparedKeysReady(opts.renderer,[k]))return out('native-material-key-unproven');
     local.add(k);union.add(k);
    }
   }
   completed++;passKeys[pass.id]=[...local].sort();opts.onBatch?.(pass.id,completed,total);
  }
  if(!local.size)return out('native-pass-empty');
 }
 const keys=[...union].sort();
 if(!viable()||!nativePreparedKeysReady(opts.renderer,keys))return out('native-cache-stale');
 return out('native-all-contexts-prepared',{topology:token,screen:true,shadow:true,mirror:true,transmission:true,pointVariant:true,rawKeys:keys});
}
