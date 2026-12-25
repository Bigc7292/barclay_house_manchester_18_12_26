import * as T from 'three';
/** Runtime ownership of the exact current GothicBed_01 source only. */
export type GothicPaddedId='g12_bed1'|'g12_bed2'|'g11_bed';
export type GothicPaddedUnit='g12'|'g11';
export const GOTHIC_SOURCE={vertices:17068,triangles:18745,positionFNV:3489000268,normalFNV:769158678,uvFNV:3671450802,indexFNV:907463663} as const;
export function gothicOwner(id:string,unit:GothicPaddedUnit|null):id is GothicPaddedId{return unit==='g12'?(id==='g12_bed1'||id==='g12_bed2'):unit==='g11'&&id==='g11_bed';}
const fnv=(a:ArrayLike<number>)=>{let h=2166136261;for(let i=0;i<a.length;i++)h=Math.imul(h^a[i],16777619)>>>0;return h;};
function floatBits(a:T.BufferAttribute|T.InterleavedBufferAttribute|undefined){if(!(a instanceof T.BufferAttribute)||!(a.array instanceof Float32Array)||a.normalized)return null;return new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length);}
export function isExactGothicSource(g:T.BufferGeometry){
 const p=floatBits(g.getAttribute('position')),n=floatBits(g.getAttribute('normal')),u=floatBits(g.getAttribute('uv')),ix=g.index;if(!p||!n||!u||!ix||p.length!==GOTHIC_SOURCE.vertices*3||n.length!==p.length||u.length!==GOTHIC_SOURCE.vertices*2||ix.count!==GOTHIC_SOURCE.triangles*3)return false;
 return fnv(p)===GOTHIC_SOURCE.positionFNV&&fnv(n)===GOTHIC_SOURCE.normalFNV&&fnv(u)===GOTHIC_SOURCE.uvFNV&&fnv(ix.array)===GOTHIC_SOURCE.indexFNV;
}
