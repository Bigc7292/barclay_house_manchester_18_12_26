import {BufferAttribute,BufferGeometry,DataTexture,Mesh,MeshStandardMaterial,RepeatWrapping,LinearMipmapLinearFilter,LinearFilter,SRGBColorSpace,RGBAFormat,type Object3D} from 'three';
import {splitMarkIndex} from './latestOwnerMarkReview';
export const graniteLintelOrdinals=[0,1,4,5] as const;
export type GraniteVariant=1|2;
// Default only after the actual standalone canonical west scene passed all source guards.
// Original, V1 and V2 remain explicit reversible choices; malformed/duplicate fail closed.
export function entranceGraniteReviewVariant(search:string,westReady:boolean):0|GraniteVariant{if(!westReady)return 0;const f=new URLSearchParams(search).getAll('entranceGraniteReview');return f.length===0?2:f.length===1?(f[0]==='1'?1:f[0]==='2'?2:0):0;}
export function entranceGraniteReviewRequested(search:string,westReady:boolean){return entranceGraniteReviewVariant(search,westReady)!==0;}
const S=512,CELLS=128;
function rng(x:number,y:number,seed:number,cells=CELLS){let v=Math.imul((x+cells)%cells+37,1597334677)^Math.imul((y+cells)%cells+71,3812015801)^seed;v=Math.imul(v^(v>>>16),2246822519);v=Math.imul(v^(v>>>13),3266489917);return ((v^(v>>>16))>>>0)/4294967295;}
function crystal(x:number,y:number,variant:GraniteVariant){const cells=variant===2?64:CELLS,px=x*cells/S,py=y*cells/S,cx=Math.floor(px),cy=Math.floor(py);let best=Infinity,r=0;
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const xx=cx+i,yy=cy+j,dx=xx+rng(xx,yy,137,cells)-px,dy=yy+rng(xx,yy,91,cells)-py,d=dx*dx+dy*dy;if(d<best){best=d;r=rng(xx,yy,592,cells);}}
 const grain=rng(x%cells,y%cells,881,cells);const c=variant===1?(r<.22?[86,83,80]:r<.43?[160,151,146]:r<.82?[204,201,195]:[226,223,216]):(r<.18?[85,82,79]:r<.41?[154,145,140]:r<.82?[200,196,190]:[232,229,223]);return {rgb:c.map(v=>Math.max(0,Math.min(255,Math.round(v+(grain-.5)*13)))),h:(r-.5)*.25+(grain-.5)*.05,rough:Math.round((variant===2?93:116)+22*(grain-.5)+15*(r-.5))};}
export function graniteReviewPixels(variant:GraniteVariant=1){const albedo=new Uint8Array(S*S*4),normal=new Uint8Array(S*S*4),rough=new Uint8Array(S*S*4),h=new Float32Array(S*S);
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,k=i*4,c=crystal(x,y,variant);albedo.set([...c.rgb,255],k);rough.set([c.rough,c.rough,c.rough,255],k);h[i]=c.h;}
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const dx=(h[y*S+(x+1)%S]-h[y*S+(x+S-1)%S])*.20,dy=(h[((y+1)%S)*S+x]-h[((y+S-1)%S)*S+x])*.20,z=1/Math.hypot(dx,dy,1);normal.set([Math.round(127.5*(1-dx*z)),Math.round(127.5*(1-dy*z)),Math.round(127.5*(1+z)),255],(y*S+x)*4);}
 return {albedo,normal,rough};}
function tex(data:Uint8Array,colour=false){const t=new DataTexture(data,S,S,RGBAFormat);t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(8,8);t.generateMipmaps=true;t.minFilter=LinearMipmapLinearFilter;t.magFilter=LinearFilter;if(colour)t.colorSpace=SRGBColorSpace;t.needsUpdate=true;return t;}
function indexOnly(source:BufferGeometry,ix:Uint8Array|Uint16Array|Uint32Array){const g=new BufferGeometry();for(const [k,v]of Object.entries(source.attributes))g.setAttribute(k,v);g.setIndex(new BufferAttribute(ix,1));g.name=source.name;g.boundingBox=source.boundingBox?.clone()??null;g.boundingSphere=source.boundingSphere?.clone()??null;return g;}
export function installGraniteLintelReview(root:Object3D,variant:GraniteVariant=1){const found:Mesh[]=[];root.traverse(o=>{if(o instanceof Mesh&&o.material instanceof MeshStandardMaterial&&o.material.name==='Portland_stone.001'&&o.geometry.getAttribute('position')?.count===232&&o.geometry.getIndex()?.count===360&&(o.name==='Door_entrance_frame'||o.parent?.name==='Door_entrance_frame'))found.push(o);});if(found.length!==1)throw Error('Granite lintel exact source mismatch');
 const mesh=found[0],g=mesh.geometry,index=g.getIndex()!,ix=index.array,p=g.getAttribute('position');if(index.normalized||g.groups.length||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||(g.drawRange.count!==Infinity&&g.drawRange.count!==index.count)||!(ix instanceof Uint8Array||ix instanceof Uint16Array||ix instanceof Uint32Array))throw Error('Granite lintel source layout');
 for(const ord of graniteLintelOrdinals)for(let k=0;k<3;k++){const i=ix[ord*3+k];if(p.getX(i)<17.467||p.getX(i)>20.069||Math.abs(ord<2?p.getY(i)-3.4:p.getZ(i)-.45)>1e-5)throw Error('Granite lintel plane mismatch');}
 const part=splitMarkIndex(ix,graniteLintelOrdinals),retained=indexOnly(g,part.retained),selected=indexOnly(g,part.selected);const original=mesh.material as MeshStandardMaterial,clone=original.clone();clone.onBeforeCompile=original.onBeforeCompile;clone.customProgramCacheKey=original.customProgramCacheKey;
 const maps=graniteReviewPixels(variant);clone.map=tex(maps.albedo,true);clone.normalMap=tex(maps.normal);clone.normalScale.setScalar(variant===2?.16:.22);clone.roughnessMap=tex(maps.rough);clone.roughness=1;clone.metalness=0;clone.metalnessMap=null;clone.userData={...clone.userData,appearanceReview:'granite-like crystalline satin, not identified petrographically'};clone.needsUpdate=true;
 // Keep existing source masonry naming/time scaling and authored AO/vertex colour.
 const child=new Mesh(selected,clone);child.name='Owner_entrance_granite_lintel_review';child.castShadow=mesh.castShadow;child.receiveShadow=mesh.receiveShadow;child.frustumCulled=mesh.frustumCulled;child.renderOrder=mesh.renderOrder;child.layers.mask=mesh.layers.mask;mesh.geometry=retained;mesh.add(child);
}
