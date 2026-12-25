import * as T from 'three';
import {LAMP_POSITIONS} from '../data/barclayGeo';
import {TWOBED_FURNISHING_PLACEMENTS} from '../data/furnishingManifest';
const ids=['tb_bed1_lamp_0','tb_bed1_lamp_1','tb_bed2_lamp_0','tb_bed2_lamp_1','tb_dining_pendant','tb_floor_lamp','tb_tv_display'] as const;
const mirrorIds=['tb_bath_mirror','tb_bed1_mirror','tb_bed2_mirror','tb_hall_mirror'];
const family=(id:string)=>id==='tb_tv_display'?'tv_display':id==='tb_dining_pendant'?'dining_pendant':id==='tb_floor_lamp'?'floor_lamp':'bedside_lamp';
const visible=(o:T.Object3D)=>{for(let p:T.Object3D|null=o;p;p=p.parent)if(!p.visible)return false;return true;};
const finite=(n:number)=>Number.isFinite(n);
const validPoint=(l:T.PointLight)=>l.isPointLight&&!l.castShadow&&l.layers.mask===1&&l.intensity>=0&&[l.intensity,l.decay,l.distance,...l.color.toArray(),...l.position.toArray()].every(finite);
function cloneLightWorld(l:T.Light){
 const c=l.clone(false);c.matrixAutoUpdate=false;c.matrix.copy(l.matrixWorld);c.matrixWorldNeedsUpdate=true;c.visible=true;
 if((l as T.DirectionalLight).isDirectionalLight){const a=l as T.DirectionalLight,b=c as T.DirectionalLight;b.target.matrixAutoUpdate=false;b.target.matrix.copy(a.target.matrixWorld);b.target.updateMatrixWorld(true);}
 return c;
}
/** Compile-only light scenes, NEVER rendered. Guard exact source operators,
 * not guessed replacement lights. Actual source light/visibility remains intact.
 * Both point counts are source-derived; raw native GPU keys still need proof. */
export function exactTypicalPointCompileContexts(source:T.Scene,root:T.Object3D,pendantOwner:T.Object3D){
 if(root.parent!==source||!root.visible||pendantOwner.parent!==root||pendantOwner.name!=='AssetSlot_tb_dining_pendant')return null;
 const actualIds=TWOBED_FURNISHING_PLACEMENTS.filter(p=>['tv_display','floor_lamp','bedside_lamp','dining_pendant'].includes(p.assetKey)).map(p=>p.id).sort();
 if(actualIds.join()!==[...ids].sort().join()||LAMP_POSITIONS.length!==6)return null;
 source.updateMatrixWorld(true);
 const points:T.PointLight[]=[],other:T.Light[]=[],authored=new Map<string,T.PointLight>();
 source.traverse(o=>{if((o as T.PointLight).isPointLight)points.push(o as T.PointLight);else if((o as T.Light).isLight)other.push(o as T.Light);});
 if(points.length!==13||points.some(p=>!validPoint(p))||other.length!==2||other.filter(l=>l.type==='DirectionalLight'&&l.castShadow).length!==1||other.filter(l=>l.type==='HemisphereLight'&&!l.castShadow).length!==1||other.some(l=>l.parent!==source||!visible(l)||l.layers.mask!==1))return null;
 const exterior=points.filter(p=>p.parent===source);
 if(exterior.length!==6||exterior.some((p,i)=>{const [x,y,z]=LAMP_POSITIONS[i];return !visible(p)||p.position.x!==x||p.position.y!==y-.15||p.position.z!==z||p.color.getHex()!==0xffaa44||p.distance!==22||p.decay!==1.45;}))return null;
 for(const p of points.filter(p=>p.parent!==source)){
  const owner=p.parent,id=owner?.userData.slotId;
  if(!owner||owner.parent!==root||!ids.includes(id)||authored.has(id)||owner.name!=='AssetSlot_'+id||owner.userData.assetKey!==family(id)||p.decay!==2||p.distance!==(id==='tb_tv_display'?3.2:4.2)||(id==='tb_tv_display'?(![0xffcc88,0xbae6fd].includes(p.color.getHex())||![0,1.75].includes(p.intensity)):p.color.getHex()!==0xffbe76)||!p.visible||id!=='tb_tv_display'&&p.userData.interactiveLampLight!==true)return null;
  if(id==='tb_dining_pendant'?owner!==pendantOwner||visible(p)!==visible(owner):!visible(p))return null;
  authored.set(id,p);
 }
 if(authored.size!==7||!ids.every(id=>authored.has(id)))return null;
 const pendant=authored.get('tb_dining_pendant')!,currentCount=visible(pendant)?13:12;
 const ordered:T.Light[]=[];source.traverse(o=>{if((o as T.Light).isLight)ordered.push(o as T.Light);});
 function make(includePendant:boolean,depth=false){
  const s=new T.Scene();if(!depth){s.environment=source.environment;s.environmentIntensity=source.environmentIntensity;s.environmentRotation.copy(source.environmentRotation);s.fog=source.fog;}
  for(const l of ordered)if(l!==pendant||includePendant)s.add(cloneLightWorld(l));
  s.updateMatrixWorld(true);return s;
 }
 return{currentCount,pendant,orbit:make(false),walk:make(true),orbitDepth:make(false,true),walkDepth:make(true,true),shadowLight:other.find(l=>l.type==='DirectionalLight') as T.DirectionalLight};
}
type ReflectorNative=T.Mesh&{getRenderTarget:()=>T.WebGLRenderTarget;getReflectionCamera:(c:T.Camera)=>T.Camera};
/** Only exact source real mirror owners and existing actual HDR target. */
export function exactTypicalMirrorTargets(source:T.Scene,root:T.Object3D,camera:T.Camera){
 const seen=new Set<string>(),out:Array<{owner:string;reflector:ReflectorNative;target:T.WebGLRenderTarget;camera:T.Camera}>=[];let invalid=false;
 source.traverseVisible(o=>{
  if(!o.userData.isMirrorReflector)return;
  const r=o as ReflectorNative,owner=o.parent,id=owner?.userData.slotId;
  if(!owner||owner.parent!==root||!mirrorIds.includes(id)||seen.has(id)||owner.name!=='AssetSlot_'+id||owner.userData.assetKey!==(id==='tb_bath_mirror'?'wall_mirror_bath':'wall_mirror_full')||o.name!=='MirrorReflectorPane'||typeof r.getRenderTarget!=='function'||typeof r.getReflectionCamera!=='function'){invalid=true;return;}
  const target=r.getRenderTarget(),virtual=r.getReflectionCamera(camera);
  if(!target?.isWebGLRenderTarget||target.width!==512||target.height!==512||target.texture.type!==T.HalfFloatType||virtual.type!==camera.type||virtual.layers.mask!==camera.layers.mask){invalid=true;return;}
  seen.add(id);out.push({owner:id,reflector:r,target,camera:virtual});
 });
 return invalid?null:out;
}
type NativeTargetRenderer=Pick<T.WebGLRenderer,'getRenderTarget'|'setRenderTarget'|'getViewport'|'setViewport'|'getScissor'|'setScissor'|'getScissorTest'|'setScissorTest'|'compileAsync'>;
/** Bind the real existing native target for synchronous compile submission
 * only, immediately restore exact screen target/viewport/scissor before promise
 * polling, including if compile throws. Never renders, reads or writes target. */
