import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { splitMarkIndex } from './latestOwnerMarkReview';

// Owner-confirmed appearance-only calibration toward the existing upper field.
// Linear diffuse factors are fixed across lighting presets: no new lights,
// emissive, base maps, geometry shape, weathering or vertex-colour/AO changes.
export const frontLowerShade = 0.65;
export const westLowerShade = 0.76;
const planeZ = 0.45;
const frontSpec = {name:'MAT_Facade_Limestone',node:'HERO_cornice',vertices:422,indices:1131};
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
export function installLowerMatteShadeReview(root:Object3D) {
  // Resolve both exact source signatures and prepare before mutating anything.
  const front=findExact(root,frontSpec),west=findExact(root,westSpec);
  const g=front.geometry,ix=g.getIndex()!.array;
  if(!(ix instanceof Uint8Array||ix instanceof Uint16Array||ix instanceof Uint32Array))throw Error('Unexpected lower front index type');
  const ords=frontMatteOrdinals(g),part=splitMarkIndex(ix,ords);
  const retained=indexOnly(g,part.retained),picked=indexOnly(g,part.selected);
  if(Object.keys(g.attributes).some(k=>retained.getAttribute(k)!==g.getAttribute(k)||picked.getAttribute(k)!==g.getAttribute(k)))throw Error('Lower matte attribute identity');
  const child=new Mesh(picked,cloneShade(front.material as MeshStandardMaterial,frontLowerShade));
  child.name='Owner_lower_front_matte_shade_review';
  child.castShadow=front.castShadow;child.receiveShadow=front.receiveShadow;
  child.frustumCulled=front.frustumCulled;child.renderOrder=front.renderOrder;child.layers.mask=front.layers.mask;
  const westClone=cloneShade(west.material as MeshStandardMaterial,westLowerShade);
  front.geometry=retained;front.add(child);west.material=westClone;
}

