import * as T from 'three';
import type {NativePassProof} from './typicalProgressivePreview';
type Draw=T.Mesh|T.Line;
type Program={cacheKey?:string;isReady?:()=>boolean};
const isDraw=(o:T.Object3D):o is Draw=>(o as T.Mesh).isMesh===true||(o as T.Line).isLine===true;
const matSet=(o:Draw)=>Array.isArray(o.material)?o.material:[o.material];
const mapNames=['map','matcap','envMap','aoMap','lightMap','bumpMap','normalMap','displacementMap','emissiveMap','metalnessMap','roughnessMap','anisotropyMap','clearcoatMap','clearcoatNormalMap','clearcoatRoughnessMap','diffuseRoughnessMap','iridescenceMap','iridescenceThicknessMap','sheenColorMap','sheenRoughnessMap','specularMap','specularColorMap','specularIntensityMap','transmissionMap','thicknessMap','gradientMap','alphaMap'] as const;
const shaderFields=['side','shadowSide','transparent','forceSinglePass','alphaTest','alphaHash','alphaToCoverage','blending','combine','normalMapType','wireframe','flatShading','vertexColors','fog','sizeAttenuation','toneMapped','dithering','premultipliedAlpha','depthPacking','depthWrite','depthTest','colorWrite','precision','index0AttributeName','isRawShaderMaterial','glslVersion','anisotropy','clearcoat','diffuseRoughness','dispersion','retroreflectivity','iridescence','sheen','transmission','opacity','visible','clipShadows','clipIntersection','vertexShader','fragmentShader'] as const;
const textureFingerprint=(t:T.Texture|null|undefined)=>t?[t.uuid,t.channel,t.mapping,t.format,t.type,t.colorSpace,(t as T.VideoTexture).isVideoTexture===true,(t as T.Texture&{isPMREMTexture?:boolean}).isPMREMTexture===true]:null;
/** Pinned r187 prepareMaterial temporarily flips transparent DoubleSide to
 * BackSide/FrontSide and increments material.version twice, then restores side.
 * Version-only changes must not invalidate a semantically identical native
 * batch. All original identities and shader-affecting actual fields remain. */
export function nativeMaterialSemantics(m:T.Material){
 const x=m as unknown as Record<string,unknown>,planes=m.clippingPlanes?.map(p=>[...p.normal.toArray(),p.constant])??null;
 const sorted=(v:unknown)=>v&&typeof v==='object'?Object.entries(v).sort(([a],[b])=>a.localeCompare(b)):null;
 return [m.uuid,m.type,shaderFields.map(k=>x[k]??null),mapNames.map(k=>textureFingerprint(x[k] as T.Texture|null|undefined)),planes,sorted(x.defines),sorted(x.extensions),m.customProgramCacheKey(),m.onBeforeCompile.toString()];
}
const geometrySemantics=(g:T.BufferGeometry)=>[g.uuid,Object.entries(g.attributes).map(([k,a])=>[k,a.itemSize,a.normalized]),Object.entries(g.morphAttributes).map(([k,a])=>[k,a?.length??0]),g.morphTargetsRelative];
/** Exact pinned source object/material identity+shader semantic snapshot.
 * Native key equivalence is still measured on actual GPU; this is not a
 * normalize-keys workaround or prediction of every native pass. */
