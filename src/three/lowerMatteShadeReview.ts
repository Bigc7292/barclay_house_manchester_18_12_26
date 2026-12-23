import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { splitMarkIndex } from './latestOwnerMarkReview';
import { exteriorLights } from './exteriorLighting';
import type { TimeOfDayKey } from '../data/barclayGeo';

// Owner-confirmed appearance-only calibration toward the existing upper field.
// Front linear diffuse factor fixed; west view-specific appearance uses existing TOD. No new lights,
// emissive, base maps, geometry shape, weathering or vertex-colour/AO changes.
export const frontLowerShade = 0.65;
export const westLowerShade = 0.76;
const westShadePlanes=new WeakSet<MeshStandardMaterial>();
// The existing west Noon calibration is proven; prior Night already matched.
// Interpolate other presentation presets by existing direct light intensity.
export function westShadeGain(time:TimeOfDayKey):number {
  const noon=exteriorLights.noon.direct,night=exteriorLights.night.direct;
  return 1-(1-westLowerShade)*Math.max(0,Math.min(1,(exteriorLights[time].direct-night)/(noon-night)));
}
export function applyWestPlaneShadeTime(materials:ReadonlyMap<MeshStandardMaterial,unknown>,time:TimeOfDayKey){
  for(const m of materials.keys())if(westShadePlanes.has(m))m.color.multiplyScalar(westShadeGain(time));
}
const planeZ = 0.45;
const frontSpec = {name:'MAT_Facade_Limestone',node:'HERO_cornice',vertices:422,indices:1131};
const dressedSpec = {name:'MAT_Facade_Limestone',node:'Heritage_Dressed_stone_courses',vertices:3843,indices:4938};
const westSpec = {name:'Portland stone west first-bay REVIEW',node:'HERO_side_block_base',vertices:108,indices:108};
type Ix=Uint8Array|Uint16Array|Uint32Array;
export function shadeReviewRequested(search:string):boolean {
  const flags=new URLSearchParams(search).getAll('shadeReview');
  return flags.length===0 || (flags.length===1 && flags[0]==='1');
}
function findExact(root:Object3D,spec:typeof frontSpec) {
  const found:Mesh[]=[];
  root.traverse(o=>{
    if(!(o instanceof Mesh)||!(o.material instanceof MeshStandardMaterial)||o.material.name!==spec.name||o.geometry.getAttribute('position')?.count!==spec.vertices||o.geometry.getIndex()?.count!==spec.indices)return;
    const same=(s:string)=>s.replace(/ /g,'_')===spec.node;
    if(same(o.name)||same(o.parent?.name??'')) found.push(o);
  });
  if(found.length!==1)throw Error(`Lower shade source identity mismatch ${spec.node} ${found.length}`);
  return found[0];
}
export function frontMatteOrdinals(g:BufferGeometry):number[] {
  const ix=g.getIndex(),p=g.getAttribute('position');
  if(!ix||ix.count!==frontSpec.indices||p.count!==frontSpec.vertices||ix.normalized||g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||(g.drawRange.count!==Infinity&&g.drawRange.count!==ix.count))throw Error('Unexpected lower front primitive layout');
  const selected:number[]=[];
  for(let t=0;t<ix.count/3;t++){
    const a=ix.getX(t*3),b=ix.getX(t*3+1),c=ix.getX(t*3+2);
    if([a,b,c].some(v=>Math.abs(p.getZ(v)-planeZ)>1e-5))continue;
    const crossZ=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
    if(crossZ<=0)throw Error('Unexpected matte front winding');
    selected.push(t);
  }
  if(selected.length!==153)throw Error('Lower front matte plane count mismatch');
  return selected;
}
// Exact positional graph: 96 separate dressed blocks, ten triangles each,
// source ordinals0..959. Check each block remains entirely within the lower
// wall depth envelope and retains both +Z faces and their integral bevels.
export function dressedBlockOrdinals(g:BufferGeometry):number[] {
 const ix=g.getIndex(),p=g.getAttribute('position');
 if(!ix||ix.count!==dressedSpec.indices||p.count!==dressedSpec.vertices||ix.normalized||g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||(g.drawRange.count!==Infinity&&g.drawRange.count!==ix.count))throw Error('Unexpected dressed block primitive layout');
 const ords=Array.from({length:960},(_,i)=>i);
 for(let block=0;block<96;block++){
  const z:number[]=[];let front=0;
  for(let t=block*10;t<block*10+10;t++){
   const a=ix.getX(3*t),b=ix.getX(3*t+1),c=ix.getX(3*t+2);
   for(const v of [a,b,c]){const y=p.getY(v),x=p.getX(v),d=p.getZ(v);if(x<-.3||x>37.84||y<-.3||y>5.77||d<.48||d>.53)throw Error('Dressed block escaped verified lower field');z.push(d);}
   if(Math.abs(p.getZ(a)-p.getZ(b))<1e-5&&Math.abs(p.getZ(a)-p.getZ(c))<1e-5&&(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a))>0)front++;
  }
  if(front!==2||Math.max(...z)-Math.min(...z)<.01)throw Error('Dressed block face and bevel mismatch');
 }
 return ords;
}
function indexOnly(source:BufferGeometry,ix:Ix){
  const g=new BufferGeometry();
  for(const [name,attr]of Object.entries(source.attributes))g.setAttribute(name,attr);
  g.setIndex(new BufferAttribute(ix,1));g.name=source.name;
  g.boundingBox=source.boundingBox?.clone()??null;g.boundingSphere=source.boundingSphere?.clone()??null;
  return g;
}
function cloneShade(source:MeshStandardMaterial, factor:number){
  const clone=source.clone();
  clone.onBeforeCompile=source.onBeforeCompile;clone.customProgramCacheKey=source.customProgramCacheKey;
  // Applied to the captured original, so existing per-TOD controls and prior
  // west-course profile continue unchanged. Same shader and textures.
  clone.color.multiplyScalar(factor);
  return clone;
}
function prepareShadeSplit(mesh:Mesh,ords:number[],label:string){
 const g=mesh.geometry,ix=g.getIndex()!.array;
 if(!(ix instanceof Uint8Array||ix instanceof Uint16Array||ix instanceof Uint32Array))throw Error('Unexpected lower front index type');
 const part=splitMarkIndex(ix,ords),retained=indexOnly(g,part.retained),picked=indexOnly(g,part.selected);
 if(Object.keys(g.attributes).some(k=>retained.getAttribute(k)!==g.getAttribute(k)||picked.getAttribute(k)!==g.getAttribute(k)))throw Error('Lower matte attribute identity');
 const child=new Mesh(picked,cloneShade(mesh.material as MeshStandardMaterial,frontLowerShade));
 child.name=label;child.castShadow=mesh.castShadow;child.receiveShadow=mesh.receiveShadow;
 child.frustumCulled=mesh.frustumCulled;child.renderOrder=mesh.renderOrder;child.layers.mask=mesh.layers.mask;
 return {mesh,retained,child};
}
export function installLowerMatteShadeReview(root:Object3D) {
 // Resolve all three exact source signatures and prepare before mutating anything.
 const front=findExact(root,frontSpec),dressed=findExact(root,dressedSpec),west=findExact(root,westSpec);
 const prepared=[prepareShadeSplit(front,frontMatteOrdinals(front.geometry),'Owner_lower_front_matte_shade_review'),prepareShadeSplit(dressed,dressedBlockOrdinals(dressed.geometry),'Owner_lower_dressed_blocks_shade_review')];
 const westClone=cloneShade(west.material as MeshStandardMaterial,1);
 for(const p of prepared){p.mesh.geometry=p.retained;p.mesh.add(p.child);}
 westShadePlanes.add(westClone);west.material=westClone;
}
