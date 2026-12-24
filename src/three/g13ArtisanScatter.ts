import * as THREE from 'three';
import { G13_ARTISAN_PILLOWS } from './g13ArtisanScatterData';
import { g13SculptedSofaRequested } from './g13SoftSofa';
import { G13_LINEN_TILE_M } from './g13ScannedLinen';

/** Additional strict opt-in; the exact existing sculpted sofa is the rollback. */
export function g13ArtisanScatterRequested(search:string,preset:string){
  const q=new URLSearchParams(search),raw=search.replace(/^\?/,'').split('&');
  return g13SculptedSofaRequested(search,preset)&&q.getAll('preset').length===1&&q.get('preset')===preset&&raw.includes('preset='+preset)&&
    q.getAll('g13ArtisanScatterReview').length===1&&q.get('g13ArtisanScatterReview')==='1'&&raw.includes('g13ArtisanScatterReview=1');
}
export const isG13ArtisanScatterVisual=(o:THREE.Object3D)=>o.userData.g13ArtisanScatterVisual===true;

/** Independently authored CC0 pillows, with measured G.13 seat/back contact
 * offsets in the existing content coordinates. These are visual model fits,
 * not surveyed furniture dimensions. Preserve the previous ray surfaces. */
export const G13_ARTISAN_SCATTER_FIT={
  L:{asset:'pillow_01',scale:.48,position:[-.68,.535774100,-.090835497]},
  R:{asset:'pillow_03',scale:.43,position:[.68,.541353471,-.094868418]},
} as const;
type ScatterSide=keyof typeof G13_ARTISAN_SCATTER_FIT;
function decodeI16(encoded:string,count:number,signed:boolean){
  const raw=atob(encoded);if(raw.length!==count*2)return null;
  const out=new Float32Array(count);
  for(let i=0;i<count;i++){const q=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);out[i]=signed&&q>=32768?q-65536:q;}
  return out;
}
/** Decode only on opt-in: original triangle/UV topology, rigidly aligned and
 * quantized portable source arrays, no texture request or GLB dependency. */
export function makeG13ArtisanScatterGeometry(side:ScatterSide){
  const d=G13_ARTISAN_PILLOWS[G13_ARTISAN_SCATTER_FIT[side].asset],p=decodeI16(d.position,d.vertices*3,true),n=decodeI16(d.normal,d.vertices*3,true),u=decodeI16(d.uv,d.vertices*2,false),i=decodeI16(d.index,d.indices,false);
  if(!p||!n||!u||!i||i.some(x=>x>=d.vertices))return null;
  for(let k=0;k<p.length;k++)p[k]*=.00001;
  for(let k=0;k<n.length;k+=3){const length=Math.hypot(n[k],n[k+1],n[k+2]);if(length<1)return null;n[k]/=length;n[k+1]/=length;n[k+2]/=length;}
  for(let k=0;k<u.length;k++)u[k]/=65535;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(n,3));g.setAttribute('uv',new THREE.BufferAttribute(u,2));g.setIndex(new THREE.BufferAttribute(Uint16Array.from(i),1));g.computeBoundingBox();g.computeBoundingSphere();return g;
}
/** Preserve the artist's UV island topology; global metric repeat scale is
 * area calibrated on the fitted (including nonuniform parent fit) surface.
 * The source pillow atlas has no degenerate UV triangles. */
function metricUv(mesh:THREE.Mesh){
  const g=mesh.geometry,p=g.getAttribute('position'),uv=g.getAttribute('uv'),idx=g.index;
  if(!idx)return false;
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),ab=new THREE.Vector3(),ac=new THREE.Vector3();let surface=0,uvArea=0;
  mesh.updateWorldMatrix(true,false);
  for(let k=0;k<idx.count;k+=3){const i=idx.getX(k),j=idx.getX(k+1),l=idx.getX(k+2);
    a.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);b.fromBufferAttribute(p,j).applyMatrix4(mesh.matrixWorld);c.fromBufferAttribute(p,l).applyMatrix4(mesh.matrixWorld);
    const ar=ab.subVectors(b,a).cross(ac.subVectors(c,a)).length()*.5,ua=Math.abs((uv.getX(j)-uv.getX(i))*(uv.getY(l)-uv.getY(i))-(uv.getY(j)-uv.getY(i))*(uv.getX(l)-uv.getX(i)))*.5;
    if(ar<=1e-14||ua<=1e-12)return false;surface+=ar;uvArea+=ua;
  }
  const meters=Math.sqrt(surface/uvArea);if(!Number.isFinite(meters)||meters<=0)return false;
  const metric=new Float32Array(uv.count*2);for(let k=0;k<uv.count;k++){metric[2*k]=uv.getX(k)*meters/G13_LINEN_TILE_M[0];metric[2*k+1]=uv.getY(k)*meters/G13_LINEN_TILE_M[1];}
  g.setAttribute('softMetricUv',new THREE.BufferAttribute(metric,2));mesh.userData.g13ArtisanMetricMeters=meters;return true;
}

/** Construct both visible artist cushions atomically. Conservative bounding
 * boxes must stay inside the old visible scatter bounds. No new interaction
 * ray surface or Walk collider: the named old meshes remain exactly as-is
 * (the caller only hides their materials). */
export function prepareG13ArtisanScatters(content:THREE.Group){
  const created:Array<{old:THREE.Mesh;visual:THREE.Mesh}>=[];
  const fail=()=>{for(const x of created){content.remove(x.visual);x.visual.geometry.dispose();}return null;};
  for(const side of ['L','R'] as const){
    const old=content.getObjectByName('SoftVisual_Sofa_Scatter_'+side);if(!(old instanceof THREE.Mesh))return fail();
    const geometry=makeG13ArtisanScatterGeometry(side);if(!geometry)return fail();
    const fit=G13_ARTISAN_SCATTER_FIT[side],visual=new THREE.Mesh(geometry,old.material);visual.name='ArtisanVisual_Sofa_Scatter_'+side;
    visual.position.fromArray(fit.position);visual.quaternion.copy(old.quaternion);visual.scale.setScalar(fit.scale);visual.castShadow=visual.receiveShadow=true;visual.userData.g13ArtisanScatterVisual=true;
    created.push({old,visual});content.add(visual);content.updateMatrixWorld(true);
    const box=new THREE.Box3().setFromObject(visual),oldBox=new THREE.Box3().setFromObject(old);
    if(!oldBox.clone().expandByScalar(.0001).containsBox(box)||!metricUv(visual))return fail();
  }
  return created;
}
