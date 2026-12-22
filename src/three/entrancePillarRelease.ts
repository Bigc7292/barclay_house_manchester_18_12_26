import * as T from 'three';
import {GLTFLoader, type GLTF} from 'three/addons/loaders/GLTFLoader.js';
import { noExteriorLoadMark, type ExteriorLoadMark } from './exteriorLoadProfile';
import spec from './entrancePillarRelease.json';

export function filteredPillarIndices(source:ArrayLike<number>) {
  if(source.length!==spec.triangles*3) throw Error('Entrance source index count mismatch');
  const out=new Uint32Array((spec.triangles-spec.removed)*3);
  let k=0;
  for(let t=0;t<spec.triangles;t++){
    if(spec.ranges.some(([a,b])=>t>=a&&t<b))continue;
    for(let c=0;c<3;c++){
      const v=source[t*3+c];
      if(!Number.isSafeInteger(v)||v<0||v>=spec.vertexCount)throw Error('Invalid pillar index');
      out[k++]=v;
    }
  }
  if(k!==out.length)throw Error('Entrance mask count mismatch');
  return out;
}
async function hash(bytes:ArrayBuffer){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
/** Fetch and verify independent overlay bytes; do not apply a mask until the core is verified. */
export async function prefetchEntrancePillar(signal:AbortSignal,mark:ExteriorLoadMark=noExteriorLoadMark){
  mark('entrance-fetch-start');
  const response=await fetch(spec.asset,{signal});
  if(!response.ok)throw Error('Entrance asset unavailable');
  const bytes=await response.arrayBuffer();
  mark('entrance-bytes');
  if(bytes.byteLength!==spec.bytes || await hash(bytes)!==spec.sha256)throw Error('Entrance asset hash mismatch');
  mark('entrance-sha');
  signal.throwIfAborted();
  return bytes;
}
/** Call only after canonical source and AO have passed their original hash and layout verification.
 * A failed overlay load, parse, hash or mask leaves the original source intact. */
export async function applyEntrancePillarRelease(gltf:GLTF,signal:AbortSignal,dispose:(root:T.Object3D)=>void,mark:ExteriorLoadMark=noExteriorLoadMark,prepared?:ReturnType<typeof prefetchEntrancePillar>){
  let added:T.Group|undefined, clone:T.BufferGeometry|undefined;
  try{
    const matches:T.Mesh[]=[];
    gltf.scene.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      const a=gltf.parser.associations.get(o);
      if(a?.meshes===spec.mesh && a.primitives===spec.primitive)matches.push(o);
    });
    if(matches.length!==1)throw Error('Unexpected pillar source mesh');
    const mesh=matches[0], original=mesh.geometry, index=original.getIndex();
    if(!index||original.getAttribute('position')?.count!==spec.vertexCount||Array.isArray(mesh.material))throw Error('Unexpected pillar geometry');
    const bytes=await (prepared??prefetchEntrancePillar(signal,mark));
    signal.throwIfAborted();
    mark('entrance-parse-start');
    added=(await new GLTFLoader().parseAsync(bytes,'/release-milestone/')).scene;
    mark('entrance-parse-end');
    clone=original.clone();
    clone.setIndex(new T.BufferAttribute(filteredPillarIndices(index.array),1));clone.clearGroups();
    signal.throwIfAborted();
    // Commit only after all validation: source vertex order, attributes and verified AO preserved.
    mesh.geometry=clone;
    gltf.scene.add(added);
    mark('entrance-applied');
    return true;
  }catch(error){
    if(added)dispose(added);
    clone?.dispose();
    if(!signal.aborted)console.warn('Entrance V3 unavailable; original pillar geometry retained.',error);
    return false;
  }
}
