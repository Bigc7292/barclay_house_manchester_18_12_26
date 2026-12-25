import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fetchLockedBuildingAsset } from './buildingVerifiedCache';
import { useCanonicalExterior } from '../utils/canonicalRoute';

// Default only inside the actually mounted standalone Building component.
// Do not infer component context from `space`: navigation into Building mounts
// the child before the parent's URL-sync effect can replace a stale Maps query.
// Exact =0 is the previous canonical V3 Building; malformed/duplicate fail
// closed. canonicalOriginal always takes precedence (existing rollback route).
export function westCornerReviewRequested(search:string, standaloneBuilding:boolean):boolean {
  if(!standaloneBuilding || !useCanonicalExterior(search))return false;
  const flags=new URLSearchParams(search).getAll('westCornerReview');
  return flags.length===0 || (flags.length===1 && flags[0]==='1');
}
export const westOverlayAsset={url:'/hybrid/side-rear-geometry-overlay.glb',bytes:1093308,sha256:'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806'} as const;
export async function verifyWestOverlayBytes(bytes:ArrayBuffer) {
  if(bytes.byteLength!==westOverlayAsset.bytes)throw Error('West review overlay length mismatch');
  const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(actual!==westOverlayAsset.sha256)throw Error('West review overlay hash mismatch');
}
// Source ordinal ownership depends on the exact original overlay bytes. Keep
// GLTF associations for masks; no fallback to unverified geometry.
export async function loadVerifiedWestOverlay(signal:AbortSignal,useCache=false) {
  if(useCache){const bytes=await fetchLockedBuildingAsset(westOverlayAsset,signal,true);signal.throwIfAborted();return new GLTFLoader().parseAsync(bytes,'/hybrid/');}
  const response=await fetch(westOverlayAsset.url,{signal});
  if(!response.ok)throw Error('West review overlay unavailable');
  const bytes=await response.arrayBuffer();
  await verifyWestOverlayBytes(bytes);
  signal.throwIfAborted();
  return new GLTFLoader().parseAsync(bytes,'/hybrid/');
}
