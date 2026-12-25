import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { existingDuvetMeshHeight } from './g13BedroomSoftReview';

const exact=(q:string,k:string,v:string)=>{const a=new URLSearchParams(q).getAll(k);return a.length===1&&a[0]===v&&q.replace(/^\?/,'').split('&').includes(`${k}=${v}`);};
export function g13TailoredBeddingRequested(search:string,preset:string){return /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset)&&exact(search,'space','lowergf')&&exact(search,'unit','g13')&&exact(search,'preset',preset)&&exact(search,'g13TailoredBeddingReview','1');}
export const useG13TailoredBedding=(id:string,enabled:boolean)=>enabled&&(id==='g13_bed1'||id==='g13_bed2');
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=(x:number)=>{x=clamp(x);return x*x*(3-2*x);};
const gauss=(x:number)=>Math.exp(-x*x);
const tile=.062;
export const runnerHead=(x:number,id:string)=>{const u=clamp((x/.6825+1)/2);return .39+.046*Math.sin(2*Math.PI*u+(id==='g13_bed1'?1.2:2.8))+.013*Math.cos(5*Math.PI*u);};
/** Source-authored tailored form; not an actual cloth-solver result. Directional
 * depressions radiate from discrete pillow contact and gathered drape points. */
export function quiltSurface(x:number,z:number,id:string){
 const a=x/.68, v=(z+.43)/1.35, seed=id==='g13_bed1'?.72:2.1;
 const transition=1-smooth((z-(runnerHead(x,id)-.14))/.12);
 const shoulder=gauss((z+.265)/.14);
 const edge=smooth((Math.abs(a)-.77)/.23);
 const contact=(gauss((x+.20)/.16)*gauss((z+.205)/.12)+gauss((x-.22)/.17)*gauss((z+.18)/.12));
 const fold1=gauss((z-(-.10+.21*a+.035*Math.sin(4*a+seed)))/.065)-.63*gauss((z-(-.055+.21*a))/.039);
 const fold2=gauss((a-(.30+.27*Math.sin(2.7*v+seed)))/.105)*gauss((z-.045)/.30)-.65*gauss((a-(.17+.25*Math.sin(2.7*v+seed)))/.07)*gauss((z-.02)/.30);
 const fold3=gauss((z-(.10-.16*a+.03*Math.sin(a*6+seed)))/.06)*gauss((a+.48)/.39);
 const gathered=(.012*Math.sin(19*v+seed+3*a)+.007*Math.sin(43*v-4*a+seed))*edge;
 const loft=.035+.013*shoulder+.034*fold1+.027*fold2+.025*fold3-.023*contact+gathered;
 const old=existingDuvetMeshHeight(x,z);
 // The locked runner was authored 12 mm above old support. Preserve the whole
 // curved join and beneath-runner volume by blending to the old exact surface +6 mm.
 const top=old+.006+transition*(loft-.006);
 const thickness=.012+transition*(.018+.019*(1-edge));
 return {top,bottom:top-thickness};
}
function indexed(p:number[],uv:number[],ix:number[]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;}
/** Continuous sewn two-panel quilt: same monotonic XZ coordinates on both layers,
 * full positive separation, stitched edge wall, no coincident surface triangles. */
export function makeTailoredQuilt(id:string){
 const nx=36,nz=40,p:number[]=[],uv:number[]=[],ix:number[]=[],n=(nx+1)*(nz+1);
 for(const top of [false,true])for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/nz,a=2*u-1,z=-.43+1.35*v;
  const x=a*.68-.007*Math.sign(a)*Math.pow(Math.abs(a),7)*(1-smooth((z-.18)/.14))*(.5+.5*Math.sin(29*v+(id==='g13_bed1'?.7:2.2)));
  const h=quiltSurface(x,z,id);p.push(x,top?h.top:h.bottom,z);uv.push((a*.68+.68)/tile,(z+.43)/tile);
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;ix.push(a,b,c,b,d,c,a+n,c+n,b+n,b+n,c+n,d+n);}
 const ring:number[]=[];for(let i=0;i<=nx;i++)ring.push(i);for(let j=1;j<=nz;j++)ring.push(j*(nx+1)+nx);for(let i=nx-1;i>=0;i--)ring.push(nz*(nx+1)+i);for(let j=nz-1;j>0;j--)ring.push(j*(nx+1));
 for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];ix.push(a,b+n,b,a,a+n,b+n);}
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
   const x=w*.5*u*(1-.17*Math.pow(v,6))+.022*w*Math.sin(3*v+seed)*(1-u*u),z=d*.5*v*(1-.14*Math.pow(u,6))+.025*d*Math.sin(4*u+seed)*(1-v*v);
   const core=Math.max(0,(1-u*u)*(1-v*v)), loft=Math.pow(core,.40);
   const press=.20*gauss((u+.26+.12*Math.sin(v*3+seed))/.23)*gauss((v+.1)/.61)+.13*gauss((v-.36-.22*u)/.10)*gauss((u-.48)/.43);
   const wrinkle=.11*Math.sin(15*u+7*v+seed)*gauss((Math.abs(v)-.70)/.23)*gauss((u-.30)/.65);
   const seam=.023*h*Math.sin(2.6*u+4.1*v+seed)*(1-.5*core);
   const y=seam+sign*h*.5*loft*(1+.15*Math.sin(2*u+1.4*v+seed)-press+wrinkle)*(sign>0?1:.77);
   const n=p.length/3;p.push(x,y,z);uv.push((u+1)*.5*w/tile,(v+1)*.5*d/tile);side.push(n);if(edge)seams.set(k,n);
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
 const white=[fitTailoredPillow(id,.51,.15,.34,seed,-.29,-.654,1.06,-.035,-.04,true),fitTailoredPillow(id,.50,.16,.33,seed+1.8,.29,-.655,1.13,.07,.03,true),fitTailoredPillow(id,.49,.145,.30,seed+3.1,-.285,-.43,.18,.055,-.035),fitTailoredPillow(id,.48,.135,.30,seed+4.6,.28,-.425,.26,-.11,.04),fitTailoredPillow(id,.35,.14,.235,seed+6,-.18,-.225,.10,.20,-.045)];
 const navy=fitTailoredPillow(id,.34,.155,.225,seed+7.6,.205,-.208,.16,-.17,.035);
 // Preserve surface normals through merge; one draw for white, one for navy.
 const cotton=mergeGeometries([quilt,...white],false);for(const g of [quilt,...white])g.dispose();if(!cotton){navy.dispose();return null;}cotton.computeBoundingBox();cotton.computeBoundingSphere();return{cotton,navy};
}
/** Small source-owned fine woven normal. Not photographed textile; 62 mm/128px
 * tile approximates fine cotton fibres, mipmapped and low-amplitude. */
export function makeCottonNormal(){
 const n=128,data=new Uint8Array(n*n*4);const height=(x:number,y:number)=>.055*Math.cos(x*Math.PI/2)+.049*Math.cos(y*Math.PI/2)+.026*Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2)+.012*Math.sin(2*Math.PI*(x*7+y*11)/n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const nx=height(x-1,y)-height(x+1,y),ny=height(x,y-1)-height(x,y+1),l=Math.hypot(nx,ny,1),i=4*(y*n+x);data[i]=Math.round(127.5*(1+nx/l));data[i+1]=Math.round(127.5*(1+ny/l));data[i+2]=Math.round(127.5*(1+1/l));data[i+3]=255;}
 const t=new T.DataTexture(data,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;t.name='Source-authored cotton weave normal';return t;
}


