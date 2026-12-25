import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export const PHYSICAL_BEDDING={g13_bed1:{path:'/review-g13-physical-bedding/g13_bed1-physical-bedding.bin',bytes:674328,sha:'818ebfa05e2df02aa2a94dc8481b73d44810d12522beaf4fb1effe8ea7e55460',counts:[[11522,69120],[7934,47544],[1621,9714]]},g13_bed2:{path:'/review-g13-physical-bedding/g13_bed2-physical-bedding.bin',bytes:674328,sha:'ed69221b9ae23f63f8360302456485cb9f4eb987baf9b1c12ed6162ef52b990a',counts:[[11522,69120],[7991,47886],[1564,9372]]}} as const;
export type PhysicalBedId=keyof typeof PHYSICAL_BEDDING;
type Part={positions:Float32Array;uv:Float32Array;indices:Uint16Array};
export type PhysicalBeddingParts=readonly [Part,Part,Part];
const exact=(q:string,k:string,v:string)=>{const a=new URLSearchParams(q).getAll(k);return a.length===1&&a[0]===v&&q.replace(/^\?/,'').split('&').includes(`${k}=${v}`);};
export function g13PhysicalBeddingRequested(search:string,preset:string){return !new URLSearchParams(search).has('g13PaddedBeddingReview')&&!new URLSearchParams(search).has('g13TailoredBeddingReview')&&(/^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset)||(preset==='lgf_all'&&exact(search,'walk','0')))&&exact(search,'space','lowergf')&&exact(search,'unit','g13')&&exact(search,'preset',preset)&&exact(search,'g13PhysicalBeddingReview','1');}
export const isPhysicalBedId=(id:string):id is PhysicalBedId=>id==='g13_bed1'||id==='g13_bed2';
/** Geometry-only baked gravity cloth and licensed donor pillows. No dynamic solver,
 * nested external references, missing source regions or whole-bed rescaling. */
export function parsePhysicalBedding(bytes:ArrayBuffer,id:PhysicalBedId):PhysicalBeddingParts|null{
 const spec=PHYSICAL_BEDDING[id];if(bytes.byteLength!==spec.bytes)return null;const data=new DataView(bytes);if(data.getUint32(0,false)!==0x42485043||data.getUint32(4,true)!==3)return null;let o=8;const parts:Part[]=[];
 for(const [v,i] of spec.counts){if(o+8>bytes.byteLength||data.getUint32(o,true)!==v||data.getUint32(o+4,true)!==i)return null;o+=8;if(o+v*20+i*2>bytes.byteLength)return null;
  const positions=new Float32Array(v*3),uv=new Float32Array(v*2),indices=new Uint16Array(i);
  for(let k=0;k<positions.length;k++,o+=4){const q=data.getFloat32(o,true);if(!Number.isFinite(q)||Math.abs(q)>2)return null;positions[k]=q;}
  for(let k=0;k<uv.length;k++,o+=4){const q=data.getFloat32(o,true);if(!Number.isFinite(q)||Math.abs(q)>20)return null;uv[k]=q;}
  for(let k=0;k<i;k++,o+=2){const q=data.getUint16(o,true);if(q>=v)return null;indices[k]=q;}parts.push({positions,uv,indices});
 }return o===bytes.byteLength?parts as unknown as PhysicalBeddingParts:null;
}
export async function verifiedPhysicalBytes(id:PhysicalBedId,signal:AbortSignal):Promise<ArrayBuffer>{const spec=PHYSICAL_BEDDING[id];const response=await fetch(spec.path,{signal});if(!response.ok)throw Error('Physical bedding response');const data=await response.arrayBuffer();if(data.byteLength!==spec.bytes)throw Error('Physical bedding length');const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');if(hash!==spec.sha)throw Error('Physical bedding SHA');return data;}
export function buildPhysicalBedding(parts:PhysicalBeddingParts){const gs=parts.map(p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(Float32Array.from(p.positions),3));g.setAttribute('uv',new T.BufferAttribute(Float32Array.from(p.uv),2));g.setIndex(new T.BufferAttribute(Uint16Array.from(p.indices),1));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;});const cotton=mergeGeometries(gs.slice(0,2),false);gs[0].dispose();gs[1].dispose();if(!cotton){gs[2].dispose();return null;}cotton.computeBoundingBox();cotton.computeBoundingSphere();return {cotton,navy:gs[2]};}
/** Load both exact G13 source packages, validate before applying either. Same scene
 * subscribers are retained only until terminal result; explicit abort on disposal. */
export function createPhysicalBeddingCache(load:(id:PhysicalBedId,signal:AbortSignal)=>Promise<ArrayBuffer>,disposed:()=>boolean){const c=new AbortController();let pending:Promise<Record<PhysicalBedId,PhysicalBeddingParts>|null>|undefined;return{subscribe(id:PhysicalBedId,onReady:(p:PhysicalBeddingParts)=>void){if(disposed()||c.signal.aborted)return;pending??=Promise.all((["g13_bed1","g13_bed2"] as const).map(async key=>parsePhysicalBedding(await load(key,c.signal),key))).then(([a,b])=>a&&b?{g13_bed1:a,g13_bed2:b}:null,()=>null);void pending.then(parts=>{if(parts&&!disposed()&&!c.signal.aborted)onReady(parts[id]);});},dispose(){c.abort();}};}

