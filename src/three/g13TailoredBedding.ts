import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { existingDuvetMeshHeight } from './g13BedroomSoftReview';

const exact=(q:string,k:string,v:string)=>{const a=new URLSearchParams(q).getAll(k);return a.length===1&&a[0]===v&&q.replace(/^\?/,'').split('&').includes(`${k}=${v}`);};
export function g13TailoredBeddingRequested(search:string,preset:string){return !new URLSearchParams(search).has('g13PaddedBeddingReview')&&!new URLSearchParams(search).has('g13PhysicalBeddingReview')&&(/^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset)||(preset==='lgf_all'&&exact(search,'walk','0')))&&exact(search,'space','lowergf')&&exact(search,'unit','g13')&&exact(search,'preset',preset)&&exact(search,'g13TailoredBeddingReview','1');}
export const useG13TailoredBedding=(id:string,enabled:boolean)=>enabled&&(id==='g13_bed1'||id==='g13_bed2');
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(x:number)=>{x=clamp(x);return x*x*(3-2*x);};
const gauss=(x:number)=>Math.exp(-x*x);
const tileU=.2707081392676629,tileV=.27129998803138733;
export const runnerHead=(x:number,id:string)=>{const u=clamp((x/.6825+1)/2);return .39+.046*Math.sin(2*Math.PI*u+(id==='g13_bed1'?1.2:2.8))+.013*Math.cos(5*Math.PI*u);};
/** Source-authored tailored form; not an actual cloth-solver result. Directional
 * depressions radiate from discrete pillow contact and gathered drape points. */
export function quiltSurface(x:number,z:number,id:string){
 const a=x/.68, v=(z+.43)/1.35, seed=id==='g13_bed1'?.72:2.1;
 const transition=1-smooth((z-(runnerHead(x,id)-.14))/.12);
 const shoulder=gauss((z+.265)/.14);
 const edge=smooth((Math.abs(a)-.76)/.24);
 const contact=gauss((x+.20)/.16)*gauss((z+.205)/.12)+gauss((x-.22)/.17)*gauss((z+.18)/.12);
 // Irregular directional fold field: broader drape slopes mixed with paired
 // crest/troughs that run diagonally from tension/contact points instead of
 // repeat periodic waves. Widths fit the source plan tessellation.
 const f1=z-(-.10+.205*a+.045*Math.sin(3.5*a+seed));
 const fold1=gauss(f1/.079)-.72*gauss((f1-.058)/.045);
 const f2=a-(.30+.28*Math.sin(2.7*v+seed));
 const fold2=(gauss(f2/.17)-.66*gauss((f2+.16)/.115))*gauss((z-.025)/.27);
 const f3=z-(.10-.17*a+.042*Math.sin(a*5+seed));
 const fold3=(gauss(f3/.078)-.47*gauss((f3+.075)/.055))*gauss((a+.48)/.45);
 const f4=z-(-.30-.14*a+.038*Math.sin(a*7+seed));
 const fold4=(gauss(f4/.045)-.60*gauss((f4-.046)/.037))*gauss((a-.12)/.84);
 const gathered=(.013*Math.sin(16*v+seed+2.5*a)+.007*Math.sin(32*v-3*a+seed))*edge;
 const loft=.049+.019*shoulder+.050*fold1+.041*fold2+.033*fold3+.018*fold4-.035*contact+gathered;
 const old=existingDuvetMeshHeight(x,z);
 const top=old+.004+transition*(loft-.004);
 const thickness=.014+transition*(.023+.021*(1-edge));
 return {top,bottom:top-thickness};
}
function indexed(p:number[],uv:number[],ix:number[]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;}
/** Continuous sewn two-panel quilt: same monotonic XZ coordinates on both layers,
 * full positive separation, stitched edge wall, no coincident surface triangles. */
