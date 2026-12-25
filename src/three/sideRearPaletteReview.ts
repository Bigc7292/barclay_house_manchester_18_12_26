import { BufferAttribute, BufferGeometry, Matrix4, Mesh, MeshStandardMaterial, PropertyBinding, Vector3, type Object3D } from 'three';
import { splitMarkIndex } from './latestOwnerMarkReview';

// Owner 25 Dec: only existing concrete/render fields on the sides/rear.
// No limestone/faience bay, front, trim, frame, glass, or lighting change.
// Exact signatures are derived from the verified source GLBs *after* the
// canonical masks. ALL is encoded as null to avoid huge ordinal literals.
type Spec = { node:string; material:string; vertices:number; triangles:number; ordinals:readonly number[]|null };
const range=(a:number,b:number)=>Array.from({length:b-a+1},(_,i)=>a+i);
export const sideRearPaletteSpecs:readonly Spec[] = [
 {node:'HERO_body',material:'Concrete_block',vertices:69,triangles:31,ordinals:[27,28,29,30]},
 {node:'HERO_side_block_base',material:'Concrete_block.001',vertices:112,triangles:52,ordinals:[...range(4,11),...range(16,23),...range(28,33),...range(38,43),50,51]},
 {node:'HERO_side_block_base',material:'MAT_Canal_Render',vertices:8,triangles:4,ordinals:null},
 {node:'East access south replacement masonry (20 plan-photo supported apertures)',material:'Concrete_block',vertices:636,triangles:212,ordinals:null},
 {node:'Rear E9 weathered wall cutouts',material:'Rear review E9 wall',vertices:68,triangles:34,ordinals:null},
 {node:'Rear E10 weathered wall cutouts',material:'Rear review E10 wall',vertices:100,triangles:50,ordinals:null},
 {node:'Registered lower retained HERO_body material12',material:'Concrete_block',vertices:9,triangles:3,ordinals:null},
 {node:'Registered lower retained HERO_body material14',material:'MAT_Canal_Render',vertices:18,triangles:6,ordinals:null},
 {node:'Registered upper east blank massing skin - review only',material:'Concrete_block',vertices:24,triangles:4,ordinals:null},
 {node:'East reentrant W-F3-37 cutout replacement substrate',material:'Concrete_block',vertices:24,triangles:6,ordinals:null},
 {node:'East reentrant W-F2-39 cutout replacement substrate',material:'Concrete_block',vertices:24,triangles:6,ordinals:null},
 {node:'North wing short return substrate (F3 pair review)',material:'Concrete_block',vertices:42,triangles:10,ordinals:null},
 {node:'North wing short return F2 pair exact-plane patch',material:'Concrete_block',vertices:24,triangles:8,ordinals:null},
 {node:'East reentrant W-F3-40 cutout replacement substrate',material:'Concrete_block',vertices:24,triangles:8,ordinals:null},
 {node:'HERO_body',material:'Concrete_block',vertices:154,triangles:52,ordinals:[...range(0,17),...range(45,51)]},
 {node:'HERO_side_block_base',material:'Concrete_block.001',vertices:246,triangles:84,ordinals:[...range(0,38),...range(40,45),...range(48,51),...range(55,59),...range(62,70)]},
];
export function sideRearPaletteRequested(search:string,verifiedWestGf:boolean):boolean {
 const v=new URLSearchParams(search).getAll('sideRearPaletteReview');
 // Owner-approved release. Explicit rollback =0; invalid/duplicate values
 // fail closed. Verified standalone west-GF package remains mandatory.
 return verifiedWestGf&&(v.length===0||(v.length===1&&v[0]==='1'));
}
// Root-local coordinates from the verified model and fixture. A conservative
// setback excludes the curved right front return too. Left bay seam at
// z=5.049552; margin accounts only for source float rounding (not a fade).
export function sideRearTriangleAllowed(points:readonly Vector3[]):boolean {
 if(points.length!==3||points.some(p=>![p.x,p.y,p.z].every(Number.isFinite)))return false;
 const n=points[1].clone().sub(points[0]).cross(points[2].clone().sub(points[0]));
 if(n.lengthSq()<1e-12)return false;
 return Math.abs(n.normalize().y)<.15&&points.every(p=>
  p.z-(10+.078*(p.x+24.62))<=-2.50 && (p.x>-20 || p.z<=5.050));
}
function ordinals(g:BufferGeometry,transform:Matrix4):number[] {
 const ix=g.getIndex(),p=g.getAttribute('position');
 if(!ix||!p||ix.normalized||g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||(g.drawRange.count!==Infinity&&g.drawRange.count!==ix.count))throw Error('Side/rear layout guard');
 const selected:number[]=[];
 for(let t=0;t<ix.count/3;t++){
  const v=range(t*3,t*3+2).map(i=>new Vector3().fromBufferAttribute(p,ix.getX(i)).applyMatrix4(transform));
  if(sideRearTriangleAllowed(v))selected.push(t);
 }
 return selected;
}
const matches=(o:Mesh,s:Spec)=>{
 if(!(o.material instanceof MeshStandardMaterial)||o.material.name!==s.material||o.geometry.getAttribute('position')?.count!==s.vertices||o.geometry.getIndex()?.count!==3*s.triangles)return false;
 const name=PropertyBinding.sanitizeNodeName(s.node);
 return o.name===name||o.parent?.name===name||o.name.startsWith(name+'_');
};
function indexOnly(source:BufferGeometry,ix:Uint8Array|Uint16Array|Uint32Array){
 const g=new BufferGeometry();
 for(const [name,attr] of Object.entries(source.attributes))g.setAttribute(name,attr);
 g.setIndex(new BufferAttribute(ix,1));g.name=source.name;
 g.boundingBox=source.boundingBox?.clone()??null;g.boundingSphere=source.boundingSphere?.clone()??null;
 return g;
}
// Mild cool grey adjustment in *scene-linear diffuse*, not a light change or
// paint-code match. Existing albedo texture, micro-weathering, AO, normal,
// roughness, and shadow response remain. The old material is never mutated.
export function cloneSideRearPalette(source:MeshStandardMaterial):MeshStandardMaterial {
 const clone=source.clone();
 const prior=source.onBeforeCompile.bind(source), key=source.customProgramCacheKey();
 clone.onBeforeCompile=(shader,renderer)=>{
  prior(shader,renderer);
  const marker='#include <roughnessmap_fragment>';
  if(!shader.fragmentShader.includes(marker))throw Error('Side/rear shader stage missing');
  shader.fragmentShader=shader.fragmentShader.replace(marker,`
   // Side/rear review, after the existing texture/colour/patina shader chain.
   float sideRearY=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
   diffuseColor.rgb=clamp(mix(diffuseColor.rgb,vec3(sideRearY),.55)*vec3(1.14,1.16,1.18),vec3(0.0),vec3(1.0));
   ${marker}`);
 };
 clone.customProgramCacheKey=()=>key+'|side-rear-review-v1';
 return clone;
}
/** All source signatures and triangle masks are checked before changing any
 * object. Retained wall/front/bay triangle tuples keep original material and
 * original attribute buffers; selected triangles are index-only copies. */
