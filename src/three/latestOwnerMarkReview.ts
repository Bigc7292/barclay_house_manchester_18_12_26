import { BufferAttribute, BufferGeometry, Mesh, MeshStandardMaterial, type Object3D } from 'three';
import type { RedIndexGains } from './redCornerIndexReview';
// Latest owner marks only. Source primitive signatures and exact local faces
// from corrected 1360x801 canvas ray projection, not full viewport.
const planes=[
 {name:'Burmantofts_white_glazed_faience.001',node:'HERO_cornice_drip_002',vertices:480,indices:720,ords:[226,227],gain:[1.438,1.467,1.467]},
 {name:'Burmantofts_white_glazed_faience.001',node:'Window_04_sill',vertices:552,indices:828,ords:[262,263],gain:[1.562,1.571,1.602]},
 {name:'Portland_stone.001',node:'HERO_cornice',vertices:1033,indices:1509,ords:[32,33],gain:[3.048,3.112,3.20]},
 {name:'Burmantofts_white_glazed_faience.001 / indicative ashlar joints',node:'HERO_RB_cartouche',vertices:659,indices:1968,ords:[184,185,186,188,190,191,193,194,195,196,307,308,309,310,311,314,442,443,444,445,446,447,448,449,450,451,452],gain:null},
] as const;
export const markedFrontRegions = [[0,1.177,6.35,19.62],[0,4.15,16.35,16.80],[0,4.15,16.98,17.44]] as const;
export const markedFrontOrdinals=planes[3].ords;
const roof={name:'Burmantofts white glazed faience west first-bay raised trim REVIEW',node:'Roof_main_fascia_west_outer',vertices:6,indices:6,gain:[1.382,1.387,1.381]} as const;
const flags=new WeakMap<MeshStandardMaterial,{value:number}>();
export function setNewOwnerNoon(material:MeshStandardMaterial,on:boolean){const f=flags.get(material);if(f)f.value=on?1:0;}
type Ix=Uint8Array|Uint16Array|Uint32Array;
export function splitMarkIndex(input:Ix,ords:readonly number[]){
 const set=new Set(ords),count=input.length/3;if(input.length%3||set.size!==ords.length||ords.some(t=>!Number.isSafeInteger(t)||t<0||t>=count))throw Error('New owner exact ordinal mismatch');
 const retained:number[]=[],selected:number[]=[],ordKeep:number[]=[],ordPick:number[]=[];for(let t=0;t<count;t++){const target=set.has(t);(target?selected:retained).push(input[3*t],input[3*t+1],input[3*t+2]);(target?ordPick:ordKeep).push(t);}
 const C=input.constructor as new(xs:number[])=>Ix;const rec=new C(Array.from({length:input.length},()=>0));const put=(a:number[],o:number[])=>o.forEach((t,i)=>rec.set(a.slice(i*3,i*3+3),3*t));put(retained,ordKeep);put(selected,ordPick);if(!input.every((v,i)=>v===rec[i]))throw Error('New owner index partition failure');return {retained:new C(retained),selected:new C(selected)};
}
function indexOnly(source:BufferGeometry,ix:Ix){const g=new BufferGeometry();for(const [name,attr]of Object.entries(source.attributes))g.setAttribute(name,attr);g.setIndex(new BufferAttribute(ix,1));g.name=source.name;g.boundingBox=source.boundingBox?.clone()??null;g.boundingSphere=source.boundingSphere?.clone()??null;return g;}
function cloneMaterial(m:MeshStandardMaterial){const clone=m.clone();clone.onBeforeCompile=m.onBeforeCompile;clone.customProgramCacheKey=m.customProgramCacheKey;return clone;}
function attachFrontBoundedShader(clone:MeshStandardMaterial,source:MeshStandardMaterial,mesh:Mesh){
 const flag={value:0},inverse=mesh.matrixWorld.clone().invert(),prior=source.onBeforeCompile,key=source.customProgramCacheKey();flags.set(clone,flag);
 clone.onBeforeCompile=(shader,renderer)=>{prior.call(source,shader,renderer);shader.uniforms.ownerMarkNoon=flag;shader.uniforms.ownerMarkInverse={value:inverse};
 shader.fragmentShader='uniform float ownerMarkNoon;\nuniform mat4 ownerMarkInverse;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 markLocal=(ownerMarkInverse*vec4(vPatinaPos,1.0)).xyz;
   // Narrow continuous first corner pier; feather into adjacent exact source at
   // local x .95..1.177 and marked height endpoints. No geometric changes.
   float vert=(1.0-smoothstep(.95,1.177,markLocal.x))*smoothstep(6.35,6.80,markLocal.y)*(1.0-smoothstep(19.20,19.62,markLocal.y));
   // Two short marked attic/sill wall bands, softly bounded at source plane;
   // no fabricated raised bands, no extension across unmarked front.
   float band1=smoothstep(16.35,16.50,markLocal.y)*(1.0-smoothstep(16.67,16.80,markLocal.y));
   float band2=smoothstep(16.98,17.13,markLocal.y)*(1.0-smoothstep(17.29,17.44,markLocal.y));
   float hor=max(band1,band2)*(1.0-smoothstep(3.85,4.15,markLocal.x));
   vec3 gain=vec3(1.0)+max(vert*vec3(.242,.226,.217),hor*vec3(.120,.105,.100));
   if(abs(markLocal.z-.4)<.0005 && markLocal.x>=-.0001)diffuseColor.rgb*=mix(vec3(1.0),gain,ownerMarkNoon);`);
 };clone.customProgramCacheKey=()=>key+'|owner-mark9-bounded-local-plane';clone.needsUpdate=true;
}
export function installNewOwnerMarkReview(model:Object3D,gains:RedIndexGains){
 model.updateMatrixWorld(true);
 const find=(spec:{name:string;node:string;vertices:number;indices:number})=>{const found:Mesh[]=[];model.traverse(o=>{if(!(o instanceof Mesh)||!(o.material instanceof MeshStandardMaterial)||o.material.name!==spec.name||o.geometry.getAttribute('position')?.count!==spec.vertices||o.geometry.getIndex()?.count!==spec.indices)return;
 // GLTFLoader may suffix a primitive child name; the source node itself or
 // immediate parent must match the exact canonical node.
 const same=(s:string)=>s.replace(/ /g,'_')===spec.node; if(same(o.name)||same(o.parent?.name??''))found.push(o);});if(found.length!==1)throw Error('Latest owner exact source signature mismatch '+spec.node+' '+found.length);return found[0];};
 const roofMesh=find(roof),roofMat=roofMesh.material as MeshStandardMaterial,roofClone=cloneMaterial(roofMat);
 const prepared=planes.map((spec,i)=>{
  const mesh=find(spec),g=mesh.geometry,m=mesh.material as MeshStandardMaterial,index=g.getIndex()!;if(g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||(g.drawRange.count!==Infinity&&g.drawRange.count!==index.count))throw Error('Unexpected latest red source layout');const ix=index.array;if(!(ix instanceof Uint8Array||ix instanceof Uint16Array||ix instanceof Uint32Array))throw Error('Unexpected latest red index type');const split=splitMarkIndex(ix,spec.ords);const retained=indexOnly(g,split.retained),clone=cloneMaterial(m),child=new Mesh(indexOnly(g,split.selected),clone);if(!spec.gain)attachFrontBoundedShader(clone,m,mesh);
  child.name=`Owner_mark9_${i}`;child.castShadow=mesh.castShadow;child.receiveShadow=mesh.receiveShadow;child.frustumCulled=mesh.frustumCulled;child.renderOrder=mesh.renderOrder;child.layers.mask=mesh.layers.mask;
  if(Object.keys(g.attributes).some(k=>retained.getAttribute(k)!==g.getAttribute(k)||child.geometry.getAttribute(k)!==g.getAttribute(k)))throw Error('Latest mark attribute identity');return {mesh,retained,child,gain:spec.gain};
 });
 // All exact identities/partitions pass before modifying any runtime draw.
 roofMesh.material=roofClone;gains.set(roofClone,roof.gain);
 for(const p of prepared){p.mesh.geometry=p.retained;if(p.gain)gains.set(p.child.material as MeshStandardMaterial,p.gain);p.mesh.add(p.child);}
}