export function makeTailoredQuilt(id:string){
 const nx=72,nz=80,p:number[]=[],uv:number[]=[],ix:number[]=[],seams=new Map<number,number>();
 for(const sign of [1,-1]){const side:number[]=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const key=j*(nx+1)+i,u=i/nx,v=j/nz,a=2*u-1,z=-.43+1.35*v,edge=i===0||i===nx||j===0||j===nz;
   if(sign<0&&edge){side.push(seams.get(key)!);continue;}
   const x=a*.68-.004*Math.sign(a)*Math.pow(Math.abs(a),7)*(1-smooth((z-.18)/.14))*(.5+.5*Math.sin(21*v+(id==='g13_bed1'?.7:2.2)));
   const h=quiltSurface(x,z,id);
   // Shared sewn edge eliminates the separate vertical ribbon/wall that read
   // as a thick dark outline. Loft eases into the seam; the top eases down
   // a few mm only in the exposed region, never upwards into locked runner.
   const edgeDistance=Math.min((1-Math.abs(a))*.68,v*1.35,(1-v)*1.35);
   const eased=Math.sqrt(clamp(edgeDistance/.034));
   const exposed=1-smooth((z-(runnerHead(x,id)-.14))/.12);
   const high=h.top-.009*(1-eased)*exposed;
   const y=sign>0?high:high-(h.top-h.bottom)*eased;
   const n=p.length/3;p.push(x,y,z);uv.push((a*.68+.68)/tileU,(z+.43)/tileV);side.push(n);if(edge)seams.set(key,n);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=side[j*(nx+1)+i],b=side[j*(nx+1)+i+1],c=side[(j+1)*(nx+1)+i],d=side[(j+1)*(nx+1)+i+1];const flip=(i===0&&j===0)||(i===nx-1&&j===nz-1);const tri=flip?[a,c,d,a,d,b]:[a,c,b,b,c,d];if(sign>0)ix.push(...tri);else for(let k=0;k<6;k+=3)ix.push(tri[k],tri[k+2],tri[k+1]);}
 }
 return indexed(p,uv,ix);
}
/** Pillowcase construction: curved seam perimeter, asymmetric stuffing, localized
 * thumb/gather compression, separate face lofts joined exactly at perimeter. */
export function makeTailoredPillow(w:number,h:number,d:number,seed:number){
 const nx=28,nz=20,p:number[]=[],uv:number[]=[],ix:number[]=[],seams=new Map<number,number>();
 for(const sign of [1,-1]){const side:number[]=[];
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const k=j*(nx+1)+i,u=2*i/nx-1,v=2*j/nz-1,edge=i===0||i===nx||j===0||j===nz;
   if(sign<0&&edge){side.push(seams.get(k)!);continue;}
   // Corners remain recognizable but softly tapered, not a moulded cuboid.
   const x=w*.5*u*(1-.065*Math.pow(v,8))+.015*w*Math.sin(3*v+seed)*(1-u*u),z=d*.5*v*(1-.058*Math.pow(u,8))+.016*d*Math.sin(4*u+seed)*(1-v*v);
   const core=Math.max(0,(1-u*u)*(1-v*v)), loft=Math.pow(core,.29);
   const press=.32*gauss((u+.26+.12*Math.sin(v*3+seed))/.23)*gauss((v+.1)/.61)+.19*gauss((v-.36-.22*u)/.12)*gauss((u-.48)/.43)+.13*gauss((Math.abs(u)-.82)/.13)*gauss((Math.abs(v)-.68)/.24);
   const wrinkle=.15*Math.sin(12*u+8*v+seed)*gauss((Math.abs(v)-.72)/.23)*gauss((u-.30)/.65)+.07*Math.sin(23*v-4*u+seed)*gauss((Math.abs(u)-.75)/.24);
   const seam=.023*h*Math.sin(2.6*u+4.1*v+seed)*(1-.5*core);
   const y=seam+sign*h*.5*loft*(1+.15*Math.sin(2*u+1.4*v+seed)-press+wrinkle)*(sign>0?1:.77);
   const n=p.length/3;p.push(x,y,z);uv.push((u+1)*.5*w/tileU,(v+1)*.5*d/tileV);side.push(n);if(edge)seams.set(k,n);
  }
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=side[j*(nx+1)+i],b=side[j*(nx+1)+i+1],c=side[(j+1)*(nx+1)+i],d=side[(j+1)*(nx+1)+i+1];const flip=(i===0&&j===0)||(i===nx-1&&j===nz-1);const tri=flip?[a,c,d,a,d,b]:[a,c,b,b,c,d];if(sign>0)ix.push(...tri);else for(let k=0;k<6;k+=3)ix.push(tri[k],tri[k+2],tri[k+1]);}
 }
 return indexed(p,uv,ix);
}
/** Tilt and settle against lower surface; independent pose seeds avoid paired clones.
 * Contact is sampled against the authored mattress/quilt, not real surveyed linen. */
