import * as THREE from 'three';

/** Separate opt-in, G13 bedrooms only. The initial G13 style and fitted donor
 * remain selectable by removing this flag (no texture or physics runtime). */
export function g13BedroomSoftRequested(search: string, preset: string): boolean {
  const values = new URLSearchParams(search).getAll('g13BedroomSoftReview');
  const style = new URLSearchParams(search).getAll('g13BedroomStyleReview');
  const raw = search.replace(/^\?/, '').split('&');
  return /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset) &&
    style.length === 1 && style[0] === '1' && raw.includes('g13BedroomStyleReview=1') &&
    values.length === 1 && values[0] === '1' && raw.includes('g13BedroomSoftReview=1');
}
export const useG13BedroomSoft = (id:string,enabled:boolean) => enabled && (id==='g13_bed1'||id==='g13_bed2');

/** Closed lofted pillow, joined at pinched rounded perimeter. Top/bottom swell
 * naturally from a seam, with asymmetric stuffing and compression dimples.
 * Original parametric geometry; does not claim a physically simulated result. */
export function loftPillow(w:number,h:number,d:number,seed:number) {
  const nx=34,nz=24, positions:number[]=[], UV:number[]=[], indices:number[]=[];
  const seams=new Map<number,number>();
  for(const sign of [1,-1]){
    const side:number[]=[];
    for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
      const key=j*(nx+1)+i,u=2*i/nx-1,v=2*j/nz-1;
      const edge=i===0||i===nx||j===0||j===nz;
      if(sign<0&&edge){side.push(seams.get(key)!);continue;}
      const x=u*w*.5*(1-.16*Math.pow(v,8))+.012*w*Math.sin(v*3+seed)*(1-u*u);
      const z=v*d*.5*(1-.16*Math.pow(u,8))+.013*d*Math.sin(u*4+seed)*(1-v*v);
      const loft=Math.pow(Math.max(0,(1-u*u)*(1-v*v)),.34);
      const asym=1+.14*Math.sin(1.7*u+2.2*v+seed)+.08*Math.sin(5*u-3*v+seed);
      const crease=.08*Math.exp(-Math.pow((u+.3+.13*Math.sin(v*3+seed))/.12,2))*(.4+.6*Math.abs(v));
      const y=sign*h*.5*loft*(asym-crease)+h*.035*Math.sin(u*4+v*5+seed)*(1-u*u)*(1-v*v);
      const n=positions.length/3;positions.push(x,y,z);UV.push((i/nx)*w/G13_TEDDY_TILE_M[0],(j/nz)*d/G13_TEDDY_TILE_M[1]);side.push(n);if(edge)seams.set(key,n);
    }
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const a=side[j*(nx+1)+i],b=side[j*(nx+1)+i+1],c=side[(j+1)*(nx+1)+i],d=side[(j+1)*(nx+1)+i+1];
      // Cornermost grid cell has one all-boundary triangle duplicated on the
      // lower layer; use the diagonal joining interior vertex to corner.
      const corner=(i===0||i===nx-1)&&(j===0||j===nz-1);
      const flip=corner&&((i===0&&j===0)||(i===nx-1&&j===nz-1));
      const tri=flip?[a,c,d,a,d,b]:[a,c,b,b,c,d];
      if(sign>0)indices.push(...tri);else for(let k=0;k<tri.length;k+=3)indices.push(tri[k],tri[k+2],tri[k+1]);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(UV,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();return g;
}

const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));

/** Tiny deterministic bump texture for original fluffy pile visual cue. The
 * actual macro loft comes from geometry; no external texture/media requests. */
export function makeBeddingPileNormal(){
 const size=64, data=new Uint8Array(size*size*4);
 const h=(x:number,y:number)=>.27*Math.sin(x*2.1+y*.72)+.21*Math.cos(y*1.82-x*.6)+.13*Math.sin(x*3.4-y*2.9);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const n=new THREE.Vector3((h(x-1,y)-h(x+1,y))*.37,(h(x,y-1)-h(x,y+1))*.37,1).normalize(),i=4*(y*size+x);
   data[i]=Math.round((n.x*.5+.5)*255);data[i+1]=Math.round((n.y*.5+.5)*255);data[i+2]=Math.round((n.z*.5+.5)*255);data[i+3]=255;
 }
 const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(12,12);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}

/** Both bedrooms keep their exact earlier white duvet and existing pillow shapes.
 * Reconstruct only its prior procedural lower surface interpolation to keep a
 * new fluffy runner above it. This is our own prior source, not external art. */
