import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { existingDuvetMeshHeight, g13BedroomSoftRequested } from './g13BedroomSoftReview';

/** Geometry-only derivative: Messy Bed by thethieme, CC BY 4.0.
 * Source: https://sketchfab.com/3d-models/messy-bed-b49dc1778b0b430cabdbad327d6e2e0d
 * Extracted pillow/duvet surfaces; welded, reduced, seam repaired, fitted/reposed and rematerialized.
 * Public original and archive provenance in review docs. No original texture or other furniture data. */
export const G13_AUTHORED_BEDDING_URL='/review-g13-authored-bedding/messy-bed-white-geometry.bin';
export const G13_AUTHORED_BEDDING_SHA='0ccbae6dc9dc6465c02a8a4f8e6a75bce62a93fa7a9106109f185b1d3d179e11';
export type BeddingPart={positions:Float32Array;indices:Uint16Array};
export type AuthoredBeddingParts=readonly [BeddingPart,BeddingPart,BeddingPart];
const countPairs=[[8336,49995],[1678,10050],[1686,10101]] as const;
const exactFlag=(raw:string,key:string,value:string)=>{const a=new URLSearchParams(raw).getAll(key);return a.length===1&&a[0]===value&&raw.replace(/^\?/,'').split('&').includes(`${key}=${value}`);};
/** Canonical direct G13 scope. All six G13 presets accepted so one mounted unit can be walked. */
export function g13AuthoredBeddingRequested(search:string,preset:string){return /^g13_(overview|lounge|kitchen|bed1|bed2|bath)$/.test(preset)&&exactFlag(search,'space','lowergf')&&exactFlag(search,'unit','g13')&&exactFlag(search,'preset',preset)&&g13BedroomSoftRequested(search,preset)&&exactFlag(search,'g13AuthoredBeddingReview','1');}
export const useG13AuthoredBedding=(id:string,enabled:boolean)=>enabled&&(id==='g13_bed1'||id==='g13_bed2');
/** Expected little-endian geometry format BHD1: 3 records; vertex/index counts, then F32 xyz and U16 triangles. */
export function parseAuthoredBedding(ab:ArrayBuffer):AuthoredBeddingParts|null{
 if(ab.byteLength!==280724)return null;
 const data=new DataView(ab);if(data.getUint32(0,false)!==0x42484431||data.getUint32(4,true)!==3)return null;
 let o=8;const result:BeddingPart[]=[];
 for(const [v,i] of countPairs){if(data.getUint32(o,true)!==v||data.getUint32(o+4,true)!==i)return null;o+=8;const positions=new Float32Array(v*3);for(let k=0;k<positions.length;k++,o+=4){const x=data.getFloat32(o,true);if(!Number.isFinite(x)||Math.abs(x)>2)return null;positions[k]=x;}
  const indices=new Uint16Array(i);for(let k=0;k<i;k++,o+=2){const q=data.getUint16(o,true);if(q>=v)return null;indices[k]=q;}result.push({positions,indices});}
 return o===ab.byteLength?result as unknown as AuthoredBeddingParts:null;
}
const clamp=(v:number)=>Math.min(1,Math.max(0,v));const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const range=(p:Float32Array)=>{const b=new THREE.Box3();for(let i=0;i<p.length;i+=3)b.expandByPoint(new THREE.Vector3(p[i],p[i+1],p[i+2]));return b;};
/** Original existing runner head curve; new quilt reaches just beneath it without lifting the locked support. */
export function originalRunnerHead(x:number,id:string){const u=clamp((x/.6825+1)/2),seed=id==='g13_bed1'?1.2:2.8;return .39+.046*Math.sin(2*Math.PI*u+seed)+.013*Math.cos(5*Math.PI*u);}
/** Clip only the portion of donor duvet that would be hidden beyond the approved runner.
 * Reuse identical intersection vertices for adjoining triangles, not a per-face sawtooth. */
function clipDuvet(p:BeddingPart,maxZ:number){const positions:number[]=[],indices:number[]=[],remap=new Map<string,number>();const value=(i:number)=>new THREE.Vector3().fromArray(p.positions,i*3);const vertex=(p:THREE.Vector3,key:string)=>{let n=remap.get(key);if(n===undefined){n=positions.length/3;positions.push(p.x,p.y,p.z);remap.set(key,n);}return n;};
 for(let t=0;t<p.indices.length;t+=3){const old=[p.indices[t],p.indices[t+1],p.indices[t+2]],out:number[]=[];for(let k=0;k<3;k++){const a=old[k],b=old[(k+1)%3],va=value(a),vb=value(b),ia=va.z<=maxZ,ib=vb.z<=maxZ;if(ia)out.push(vertex(va,`v${a}`));if(ia!==ib){const q=va.clone().lerp(vb,(maxZ-va.z)/(vb.z-va.z));out.push(vertex(q,`e${Math.min(a,b)}:${Math.max(a,b)}`));}}
  for(let j=1;j+1<out.length;j++)if(new Set([out[0],out[j],out[j+1]]).size===3)indices.push(out[0],out[j],out[j+1]);}
 return {positions:Float32Array.from(positions),indices:Uint16Array.from(indices)};
}
function geometry(part:BeddingPart,uvPlane:'xz'|'xy'='xz'){
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(part.positions,3));const uv=new Float32Array(part.positions.length/3*2);for(let i=0;i<part.positions.length;i+=3){uv[i/3*2]=part.positions[i]/.29;uv[i/3*2+1]=part.positions[i+(uvPlane==='xz'?2:1)]/.29;}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(new THREE.BufferAttribute(part.indices,1));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
const keepout=(x:number,z:number,cx:number,cz:number,rx:number,rz:number)=>smooth((Math.hypot((x-cx)/rx,(z-cz)/rz)-.9)/.45);
/** Retain existing sheet/support exactly. Place only donated quilt surface above it.
 * Folded cloth terminates behind the approved runner; the transition crosses to
 * below the unmodified support inside the occluded overlap. Both approved accent
 * cushions keep their previous contact underlay, rather than being moved. */