export function fitTailoredPillow(id:string,w:number,h:number,d:number,seed:number,x:number,z:number,rx:number,ry:number,rz:number,rear=false){
 const g=makeTailoredPillow(w,h,d,seed);g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz)));g.translate(x,0,z);
 const a=g.getAttribute('position');let y=-Infinity;
 for(let i=0;i<a.count;i++){const xx=a.getX(i),zz=a.getZ(i),support=zz>=-.43?quiltSurface(xx,zz,id).top:.558;y=Math.max(y,support-a.getY(i));}
 // Lower rear tilted edge nestles into bedding/headboard contact; avoid rigid hover.
 g.translate(0,y+(rear?-.006:.001),0);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function buildTailoredBedding(id:string){
 const seed=id==='g13_bed1'?1.1:3.4;
 const quilt=makeTailoredQuilt(id);
 const white=[fitTailoredPillow(id,.51,.15,.34,seed,-.29,-.654,1.06,-.035,-.04,true),fitTailoredPillow(id,.50,.16,.33,seed+1.8,.29,-.655,1.13,.07,.03,true),fitTailoredPillow(id,.49,.125,.30,seed+3.1,-.285,-.43,.18,.055,-.035),fitTailoredPillow(id,.48,.125,.30,seed+4.6,.28,-.425,.26,-.11,.04),fitTailoredPillow(id,.35,.115,.25,seed+6,-.18,-.225,.10,.20,-.045)];
 const navy=fitTailoredPillow(id,.35,.105,.25,seed+7.6,.205,-.208,.16,-.17,.035);
 // Preserve surface normals through merge; one draw for white, one for navy.
 const cotton=mergeGeometries([quilt,...white],false);for(const g of [quilt,...white])g.dispose();if(!cotton){navy.dispose();return null;}cotton.computeBoundingBox();cotton.computeBoundingSphere();return{cotton,navy};
}
/** Small source-owned fine woven normal. Not photographed textile; 270 mm/128px
 * tile approximates fine cotton fibres, mipmapped and low-amplitude. */
export function makeCottonNormal(){
 const n=128,data=new Uint8Array(n*n*4);const height=(x:number,y:number)=>.055*Math.cos(x*Math.PI/2)+.049*Math.cos(y*Math.PI/2)+.026*Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2)+.012*Math.sin(2*Math.PI*(x*7+y*11)/n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const nx=height(x-1,y)-height(x+1,y),ny=height(x,y-1)-height(x,y+1),l=Math.hypot(nx,ny,1),i=4*(y*n+x);data[i]=Math.round(127.5*(1+nx/l));data[i+1]=Math.round(127.5*(1+ny/l));data[i+2]=Math.round(127.5*(1+1/l));data[i+3]=255;}
 const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;t.name='Source-authored cotton weave normal';return t;
}



export const TAILORED_FABRIC={diffuse:'/review-g13-tailored-bedding/cotton-diffuse-512.webp',normal:'/review-g13-tailored-bedding/cotton-normal-512.webp',roughness:'/review-g13-tailored-bedding/cotton-roughness-512.webp'} as const;
export type TailoredFabricRole=keyof typeof TAILORED_FABRIC;
export type TailoredFabricMaps=Record<TailoredFabricRole,T.Texture>;
export function configureTailoredFabric(t:T.Texture,role:TailoredFabricRole,maxAniso:number){
 t.colorSpace=role==='diffuse'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=true;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=Math.max(1,Math.min(8,maxAniso));return t;
}
export function validTailoredFabric(m:TailoredFabricMaps){return Object.entries(TAILORED_FABRIC).every(([role])=>{const t=m[role as TailoredFabricRole],i=t?.image as {width?:number;height?:number}|undefined;return t instanceof T.Texture&&i?.width===512&&i?.height===513&&t.colorSpace===(role==='diffuse'?T.SRGBColorSpace:T.NoColorSpace);});}
export function createTailoredFabricCache(load:(role:TailoredFabricRole,ready:(t:T.Texture)=>void,failed:()=>void)=>void,disposed:()=>boolean){
 const roles=Object.keys(TAILORED_FABRIC) as TailoredFabricRole[],maps={} as TailoredFabricMaps,subscribers:((m:TailoredFabricMaps)=>void)[]=[];let started=false,failed=false,complete=false;
 const fail=()=>{failed=true;subscribers.length=0;};
 return{subscribe(ready:(m:TailoredFabricMaps)=>void){if(disposed()||failed)return;if(complete){ready(maps);return;}subscribers.push(ready);if(started)return;started=true;for(const role of roles)load(role,t=>{if(disposed()||failed||complete)return;maps[role]=t;if(roles.every(k=>maps[k])){if(!validTailoredFabric(maps)){fail();return;}complete=true;for(const cb of subscribers.splice(0))cb(maps);}},fail);}};
}
export function neutralTailoredMap(srgb:boolean){const t=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.needsUpdate=true;return t;}