export function nativeScreenTopology(source:T.Scene,camera:T.Camera){
 const items:unknown[]=[],mats=new Map<T.Material,unknown>(),geos=new Map<T.BufferGeometry,unknown>();
 source.updateMatrixWorld(true);
 source.traverseVisible(o=>{
  if((o as T.Light).isLight){const l=o as T.Light,p=l as T.PointLight,d=l as T.DirectionalLight,shadow=d.shadow;
   items.push(['light',l.uuid,l.type,l.castShadow,l.layers.mask,l.intensity,l.color.toArray(),p.distance??null,p.decay??null,Array.from(l.matrixWorld.elements),shadow?[shadow.camera.type,shadow.mapSize.toArray(),shadow.map?.texture.uuid??null,shadow.bias,shadow.normalBias,shadow.radius]:null]);return;}
  if(!isDraw(o))return;
  let mirror:unknown=null;
  if(o.userData.isMirrorReflector){const reflector=o as Draw&{getRenderTarget?:()=>T.WebGLRenderTarget};const t=reflector.getRenderTarget?.();mirror=t?[t.texture.uuid,t.width,t.height,t.samples,t.texture.type,t.texture.colorSpace]:['non-native-mirror'];}
  if(!geos.has(o.geometry))geos.set(o.geometry,geometrySemantics(o.geometry));for(const m of matSet(o))if(!mats.has(m))mats.set(m,nativeMaterialSemantics(m));
  items.push(['draw',o.uuid,o.type,o.geometry.uuid,o.castShadow,o.receiveShadow,o.layers.mask,matSet(o).map(m=>m.uuid),mirror]);
 });
 return JSON.stringify([camera.type,camera.layers.mask,textureFingerprint(source.environment),source.fog?.constructor.name??null,[...geos.values()],[...mats.values()],items]);
}
function cloneExact(obj:Draw):Draw{
 let leaf:Draw;
 if((obj as T.LineSegments).isLineSegments)leaf=new T.LineSegments(obj.geometry,obj.material);
 else if((obj as T.LineLoop).isLineLoop)leaf=new T.LineLoop(obj.geometry,obj.material);
 else if((obj as T.Line).isLine)leaf=new T.Line(obj.geometry,obj.material);
 else leaf=new T.Mesh(obj.geometry,obj.material);
 leaf.castShadow=obj.castShadow;leaf.receiveShadow=obj.receiveShadow;leaf.layers.mask=obj.layers.mask;leaf.frustumCulled=obj.frustumCulled;leaf.matrixAutoUpdate=false;leaf.matrix.copy(obj.matrixWorld);return leaf;
}
export function makeExactScreenBatches(source:T.Scene,camera:T.Camera,batchSize=8){
 if(!Number.isInteger(batchSize)||batchSize<1||batchSize>16)return null;
 source.updateMatrixWorld(true);const batches:T.Group[]=[],seen=new Set<string>();let invalid=false;
 source.traverseVisible(o=>{
  if(!isDraw(o)||!o.layers.test(camera.layers))return;
  const m=o as T.Mesh;
  if((o as T.SkinnedMesh).isSkinnedMesh||(o as T.InstancedMesh).isInstancedMesh||(o as T.BatchedMesh).isBatchedMesh||m.morphTargetInfluences?.some(x=>x!==0)||!o.geometry?.isBufferGeometry||!matSet(o).every(x=>x?.isMaterial)){invalid=true;return;}
  // Identical geometry + original material identities and exact draw flags;
  // no approximate attribute grouping or material replacement.
  const key=[o.type,o.geometry.uuid,o.castShadow,o.receiveShadow,o.layers.mask,...matSet(o).map(x=>x.uuid)].join('|');
  if(seen.has(key))return;seen.add(key);
  let group=batches[batches.length-1];if(!group||group.children.length>=batchSize){group=new T.Group();batches.push(group);}
  group.add(cloneExact(o));
 });
 return invalid?null:batches;
}
export type NativeScreenRenderer=Pick<T.WebGLRenderer,'compileAsync'|'getRenderTarget'|'info'>;
type WarmOptions={renderer:NativeScreenRenderer;source:T.Scene;camera:T.Camera;deadline:number;alive:()=>boolean;yieldToInput:()=>Promise<void>;now?:()=>number;onBatch?:(completed:number,total:number)=>void};
export type ScreenWarmResult={proof:NativePassProof|null;reason:string;completed:number;total:number;keys:string[]};
/** Cooperative exact-source screen submission only. Crucially, this never
 * asserts shadow/mirror/transmission or new point topology coverage. Native
 * compileAsync's material.currentProgram poll is insufficient for shared
 * material variants, so additionally verify all extant program objects ready.
 * No target mutation, no render, no source material/visibility/disposal. */
export async function warmExactScreenBatches(opts:WarmOptions):Promise<ScreenWarmResult>{
 const now=opts.now??(()=>performance.now()),token=nativeScreenTopology(opts.source,opts.camera),batches=makeExactScreenBatches(opts.source,opts.camera);
 let completed=0;const keys=new Set<string>();
 const out=(reason:string,proof:NativePassProof|null=null)=>({reason,proof,completed,total:batches?.length??0,keys:[...keys].sort()});
 if(!batches?.length)return out('unsupported-or-empty');if(opts.renderer.getRenderTarget()!==null)return out('non-screen-target');
 const viable=()=>opts.alive()&&now()<opts.deadline&&opts.renderer.getRenderTarget()===null&&nativeScreenTopology(opts.source,opts.camera)===token;
 for(const batch of batches){
  await opts.yieldToInput();if(!viable())return out('stale-or-deadline');
  let result:Promise<unknown>;
  try{result=opts.renderer.compileAsync(batch,opts.camera,opts.source);}catch{return out('compile-submit-failed');}
  // Promise may outlive cancellation. Do not dispose shared geometry/material.
  // Bound wait with the same deadline and attach rejection handling immediately.
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
   const status=await Promise.race([result.then(()=>true,()=>false),new Promise<boolean>(r=>{timer=setTimeout(()=>r(false),Math.max(0,opts.deadline-now()));})]);
   if(!status)return out('compile-timeout-or-failed');
  }finally{if(timer!==undefined)clearTimeout(timer);}
  if(!viable())return out('stale-or-deadline');
  const programs=opts.renderer.info.programs as unknown as Program[]|null;
  if(!programs||programs.some(p=>typeof p.cacheKey!=='string'||typeof p.isReady!=='function'))return out('unverified-program-api');
  // Other source variants for a shared material may not be currentProgram.
  while(programs.some(p=>p.isReady!()!==true)){
   await opts.yieldToInput();if(!viable())return out('program-readiness-deadline');
  }
  for(const p of programs)keys.add(p.cacheKey!);
  completed++;opts.onBatch?.(completed,batches.length);
 }
 return out('screen-only-native-other-passes-unproven',{topology:token,screen:true,shadow:false,mirror:false,transmission:false,pointVariant:false});
}