export function installSideRearPaletteReview(root:Object3D){
 root.updateMatrixWorld(true);
 const rootInverse=new Matrix4().copy(root.matrixWorld).invert(),meshes:Mesh[]=[];
 root.traverse(o=>{if(o instanceof Mesh)meshes.push(o)});
 const resolved=sideRearPaletteSpecs.map(s=>{
  const found=meshes.filter(m=>matches(m,s));
  if(found.length!==1)throw Error('Side/rear source identity mismatch '+s.node+' '+s.vertices+' ('+found.length+')');
  const mesh=found[0],g=mesh.geometry;
  const selected=ordinals(g,rootInverse.clone().multiply(mesh.matrixWorld));
  const expected=s.ordinals??range(0,s.triangles-1);
  if(selected.length!==expected.length||selected.some((v,i)=>v!==expected[i]))throw Error('Side/rear source triangle scope mismatch '+s.node+' '+s.vertices);
  return {mesh,g,selected};
 });
 if(new Set(resolved.map(x=>x.mesh)).size!==resolved.length)throw Error('Side/rear duplicate source ownership');
 const clones=new Map<MeshStandardMaterial,MeshStandardMaterial>();
 const prepared=resolved.map(({mesh,g,selected})=>{
  const source=mesh.material as MeshStandardMaterial;
  let material=clones.get(source);
  if(!material){material=cloneSideRearPalette(source);clones.set(source,material);}
  const ix=g.getIndex()!.array;
  if(!(ix instanceof Uint8Array||ix instanceof Uint16Array||ix instanceof Uint32Array))throw Error('Side/rear unexpected index type');
  if(selected.length*3===ix.length)return {mesh,material,retained:undefined,child:undefined};
  const part=splitMarkIndex(ix,selected);
  const retained=indexOnly(g,part.retained),picked=indexOnly(g,part.selected);
  const child=new Mesh(picked,material);
  child.name='Side_rear_palette_review';
  child.castShadow=mesh.castShadow;child.receiveShadow=mesh.receiveShadow;
  child.frustumCulled=mesh.frustumCulled;child.renderOrder=mesh.renderOrder;child.layers.mask=mesh.layers.mask;
  return {mesh,material,retained,child};
 });
 for(const p of prepared){
  if(p.retained&&p.child){p.mesh.geometry=p.retained;p.mesh.add(p.child);}
  else p.mesh.material=p.material;
 }
 return {meshes:prepared.length,triangles:resolved.reduce((n,r)=>n+r.selected.length,0),splitMeshes:prepared.filter(p=>p.child).length};
}

