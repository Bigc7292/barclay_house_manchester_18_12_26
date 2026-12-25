import * as T from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {captureShadowlessPointRows,patchShadowlessPointLoop,MAX_REVIEW_POINTS} from './lowerGfRuntimePointLoopProof';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
import {LOWER_GF_CORE_REPLACEMENTS,LOWER_GF_EXTRA_PLACEMENTS,MASTER_ASSET_CATALOG} from '../data/furnishingManifest';
export function lowerGfRuntimePointRequested(search:string,cap:{isMobile:boolean;isSoftwareGl:boolean;uniformVectors:number;overview:boolean}){
 const values=new URLSearchParams(search).getAll('lgfRuntimePoints');
 return values.length===1&&values[0]==='1'&&search.replace(/^\?/,'').split('&').includes('lgfRuntimePoints=1')&&
  !cap.isMobile&&!cap.isSoftwareGl&&cap.uniformVectors>=256&&cap.overview;
}
export type PointSources={
 pointLights:readonly T.PointLight[];
 exteriorLights:readonly T.PointLight[];
 lampHandles:readonly {id:string;light:T.PointLight}[];
 tvHandles:readonly {id:string;bounceLight:T.PointLight}[];
 directionalLights?:readonly T.DirectionalLight[];
 hemisphereLights?:readonly T.HemisphereLight[];
};
export function expectedRuntimeLightIds(){
 const lamps:string[]=[],tv:string[]=[];
 for(const f of LOWER_GF_FURNITURE){
  const rule=LOWER_GF_CORE_REPLACEMENTS[f.kind];
  if(!rule||MASTER_ASSET_CATALOG[rule.assetKey].renderMode!=='model')continue;
  rule.decorProps?.forEach((p,i)=>{
   if(p.assetKey==='tv_display')tv.push(f.id+'_prop_'+i);
   if(p.assetKey==='bedside_lamp'&&MASTER_ASSET_CATALOG[p.assetKey].renderMode==='model')lamps.push(f.id+'_prop_'+i);
  });
 }
 for(const e of LOWER_GF_EXTRA_PLACEMENTS)if(e.id==='g12_floor_lamp'||(e.assetKey==='floor_lamp'||e.assetKey==='dining_pendant')&&MASTER_ASSET_CATALOG[e.assetKey].renderMode==='model')lamps.push(e.id);
 return {lamps:lamps.sort(),tv:tv.sort()};
}
function uniqueSubset(ids:readonly string[],expected:readonly string[]){return ids.length===new Set(ids).size&&ids.every(id=>expected.includes(id));}
const allowedUnlit=new Set(['MeshBasicMaterial','LineBasicMaterial','LineDashedMaterial','PointsMaterial','SpriteMaterial','MeshDepthMaterial','MeshDistanceMaterial','MeshNormalMaterial','ShadowMaterial']);
type StandardHook={material:T.MeshStandardMaterial;compile:T.Material['onBeforeCompile'];key:T.Material['customProgramCacheKey'];before:T.Material['onBeforeRender'];keyValue:string;disposeHook:()=>void;patchedCompile?:T.Material['onBeforeCompile'];patchedKey?:T.Material['customProgramCacheKey']};
type DrawStats={stage:'compile'|'render';duration:number;prepMs:number;pointCount:number;visiblePoints:number;sourcePoints:number;lampIds:string[];tvIds:string[];patchedMaterials:number;programs:number;cameraCount:number};
export type RuntimePointOutputScope=(inputs:{materials:readonly T.Material[];reflectors:readonly T.Object3D[]},draw:()=>void)=>void;
export type RuntimePointNotice={status:'active'|'rejected'|'failed';reason?:string;stats?:DrawStats};
export type RuntimePointTopology={pointCount:number;exteriorCount:number;lampIds:readonly string[];tvIds:readonly string[];directionalCount:number;cacheSuffix:string;identityGuard?:{hemisphereCount:number};outputReflectorIds?:readonly string[]};

/** Runtime-point opt-in. Source logical objects keep original masks and
 * properties between frames. During a render/compile only exact owned point
 * sources excluded from native collection; patched materials share world
 * records and camera view matrices (actual mirror cameras included).
 * Any preflight rejection restores all shader callbacks before stock draw.
 * Any exception after masking is reported as failed, rethrown and never
 * retried in that scope. No default path modifications. */
export function createLowerGfRuntimePointSession(report:(notice:RuntimePointNotice)=>void){
 const expected=expectedRuntimeLightIds();
 if(expected.lamps.length!==12||expected.tv.length!==3)throw Error('Unknown authored source topology');
 return createGuardedRuntimePointSession({pointCount:3,exteriorCount:2,lampIds:expected.lamps,tvIds:expected.tv,directionalCount:2,cacheSuffix:'|BH-LGF-runtime-points-v1'},report);
}

/** Reuse the exact runtime-point shader, mask, camera, material and restoration
 * implementation across independently audited viewer topologies. One or more
 * native visible direct lights preserve the r187 physical direct guard. */
