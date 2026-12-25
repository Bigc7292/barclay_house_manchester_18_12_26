import {useCanonicalExterior} from '../utils/canonicalRoute';
import { fetchLockedBuildingAsset } from './buildingVerifiedCache';
import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

export type ReviewMask = {
  mesh: number; primitive: number; expectedTriangles: number; triangles: number[];
};
export type ReviewAsset = { url: string; sha256: string; bytes: number; };
export type ReviewManifest = {
  canonicalMasks: ReviewMask[];
  overlayMasks?: ReviewMask[];
  retainedOverlay: ReviewAsset | null;
  hideOverlayNames: string[];
  add: ReviewAsset[];
};

export function reviewRequested(search:string) {
  return useCanonicalExterior(search);
}

export function reviewTextureSpeedRequested(search:string):boolean {
  return useCanonicalExterior(search);
}

// Private comparison switch for the isolated review only; baseline unaffected.
export function reviewLoadConcurrency(search:string):1|2 {
  return new URLSearchParams(search).get('externalLoad')==='serial'?1:2;
}
export function filteredIndices(source:ArrayLike<number>, mask:ReviewMask): Uint32Array {
  if (source.length !== mask.expectedTriangles * 3) throw Error('Review mask cardinality mismatch');
  const skip = new Set(mask.triangles);
  if (skip.size !== mask.triangles.length || [...skip].some(t=>!Number.isSafeInteger(t)||t<0||t>=mask.expectedTriangles)) {
    throw Error('Invalid review triangle ordinals');
  }
  const out=new Uint32Array(source.length-skip.size*3);
  let i=0;
  for(let t=0;t<mask.expectedTriangles;t++) if(!skip.has(t)){
    out[i++]=source[t*3];out[i++]=source[t*3+1];out[i++]=source[t*3+2];
  }
  return out;
}

/** Validate every referenced primitive before modifying any runtime geometry.
 * No vertex attributes are regenerated; index-only clones preserve UVs, normals and verified AO.
 */
export function prepareMasks(gltf:GLTF, masks:ReviewMask[]) {
  const matched: Map<string,T.Mesh[]> = new Map();
  gltf.scene.traverse(object=>{
    if(!(object instanceof T.Mesh))return;
    const a=gltf.parser.associations.get(object);
    if(a?.meshes===undefined || a.primitives===undefined)return;
    const key=a.meshes+':'+a.primitives;
    const values=matched.get(key)??[];values.push(object);matched.set(key,values);
  });
  const prepared:{mesh:T.Mesh; geometry:T.BufferGeometry}[]=[];
  const seen=new Set<string>();
  try {
    for(const mask of masks){
      const key=mask.mesh+':'+mask.primitive;
      if(seen.has(key))throw Error('Duplicate mask ownership: '+key);
      seen.add(key);
      const found=matched.get(key);
      if(found?.length!==1)throw Error('Ambiguous review primitive '+key);
      const mesh=found[0];
      const source=mesh.geometry.getIndex();
      if(!source || Array.isArray(mesh.material))throw Error('Expected indexed single-material mesh '+key);
      const idx=filteredIndices(source.array,mask);
      const geometry=mesh.geometry.clone();
      geometry.setIndex(new T.BufferAttribute(idx,1));
      geometry.clearGroups();
      prepared.push({mesh,geometry});
    }
    return prepared;
  }catch(e){prepared.forEach(p=>p.geometry.dispose());throw e;}
}

export async function verifiedAsset(asset: ReviewAsset, signal:AbortSignal, useCache=false) {
  if(useCache){const bytes=await fetchLockedBuildingAsset(asset,signal,true);signal.throwIfAborted();return (await new GLTFLoader().parseAsync(bytes,'/review-external-first/')).scene;}
  const response=await fetch(asset.url,{signal});
  if(!response.ok)throw Error('Candidate asset unavailable '+asset.url);
  const bytes=await response.arrayBuffer();
  if(bytes.byteLength!==asset.bytes)throw Error('Candidate asset byte-length mismatch');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(hash!==asset.sha256)throw Error('Candidate asset hash mismatch');
  signal.throwIfAborted();
  return (await new GLTFLoader().parseAsync(bytes,'/review-external-first/')).scene;
}
// Decode at most two verified add-ons concurrently. Preserve manifest order,
// and await every in-flight decode so successful siblings are disposed on failure.
export async function loadReviewAssets<TAsset,TResult>(
  assets: readonly TAsset[], signal: AbortSignal,
  load: (asset:TAsset,signal:AbortSignal)=>Promise<TResult>, dispose:(result:TResult)=>void, batchSize:1|2=2,
):Promise<TResult[]> {
  const loaded:TResult[]=[];
  try{
    for(let start=0;start<assets.length;start+=batchSize){
      signal.throwIfAborted();
      const batch=await Promise.allSettled(assets.slice(start,start+batchSize).map(a=>load(a,signal)));
      for(const item of batch)if(item.status==='fulfilled') loaded.push(item.value);
      const rejected=batch.find(item=>item.status==='rejected');
      if(rejected?.status==='rejected')throw rejected.reason;
      signal.throwIfAborted();
    }
    return loaded;
  }catch(e){for(const result of loaded)dispose(result);throw e;}
}

export async function applyExternalFirstReview(
  gltf:GLTF, overlayGLTF:GLTF, manifest:ReviewManifest, signal:AbortSignal,
  dispose:(root:T.Object3D)=>void, batchSize:1|2=2, loadAsset:typeof verifiedAsset=verifiedAsset,
) {
  // All candidate downloads are local same-origin application assets; no external references.
  const baselineOverlay=overlayGLTF.scene;
  let loaded:T.Group[]=[];
  let masks:{mesh:T.Mesh;geometry:T.BufferGeometry}[]=[];
  try{
    loaded=await loadReviewAssets([...(manifest.retainedOverlay?[manifest.retainedOverlay]:[]),...manifest.add],signal,loadAsset,dispose,batchSize);
    masks=prepareMasks(gltf,manifest.canonicalMasks);
    masks.push(...prepareMasks(overlayGLTF,manifest.overlayMasks??[]));
    const hide=manifest.hideOverlayNames.map(n=>{
      const nodes:T.Object3D[]=[];baselineOverlay.traverse(o=>{if(o.name===n)nodes.push(o)});
      if(nodes.length!==1)throw Error('Ambiguous overlay node '+n);
      return nodes[0];
    });
    signal.throwIfAborted();
    // No mutation takes place until every asset and mask has been validated.
    for(const {mesh,geometry} of masks)mesh.geometry=geometry;
    if(manifest.retainedOverlay)baselineOverlay.visible=false;
    else for(const node of hide)node.visible=false;
    for(const group of loaded)gltf.scene.add(group);
  }catch(e){
    for(const group of loaded)dispose(group);
    for(const m of masks)m.geometry.dispose();
    throw e;
  }
}
