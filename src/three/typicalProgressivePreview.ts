import * as T from 'three';
type Cap={preset:string;walk:boolean;isMobile:boolean;isSoftwareGl:boolean;parallelCompile:boolean;secureContext?:boolean;saveData?:boolean;effectiveType?:string};

/** Explicit local direct Dollhouse trial only. No default/remote or prior experimental flags. */
export function typicalProgressivePreviewRequested(href:string,cap:Cap){
 if(cap.preset!=='interior'||cap.walk||cap.isMobile||cap.isSoftwareGl||!cap.parallelCompile||cap.saveData||['slow-2g','2g'].includes(cap.effectiveType??''))return false;
 try{
  const u=new URL(href),raw=u.search.slice(1).split('&'),expected=['space=interior','preset=interior','model=project','tod=noon','typicalProgressivePreview=1',...(raw.includes('walk=0')?['walk=0']:[])];
  return u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname)&&u.pathname==='/'&&!u.username&&!u.password&&!u.hash&&raw.length===expected.length&&expected.every(k=>raw.filter(x=>x===k).length===1);
 }catch{return false;}
}
/** Narrow release route: exact supported physical desktop Dollhouse only.
 * Public canonical host or local verification, optional sole walk=0. Explicit
 * zero, duplicate/malformed/other query or view stays standard renderer.
 * Do not silently activate other building/Maps/mobile/time-of-day routes. */
export function typicalProgressivePreviewRouteEligible(href:string,cap:Pick<Cap,'preset'|'walk'>){
 if(cap.preset!=='interior'||cap.walk)return false;
 try{
  const u=new URL(href),raw=u.search.slice(1).split('&');
  if(u.pathname!=='/'||u.username||u.password||u.hash)return false;
  const local=u.protocol==='http:'&&['127.0.0.1','localhost'].includes(u.hostname);
  const publicHost=u.protocol==='https:'&&u.hostname==='barclayhousemanchestergf.vercel.app'&&!u.port;
  if(!local&&!publicHost)return false;
  const flag=u.searchParams.getAll('typicalProgressivePreview');if(flag.length>1||flag.length===1&&(flag[0]!=='1'||!local))return false;
  const expected=['space=interior','preset=interior','model=project','tod=noon',...(raw.includes('walk=0')?['walk=0']:[]),...(flag.length===1?['typicalProgressivePreview=1']:[])];
  return raw.length===expected.length&&expected.every(k=>raw.filter(x=>x===k).length===1);
 }catch{return false;}
}
export function typicalProgressivePreviewEnabled(href:string,cap:Cap){
 return cap.secureContext===true&&!cap.isMobile&&!cap.isSoftwareGl&&cap.parallelCompile&&!cap.saveData&&!['slow-2g','2g'].includes(cap.effectiveType??'')&&typicalProgressivePreviewRouteEligible(href,cap);
}
type Drawable=T.Mesh|T.Line;
type MeshPreviewMat=T.MeshBasicMaterial|T.MeshLambertMaterial;
type PreviewMat=MeshPreviewMat|T.LineBasicMaterial;
const finiteMatrix=(m:T.Matrix4)=>m.elements.every(Number.isFinite);
const asMaterial=(m:T.Material)=>m as T.Material&{color?:T.Color;map?:T.Texture|null;alphaMap?:T.Texture|null;vertexColors?:boolean;alphaTest:number;transmission?:number;wireframe?:boolean};
const isDrawable=(o:T.Object3D):o is Drawable=>(o as T.Mesh).isMesh===true||(o as T.Line).isLine===true;
function sourceMats(o:Drawable):T.Material[]{return Array.isArray(o.material)?o.material:[o.material];}
function unsupported(o:T.Object3D){
 const m=o as T.Mesh;
 return !!((o as T.SkinnedMesh).isSkinnedMesh||(o as T.InstancedMesh).isInstancedMesh||(o as T.BatchedMesh).isBatchedMesh||(o as T.Points).isPoints||(o as T.Sprite).isSprite||m.morphTargetInfluences?.some(x=>x!==0));
}
function createWrapper(o:Drawable,m:T.Material|T.Material[]):Drawable{
 if((o as T.LineSegments).isLineSegments)return new T.LineSegments(o.geometry,m as T.LineBasicMaterial);
 if((o as T.LineLoop).isLineLoop)return new T.LineLoop(o.geometry,m as T.LineBasicMaterial);
 if((o as T.Line).isLine)return new T.Line(o.geometry,m as T.LineBasicMaterial);
 return new T.Mesh(o.geometry,m);
}