export function fitAuthoredDuvet(part:BeddingPart,id:string){
 const maxZ=.50,clipped=clipDuvet(part,maxZ),b=range(clipped.positions),s=b.getSize(new THREE.Vector3()),c=b.getCenter(new THREE.Vector3());
 for(let k=0;k<clipped.positions.length;k+=3){const x=(clipped.positions[k]-c.x)*1.34/s.x,head=originalRunnerHead(x,id),v=clamp((clipped.positions[k+2]-b.min.z)/(maxZ-b.min.z)),z=-.43+v*(head+.06+.43),sourceY=clipped.positions[k+1],base=existingDuvetMeshHeight(x,z);
  // Native donor's high/low relief persists, rather than applying a new sinusoidal shape.
  const lift=.005+Math.max(0,sourceY-.52)*.55+Math.min(0,sourceY-.52)*.20;
  const accent1=keepout(x,z,-.19,-.21,.225,.155),accent2=keepout(x,z,.215,-.17,.22,.15);
  const front1=keepout(x,z,-.29,-.435,.27,.17),front2=keepout(x,z,.29,-.435,.27,.17);
  // Under-runner source white support stays intact; tuck the authored end below it.
  const runner=1-smooth((z-(head-.095))/.065),m=Math.min(accent1,accent2,front1,front2,runner);
  clipped.positions[k]=x;clipped.positions[k+1]=base-.005+(lift+.005)*m;clipped.positions[k+2]=z;
 }
 // A long decimated triangle may straddle the curved runner edge even if its
 // sampled vertices appear safe. Conservatively tuck whole incident triangles,
 // using a guard on the minimum head curve across each triangle's X interval.
 // The approved source under-sheet remains rendered without any modifications.
 const tuck=new Set<number>();for(let k=0;k<clipped.indices.length;k+=3){const ids=[clipped.indices[k],clipped.indices[k+1],clipped.indices[k+2]];
  const xs=ids.map(i=>clipped.positions[3*i]),zs=ids.map(i=>clipped.positions[3*i+2]),xmin=Math.min(...xs),xmax=Math.max(...xs);
  let edge=Infinity;for(let j=0;j<=8;j++)edge=Math.min(edge,originalRunnerHead(xmin+(xmax-xmin)*j/8,id));
  if(Math.max(...zs)>=edge-.006)for(const i of ids)tuck.add(i);
 }
 for(const i of tuck){const k=3*i,x=clipped.positions[k],z=clipped.positions[k+2];clipped.positions[k+1]=Math.min(clipped.positions[k+1],existingDuvetMeshHeight(x,z)-.012);}
 return geometry(clipped);
}
/** Donor pillows have photographed-style compression and tapered seam geometry.
 * Fit their independent rear and front poses against the original fitted bedding
 * surface, without altering existing frame, mattress or blue accent. */
function fitPillow(part:BeddingPart,side:number,rear:boolean){
 const p=Float32Array.from(part.positions),b=range(p),c=b.getCenter(new THREE.Vector3());const tilt=rear?-.97:.06;const co=Math.cos(tilt),si=Math.sin(tilt);
 for(let i=0;i<p.length;i+=3){const x=p[i]-c.x,y=p[i+1]-c.y,z=p[i+2]-c.z;p[i]=x;p[i+1]=y*co-z*si;p[i+2]=y*si+z*co;}
 const t=range(p),s=t.getSize(new THREE.Vector3()),m=t.getCenter(new THREE.Vector3()),w=rear?.51:.49,h=rear?.25:.128,d=rear?.235:.29,zc=rear?-.638:-.435;
 for(let i=0;i<p.length;i+=3){p[i]=(p[i]-m.x)*w/s.x+side*.29;p[i+1]=(p[i+1]-t.min.y)*h/s.y;p[i+2]=(p[i+2]-m.z)*d/s.z+zc;}
 let lift=-Infinity;for(let i=0;i<p.length;i+=3){const support=p[i+2]>=-.43?Math.max(.558,existingDuvetMeshHeight(p[i],p[i+2])):.558;lift=Math.max(lift,support-p[i+1]);}
 for(let i=1;i<p.length;i+=3)p[i]+=lift+.0015;
 return geometry({positions:p,indices:Uint16Array.from(part.indices)},rear?'xy':'xz');
}
export function buildAuthoredBedding(parts:AuthoredBeddingParts,id:string){const quilt=fitAuthoredDuvet(parts[0],id);const pillowPieces=[fitPillow(parts[1],-1,true),fitPillow(parts[2],1,true),fitPillow(parts[2],-1,false),fitPillow(parts[1],1,false)];const pillows=mergeGeometries(pillowPieces,false);for(const g of pillowPieces)g.dispose();if(!pillows){quilt.dispose();return null;}return {quilt,pillows};}
/** One shared request for both exact G13 beds. A failed load is never retried or applied partially. */
export function createAuthoredBeddingCache(load:()=>Promise<ArrayBuffer>,disposed:()=>boolean){let pending:Promise<AuthoredBeddingParts|null>|undefined;return{subscribe(onReady:(parts:AuthoredBeddingParts)=>void){if(disposed())return;pending??=load().then(parseAuthoredBedding,()=>null).catch(()=>null);void pending.then(parts=>{if(parts&&!disposed())onReady(parts);});}};}
