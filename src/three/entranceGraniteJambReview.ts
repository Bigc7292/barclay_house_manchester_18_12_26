import {BufferAttribute,BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial,type Object3D} from 'three';
import {splitMarkIndex} from './latestOwnerMarkReview';
// Only the middle portal profile aligned to the granite header's outer ends.
// Earlier broad V2 jamb (b8e816e) remains reversible in Git; restore outer
// stepped backing and inner narrow cream border to the original material.
export const jambProfileOrdinals=[84,85,92,93,230,231,236,237] as const;
// Default sides only with verified approved V2. Original/V1 and all malformed or duplicate flags fail closed.
export function graniteJambReviewRequested(search:string,variant:0|1|2){if(variant!==2)return false;const f=new URLSearchParams(search).getAll('entranceGraniteJambReview');return f.length===0||(f.length===1&&f[0]==='1');}
type Ix=Uint8Array|Uint16Array|Uint32Array;
function find(root:Object3D,material:string,vertices:number,indices:number,node:string){const candidates:Mesh[]=[];root.traverse(o=>{if(o instanceof Mesh&&o.material instanceof MeshStandardMaterial&&o.material.name===material&&o.geometry.getAttribute('position')?.count===vertices&&o.geometry.getIndex()?.count===indices&&(o.name===node||o.parent?.name===node))candidates.push(o);});if(candidates.length!==1)throw Error('Granite jamb exact source mismatch '+node);return candidates[0];}
function sourceIndex(g:BufferGeometry){const ix=g.getIndex();if(!ix||ix.normalized||g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||(g.drawRange.count!==Infinity&&g.drawRange.count!==ix.count)||!(ix.array instanceof Uint8Array||ix.array instanceof Uint16Array||ix.array instanceof Uint32Array))throw Error('Granite jamb source layout');return ix.array;}
function indexOnly(source:BufferGeometry,ix:Ix,attrs=source.attributes){const g=new BufferGeometry();for(const [k,a] of Object.entries(attrs))g.setAttribute(k,a);g.setIndex(new BufferAttribute(ix,1));g.name=source.name;g.boundingBox=source.boundingBox?.clone()??null;g.boundingSphere=source.boundingSphere?.clone()??null;return g;}
function attach(mesh:Mesh,retained:BufferGeometry,selected:BufferGeometry,material:MeshStandardMaterial,label:string){const child=new Mesh(selected,material);child.name=label;child.castShadow=mesh.castShadow;child.receiveShadow=mesh.receiveShadow;child.frustumCulled=mesh.frustumCulled;child.renderOrder=mesh.renderOrder;child.layers.mask=mesh.layers.mask;mesh.geometry=retained;mesh.add(child);}
export function prepareJambProfile(source:BufferGeometry){const ix=sourceIndex(source),p=source.getAttribute('position'),n=source.getAttribute('normal');if(p.count!==672||ix.length!==1008||source.getAttribute('uv'))throw Error('Granite jamb profile source mismatch');
 for(const t of jambProfileOrdinals){const key=ix[t*3],nx=n.getX(key),nz=n.getZ(key);for(let k=0;k<3;k++){const i=ix[t*3+k],x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(y<.0999||y>3.3801||z<.3859||z>.6001||!((x>=17.4794&&x<=17.5626)||(x>=19.9734&&x<=20.0566))||!((nz>.999)||(x<18&&nx>.999)||(x>19&&nx<-.999)))throw Error('Granite jamb profile selected face outside verified boundary');}}
 const split=splitMarkIndex(ix,jambProfileOrdinals);const retained=indexOnly(source,split.retained),selected=indexOnly(source,split.selected);const uv=new Float32Array(p.count*2);
 // New UV only on the selected clone: source profile has no UV0. Same .5 repeats/m as the lintel's original map; front +Z uses x, inward sides use signed depth.
 for(let i=0;i<p.count;i++){const nx=n.getX(i),nz=n.getZ(i);uv[2*i]=Math.abs(nz)>.5?p.getX(i)*.5:(nx>0?-p.getZ(i)*.5:p.getZ(i)*.5);uv[2*i+1]=p.getY(i)*.5;}selected.setAttribute('uv',new Float32BufferAttribute(uv,2));return {retained,selected};}
// Do not traverse, split, clone, or tint Heritage_Dressed_stone_courses:
// its outer backing must remain the exact original pale stone.
export function installGraniteJambReview(root:Object3D,material:MeshStandardMaterial){const profile=find(root,'Portland stone entrance profiles',672,1008,'EntranceMarkedHistorical');const p=prepareJambProfile(profile.geometry);attach(profile,p.retained,p.selected,material,'Owner_granite_narrow_portal_review');}