/** A flat view of exactly the source-visible geometry. Source is never edited
 * or disposed; all transforms reflect actual source world matrices. A visibly
 * disclosed geometry preview, not a reduced-quality final renderer. */
export function createTypicalGeometryPreview(){
 const scene=new T.Scene(),wrappers=new Map<Drawable,Drawable>(),meshMats=new Map<T.Material,MeshPreviewMat>(),lineMats=new Map<T.Material,T.LineBasicMaterial>();
 // Preview-only constant cheap diffuse lighting. Never touches the original lights.
 const sky=new T.HemisphereLight(0xe3ecff,0xa79c8d,0.95),sun=new T.DirectionalLight(0xfff7ea,1.1);sun.position.set(3,8,4);sun.castShadow=false;scene.add(sky,sun);
 const background=new T.Color(0x18181b);scene.background=background;let disposed=false;
 const make=(m:T.Material,line:boolean):PreviewMat=>{
  const src=asMaterial(m);
  const originalUnlit=(m as T.MeshBasicMaterial).isMeshBasicMaterial||(m as T.ShaderMaterial).isShaderMaterial;
  const out=line?(lineMats.get(m)??(()=>{const x=new T.LineBasicMaterial();lineMats.set(m,x);return x;})()):(meshMats.get(m)??(()=>{const x=originalUnlit?new T.MeshBasicMaterial():new T.MeshLambertMaterial();meshMats.set(m,x);return x;})());
  const trans=(src.transmission??0)>0;
  const opacity=trans?Math.min(0.25,m.opacity):m.opacity;
  const readyTexture=(t:T.Texture|null|undefined)=>{const d=t?.source?.data as {width?:number;height?:number;complete?:boolean}|null;return !!(t?.isTexture&&d&&(d.width??0)>0&&(d.height??0)>0&&d.complete!==false)?t!:null;};
  const colorMap=readyTexture(src.map),alphaMap=(src.alphaTest>0||m.transparent)?readyTexture(src.alphaMap):null;
  const changes=out.side!==m.side||out.transparent!==(m.transparent||trans)||out.vertexColors!==!!src.vertexColors||out.alphaTest!==src.alphaTest||out.clippingPlanes!==m.clippingPlanes||out.clipIntersection!==m.clipIntersection;
  if(src.color?.isColor)out.color.copy(src.color);else out.color.setHex(0xb9b9b4);
  out.opacity=opacity;out.transparent=m.transparent||trans;out.side=m.side;out.visible=m.visible;out.vertexColors=!!src.vertexColors;out.alphaTest=src.alphaTest;
  out.clippingPlanes=m.clippingPlanes;out.clipIntersection=m.clipIntersection;out.depthTest=m.depthTest;out.depthWrite=m.depthWrite&&!trans;out.colorWrite=m.colorWrite;out.toneMapped=m.toneMapped;
  let mapChange=false;
  if(out instanceof T.MeshBasicMaterial||out instanceof T.MeshLambertMaterial){mapChange=out.map!==colorMap||out.alphaMap!==alphaMap||out.wireframe!==!!src.wireframe;out.map=colorMap;out.alphaMap=alphaMap;out.wireframe=!!src.wireframe;}
  if(changes||mapChange)out.needsUpdate=true;
  return out;
 };
 function sync(source:T.Scene){
  if(disposed)return{ok:false as const,reason:'disposed'};
  source.updateMatrixWorld(true);
  if(source.background!==null&&!(source.background as T.Color).isColor)return{ok:false as const,reason:'unsupported-background'};
  if((source.background as T.Color|null)?.isColor)background.copy(source.background as T.Color);
  const drawables:Drawable[]=[];let invalid='';
  source.traverseVisible(o=>{
   if(unsupported(o)){invalid='unsupported-visible-object:'+o.type;return;}
   if(!isDrawable(o))return;
   if(!o.geometry?.isBufferGeometry||!finiteMatrix(o.matrixWorld)||!sourceMats(o).every(m=>m?.isMaterial&&Number.isFinite(m.opacity)&&Number.isFinite(m.alphaTest))){invalid='invalid-visible-geometry/material';return;}
   drawables.push(o);
  });
  if(invalid)return{ok:false as const,reason:invalid};
  const seen=new Set(drawables);
  for(const [src,wrap] of wrappers)if(!seen.has(src)){scene.remove(wrap);wrappers.delete(src);}
  for(const src of drawables){
   const line=(src as T.Line).isLine===true,mats=sourceMats(src).map(m=>make(m,line)),material=Array.isArray(src.material)?mats:mats[0];
   let wrap=wrappers.get(src);
   if(!wrap||wrap.geometry!==src.geometry){if(wrap)scene.remove(wrap);wrap=createWrapper(src,material);wrap.matrixAutoUpdate=false;wrappers.set(src,wrap);scene.add(wrap);}
   wrap.geometry=src.geometry;wrap.material=material;wrap.name=src.name;wrap.matrix.copy(src.matrixWorld);wrap.matrixWorldNeedsUpdate=true;wrap.layers.mask=src.layers.mask;wrap.frustumCulled=src.frustumCulled;wrap.renderOrder=src.renderOrder;wrap.castShadow=false;wrap.receiveShadow=false;
  }
  // Traversal order identical to actual source in each given frame. Transparent
  // ordering still uses renderer's same camera/position and the simplified mat.
  const ordered=drawables.map(src=>wrappers.get(src)!);
  const present=scene.children.filter(isDrawable);if(present.length!==ordered.length||present.some((o,i)=>o!==ordered[i])){for(const o of ordered)scene.add(o);}
  scene.updateMatrixWorld(true);
  return{ok:true as const,drawables:drawables.length,materials:meshMats.size+lineMats.size};
 }
 function dispose(){if(disposed)return;disposed=true;scene.clear();wrappers.clear();for(const m of meshMats.values())m.dispose();for(const m of lineMats.values())m.dispose();meshMats.clear();lineMats.clear();}
 return{scene,sync,dispose};
}