export function submitNativeTargetCompile(renderer:NativeTargetRenderer,target:T.WebGLRenderTarget,batch:T.Group,camera:T.Camera,targetScene:T.Scene){
 if(renderer.getRenderTarget()!==null||!target.isWebGLRenderTarget)throw Error('Unexpected render target context');
 const vp=renderer.getViewport(new T.Vector4()).clone(),sc=renderer.getScissor(new T.Vector4()).clone(),scTest=renderer.getScissorTest();
 try{renderer.setRenderTarget(target);return renderer.compileAsync(batch,camera,targetScene);}
 finally{renderer.setRenderTarget(null);renderer.setViewport(vp);renderer.setScissor(sc);renderer.setScissorTest(scTest);}
}
/** Copy only native PCF directional getDepthMaterial fields from pinned
 * r187. Program readiness must still be compared to actual native depth keys. */
export function exactPcfDirectionalDepthMaterial(source:T.Material){
 const m=source as T.Material&{wireframe?:boolean;wireframeLinewidth?:number;linewidth?:number;alphaMap?:T.Texture|null;map?:T.Texture|null;displacementMap?:T.Texture|null;displacementScale?:number;displacementBias?:number};
 const side=m.shadowSide!==null?m.shadowSide:m.side===T.FrontSide?T.BackSide:m.side===T.BackSide?T.FrontSide:T.DoubleSide;
 if(side!==T.FrontSide&&side!==T.BackSide&&side!==T.DoubleSide)return null;
 const d=new T.MeshDepthMaterial();d.visible=m.visible;d.wireframe=!!m.wireframe;d.side=side;
 d.alphaMap=m.alphaMap??null;d.alphaTest=m.alphaToCoverage?0.5:m.alphaTest;d.map=m.map??null;
 d.clipShadows=m.clipShadows;d.clippingPlanes=m.clippingPlanes;d.clipIntersection=m.clipIntersection;
 d.displacementMap=m.displacementMap??null;d.displacementScale=m.displacementScale??1;d.displacementBias=m.displacementBias??0;
 d.wireframeLinewidth=m.wireframeLinewidth??1;return d;
}