export function existingDuvetMeshHeight(x:number,z:number){
 const nx=36,nz=40,w=.68,z0=-.43,z1=.92;
 const height=(u:number,v:number)=>{const a=2*u-1,edge=clamp((Math.abs(a)-.82)/.18),foot=clamp((v-.92)/.08);return .578+.013*(.60*Math.sin(a*13+.9*Math.sin(v*7))+.40*Math.cos(v*17+a*4))*(.35+.65*Math.abs(a))-Math.max(.125*edge*edge,.13*foot*foot);};
 const gx=clamp((x+w)/(2*w))*nx,gz=clamp((z-z0)/(z1-z0))*nz;
 const i=Math.min(nx-1,Math.floor(gx)),j=Math.min(nz-1,Math.floor(gz)),u=gx-i,v=gz-j;
 const a=height(i/nx,j/nz),b=height((i+1)/nx,j/nz),c=height(i/nx,(j+1)/nz),d=height((i+1)/nx,(j+1)/nz);
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
}
/** Closed plush throw: top and underside have shared XZ sampling with positive
 * separation from the lower duvet, joined by a softly uneven edge wall. */
export function makeFluffyFootRunner(seed=1){
 const nx=64,nz=48,p:number[]=[],uv:number[]=[],idx:number[]=[];
 const total=(nx+1)*(nz+1);
 for(const layer of [0,1])for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const u=i/nx,v=j/nz,x=(2*u-1)*.6825,head=.39+.046*Math.sin(2*Math.PI*u+seed)+.013*Math.cos(5*Math.PI*u),z=head+(.925-head)*v;
  const h=existingDuvetMeshHeight(x,z),loft=.024+.013*(.5+.5*Math.sin(23*u+8*v+seed))+.004*Math.cos(31*u-19*v+seed);
  const y=h+.012+(layer?loft:0);p.push(x,y,z);uv.push((x+0.6825)/G13_TEDDY_TILE_M[0]+layer*.025,(z-.28)/G13_TEDDY_TILE_M[1]+layer*.025);
 }
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;
  idx.push(a,b,c,b,d,c,a+total,c+total,b+total,b+total,c+total,d+total);
 }
 // The top and underside form a closed quilt volume. Four edges are stitched
 // by quads, leaving no coplanar runner/duvet edge and no open floating rim.
 const ring:number[]=[];
 for(let i=0;i<=nx;i++)ring.push(i);
 for(let j=1;j<=nz;j++)ring.push(j*(nx+1)+nx);
 for(let i=nx-1;i>=0;i--)ring.push(nz*(nx+1)+i);
 for(let j=nz-1;j>0;j--)ring.push(j*(nx+1));
 for(let k=0;k<ring.length;k++){const a=ring[k],b=ring[(k+1)%ring.length];idx.push(a,b,b+total,a,b+total,a+total);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();return g;
}

/** Official Curly Teddy Natural scanned fabric, 335.804 x 330.900 mm. */
export const G13_TEDDY_TILE_M=[.335804452696631,.33090004324913025] as const;
export const G13_TEDDY_MAPS={
 diffuse:'/review-g13-bedroom-soft/curly_teddy_natural_diff_1k.jpg',
 normal:'/review-g13-bedroom-soft/curly_teddy_natural_nor_gl_1k.jpg',
 roughness:'/review-g13-bedroom-soft/curly_teddy_natural_rough_1k.jpg',
} as const;
export type TeddyRole=keyof typeof G13_TEDDY_MAPS;
export type TeddyMaps=Record<TeddyRole,THREE.Texture>;
export function configureTeddyMap(t:THREE.Texture,role:TeddyRole,aniso:number){
 t.colorSpace=role==='diffuse'?THREE.SRGBColorSpace:THREE.NoColorSpace;
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,1);t.anisotropy=Math.max(1,Math.min(8,aniso));t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
}
export function validTeddyMaps(m:TeddyMaps){return Object.values(m).length===3&&[m.diffuse,m.normal,m.roughness].every(t=>{const i=t?.image as {width?:number,height?:number}|undefined;return i?.width===1024&&i.height===1009;});}
/** Shared lazy cache for both G13 throws. Never apply partial maps, never
 * retry a bad batch, and do not allocate or mutate the original bed materials. */
export function createTeddyCache(load:(role:TeddyRole,ready:(t:THREE.Texture)=>void,fail:()=>void)=>void,isDisposed:()=>boolean){
 const maps={} as TeddyMaps;let started=false,failed=false,done=false;const callbacks:Array<(m:TeddyMaps)=>void>=[];
 const fail=()=>{failed=true;callbacks.length=0;};
 return {subscribe(cb:(m:TeddyMaps)=>void){
   if(failed||isDisposed())return;if(done){cb(maps);return;}callbacks.push(cb);if(started)return;started=true;
   for(const role of Object.keys(G13_TEDDY_MAPS) as TeddyRole[]){
     if(failed)break;load(role,t=>{if(failed||done||isDisposed())return;maps[role]=t;
       if(Object.keys(maps).length===3){if(!validTeddyMaps(maps)){fail();return;}done=true;for(const f of callbacks.splice(0))f(maps);}
     },fail);
   }
 }};
}