export type NativePassProof={topology:string;screen:boolean;shadow:boolean;mirror:boolean;transmission:boolean;pointVariant:boolean;rawKeys?:readonly string[]};
export type PreviewStage='requested'|'enhancing'|'preparing'|'incomplete'|'fallback'|'full';
/** State gate: actual preview first, exact all native pass evidence, current
 * topology, actual original renderer return before full quality claim. */
export function createProgressiveQualityGate(){
 let stage:PreviewStage='requested',previewReturned=false,stockPermitted=false,reason='';
 return{
  previewReturned(){if(stage==='requested'){previewReturned=true;stage='enhancing';}},
  preparing(){if(previewReturned&&stage==='enhancing')stage='preparing';},
  admit(proof:NativePassProof,currentTopology:string){
   if(!previewReturned||stage!=='preparing'||!proof.topology||proof.topology!==currentTopology||!(proof.screen&&proof.shadow&&proof.mirror&&proof.transmission&&proof.pointVariant)||!proof.rawKeys?.length)return false;
   stockPermitted=true;return true;
  },
  revoke(why:string){if(stage==='preparing'&&stockPermitted){stockPermitted=false;reason=why;}},
  incomplete(why:string){if(stage==='full'||stockPermitted)return;reason=why;stage='incomplete';},
  fallback(why:string){if(stage==='full')return;reason=why;stockPermitted=true;stage='fallback';},
  originalReturned(){if(stockPermitted&&stage==='preparing')stage='full';},
  get stage(){return stage;},get stockPermitted(){return stockPermitted;},get previewReturnedAtLeastOnce(){return previewReturned;},get reason(){return reason;}
 };
}