export function createGuardedRuntimePointSession(topology:RuntimePointTopology,report:(notice:RuntimePointNotice)=>void){
 if(topology.directionalCount<1||topology.pointCount+topology.exteriorCount+topology.lampIds.length+topology.tvIds.length>MAX_REVIEW_POINTS)throw Error('Unsupported declared point topology');
 const hooks=new Map<T.MeshStandardMaterial,StandardHook>(),cameraIds=new Set<string>();
 const uniforms={bhPointCount:{value:0},bhPointWorldRange:{value:new Float32Array(MAX_REVIEW_POINTS*4)},bhPointColorDecay:{value:new Float32Array(MAX_REVIEW_POINTS*4)}};
 let enabled=true,inScope=false;
 function unpatch(entry:StandardHook){
  const m=entry.material;
  m.onBeforeCompile=entry.compile;m.customProgramCacheKey=entry.key;m.onBeforeRender=entry.before;
  m.removeEventListener('dispose',entry.disposeHook);m.needsUpdate=true;
 }
 function restore(){
  for(const h of hooks.values())unpatch(h);hooks.clear();
 }
 function patch(material:T.MeshStandardMaterial){
  if(hooks.has(material))return;
  const h:StandardHook={material,compile:material.onBeforeCompile,key:material.customProgramCacheKey,before:material.onBeforeRender,keyValue:material.customProgramCacheKey(),disposeHook:()=>{const old=hooks.get(material);if(old){unpatch(old);hooks.delete(material);}}};
  hooks.set(material,h);
  material.onBeforeCompile=function(shader,renderer){
   h.compile.call(this,shader,renderer);
   shader.fragmentShader=patchShadowlessPointLoop(shader.fragmentShader);
   Object.assign(shader.uniforms,uniforms);
  };
  material.customProgramCacheKey=()=>h.keyValue+topology.cacheSuffix;
  material.onBeforeRender=function(...args){
   const drawCamera=args[2];
   if(inScope){
    if(drawCamera.layers.mask!==1)throw Error('Unsupported reflector/custom render camera layer');
    cameraIds.add(drawCamera.uuid);
   }
   h.before.apply(this,args);
  };
  h.patchedCompile=material.onBeforeCompile;h.patchedKey=material.customProgramCacheKey;
  material.addEventListener('dispose',h.disposeHook);
  material.needsUpdate=true;
 }
 function verify(scene:T.Scene,camera:T.Camera,sources:PointSources,collectOutput:boolean){
  if(T.REVISION!=='187'||camera.layers.mask!==1)throw Error('Unsupported renderer revision or camera layers');
  const lamps=sources.lampHandles.map(x=>x.id).sort(),tv=sources.tvHandles.map(x=>x.id).sort();
  if(sources.pointLights.length!==topology.pointCount||sources.exteriorLights.length!==topology.exteriorCount||!uniqueSubset(lamps,topology.lampIds)||!uniqueSubset(tv,topology.tvIds))throw Error('Unrecognized logical point IDs');
  const authored=[...sources.pointLights,...sources.exteriorLights,...sources.lampHandles.map(x=>x.light),...sources.tvHandles.map(x=>x.bounceLight)];
  if(authored.length>MAX_REVIEW_POINTS||new Set(authored).size!==authored.length||authored.some(p=>!p.isPointLight||p.castShadow||p.layers.mask!==1||!p.parent))throw Error('Unrecognized point topology/mask/shadow');
  const scenePoints:T.PointLight[]=[],materials=new Set<T.MeshStandardMaterial>(),outputCandidates=collectOutput?new Set<T.Material>():null,outputReflectors:T.Object3D[]=[];
  const sceneDirections:T.DirectionalLight[]=[],sceneHemis:T.HemisphereLight[]=[];
  scene.traverse(obj=>{
   const p=obj as T.PointLight;if(p.isPointLight)scenePoints.push(p);
   if(topology.identityGuard&&(obj as T.Light).isLight&&!p.isPointLight){
    if((obj as T.DirectionalLight).isDirectionalLight)sceneDirections.push(obj as T.DirectionalLight);
    else if((obj as T.HemisphereLight).isHemisphereLight)sceneHemis.push(obj as T.HemisphereLight);
    else throw Error('Unexpected actual scene non-point light');
   }
   const candidate=(obj as T.Mesh).material;
   if(!candidate)return;
   if(collectOutput&&topology.outputReflectorIds&&obj instanceof Reflector&&obj.userData.isMirrorReflector===true&&obj.name==='MirrorReflectorPane'&&obj.material instanceof T.ShaderMaterial){
    const slot=obj.parent,stock=(Reflector as unknown as {ReflectorShader?:{vertexShader:string;fragmentShader:string}}).ReflectorShader,m=obj.material;
    if(slot&&slot.name===`AssetSlot_${slot.userData.slotId}`&&topology.outputReflectorIds.includes(slot.userData.slotId)&&slot.userData.assetKey===(slot.userData.slotId==='tb_bath_mirror'?'wall_mirror_bath':'wall_mirror_full')&&stock&&m.vertexShader===stock.vertexShader&&m.fragmentShader===stock.fragmentShader&&m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&m.customProgramCacheKey===T.Material.prototype.customProgramCacheKey&&m.uniforms.tDiffuse?.value===obj.getRenderTarget().texture)outputReflectors.push(obj);
   }
   for(const mat of Array.isArray(candidate)?candidate:[candidate]){
    if(outputCandidates&&(mat instanceof T.MeshStandardMaterial||mat instanceof T.MeshBasicMaterial))outputCandidates.add(mat);
    if(mat instanceof T.MeshStandardMaterial)materials.add(mat);
    else if(!allowedUnlit.has(mat.type)&&!((mat instanceof T.ShaderMaterial)&&!mat.lights))throw Error('Unsupported lit material: '+mat.type);
   }
  });
  if(scenePoints.length!==authored.length||scenePoints.some(p=>!authored.includes(p)))throw Error('Unexpected actual scene light ownership');
  let dirs=0;
  scene.traverseVisible(obj=>{if((obj as T.DirectionalLight).isDirectionalLight&&obj.layers.test(camera.layers))dirs++;});
  // Original r187 direct multiscattering guard remains valid.
  if(dirs!==topology.directionalCount)throw Error('Unexpected directional light topology');
  if(topology.identityGuard){
   const exact=<TLight extends T.Light>(actual:readonly TLight[],expected:readonly TLight[]|undefined,n:number)=>!!expected&&actual.length===n&&expected.length===n&&new Set(expected).size===n&&actual.every(l=>expected.includes(l)&&l.layers.mask===1);
   if(!exact(sceneDirections,sources.directionalLights,topology.directionalCount)||!exact(sceneHemis,sources.hemisphereLights,topology.identityGuard.hemisphereCount))throw Error('Unexpected native light identity');
  }
  return {authored,materials,lamps,tv,outputCandidates,outputReflectors};
 }
 function scope(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.Camera,sources:PointSources,stage:DrawStats['stage'],draw:()=>void,outputScope?:RuntimePointOutputScope){
  if(!enabled){draw();return;}
  if(inScope)throw Error('Nested runtime-point scope (reflector must reuse world uniforms)');
  const begun=performance.now();
  let plan:ReturnType<typeof verify>,rows:ReturnType<typeof captureShadowlessPointRows>;
  try{
   plan=verify(scene,camera,sources,Boolean(outputScope&&topology.outputReflectorIds));rows=captureShadowlessPointRows(scene,camera);
   for(const material of plan.materials)patch(material);
  }catch(e){enabled=false;restore();report({status:'rejected',reason:String(e)});draw();return;}
  // Update before masking; world-space data valid for all actual draw cameras.
  uniforms.bhPointCount.value=rows.count;
  uniforms.bhPointWorldRange.value.set(rows.worldRange);
  uniforms.bhPointColorDecay.value.set(rows.colorDecay);
  cameraIds.clear();inScope=true;
  const oldShaderError=renderer.debug.onShaderError;
  let shaderFailure:string|null=null;
  renderer.debug.onShaderError=(gl,program,vs,fs)=>{
   shaderFailure='Runtime point shader error: '+String(gl.getProgramInfoLog(program))+' '+String(gl.getShaderInfoLog(vs))+' '+String(gl.getShaderInfoLog(fs));
   oldShaderError?.(gl,program,vs,fs);
  };
  for(const l of plan.authored)l.layers.disableAll();
  const prepMs=performance.now()-begun,drawBegin=performance.now();
  try{
   if(outputScope&&plan.outputCandidates){
    const eligible=[...plan.outputCandidates].filter(m=>{
     if(m instanceof T.MeshStandardMaterial){const h=hooks.get(m);return !!h&&m.onBeforeCompile===h.patchedCompile&&m.customProgramCacheKey===h.patchedKey&&h.compile===T.Material.prototype.onBeforeCompile&&h.key===T.Material.prototype.customProgramCacheKey;}
     return m.onBeforeCompile===T.Material.prototype.onBeforeCompile&&m.customProgramCacheKey===T.Material.prototype.customProgramCacheKey;
    });
    outputScope({materials:eligible,reflectors:plan.outputReflectors},draw);
   }else draw();
   if(shaderFailure)throw Error(shaderFailure);
  }catch(e){
   enabled=false;report({status:'failed',reason:String(e)});throw e;
  }finally{
   for(const l of plan.authored)l.layers.set(0);
   renderer.debug.onShaderError=oldShaderError;inScope=false;
   if(!enabled)restore();
  }
  report({status:'active',stats:{stage,duration:performance.now()-drawBegin,prepMs,
   pointCount:rows.count,visiblePoints:rows.visibleSourceCount,sourcePoints:plan.authored.length, lampIds:plan.lamps,tvIds:plan.tv,patchedMaterials:hooks.size,
   programs:renderer.info.programs?.length??0,cameraCount:cameraIds.size}});
 }
 return {scope,dispose(){enabled=false;restore();},get enabled(){return enabled;}};
}
