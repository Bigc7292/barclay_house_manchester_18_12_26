import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { verifiedAsset, type ReviewAsset, type ReviewManifest } from './externalFirstReview';
import { exteriorReleaseFiles } from './exteriorRelease';
import { fetchLockedBuildingAsset } from './buildingVerifiedCache';
import v3Manifest from './reviewTextureSpeedV3Manifest.json';



export async function sha256(bytes: ArrayBuffer):Promise<string>{
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
}

type SharedSlice={imageIndex:number;bufferView:number;binOffset:number;length:number;mimeType:string;sha256:string};
type SeedManifest={canonicalHash:string;layoutHash:string;assets:{original:ReviewAsset;derivative:ReviewAsset;sharedUris:string[]}[];shared:Record<string,SharedSlice>};

export async function verifiedCanonicalSlices(bytes:ArrayBuffer,seed:SeedManifest=v3Manifest) {
  if(seed.canonicalHash!==exteriorReleaseFiles.model[1]||seed.layoutHash!==exteriorReleaseFiles.layout[1]||
    await sha256(bytes)!==seed.canonicalHash)throw Error('Review-speed canonical/layout mismatch');
  const d=new DataView(bytes);if(d.byteLength<28||d.getUint32(0,true)!==0x46546c67||
    d.getUint32(4,true)!==2||d.getUint32(8,true)!==d.byteLength||d.getUint32(16,true)!==0x4e4f534a)throw Error('Invalid review-speed GLB');
  const n=d.getUint32(12,true), binStart=28+n;
  if(n%4||binStart>d.byteLength||d.getUint32(24+n,true)!==0x004e4942||
    d.getUint32(20+n,true)!==d.byteLength-binStart)throw Error('Invalid review-speed GLB chunks');
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,n)));
  if(json.buffers?.length!==1||json.buffers[0].byteLength>d.byteLength-binStart)throw Error('Unexpected review-speed buffer');
  const entries=Object.entries(seed.shared);
  if(entries.length!==9)throw Error('Unexpected review-speed image count');
  return Promise.all(entries.map(async ([uri, m])=>{
    const ext=m.mimeType==='image/png'?'png':m.mimeType==='image/jpeg'?'jpg':'';
    const v=json.bufferViews?.[m.bufferView],im=json.images?.[m.imageIndex];
    if(!ext||!/^[a-f0-9]{64}$/.test(m.sha256)||uri!=='/review-speed/shared/'+m.sha256+'.'+ext||
      !Number.isSafeInteger(m.binOffset)||!Number.isSafeInteger(m.length)||m.binOffset<0||m.length<=0||
      m.binOffset+m.length>json.buffers[0].byteLength||im?.bufferView!==m.bufferView||
      im?.mimeType!==m.mimeType||v?.buffer!==0||(v?.byteOffset??0)!==m.binOffset||v?.byteLength!==m.length)
      throw Error('Invalid review-speed image slice');
    const slice=bytes.slice(binStart+m.binOffset,binStart+m.binOffset+m.length);
    if(await sha256(slice)!==m.sha256)throw Error('Review-speed image hash mismatch');
    return {uri,bytes:slice,mimeType:m.mimeType};
  }));
}

export function compactReviewManifest(base:ReviewManifest,seed:SeedManifest=v3Manifest):ReviewManifest{
  const used=new Set<string>();
  const add=base.add.map(asset=>{
    const m=seed.assets.find(x=>x.original.url===asset.url);
    if(!m)return asset;
    if(m.original.sha256!==asset.sha256||m.original.bytes!==asset.bytes||used.has(asset.url))throw Error('Review-speed source mismatch');
    used.add(asset.url);return m.derivative;
  });
  if(used.size!==seed.assets.length)throw Error('Review-speed add-on set mismatch');
  return {...base,add};
}

export function resolveReviewTextureUri(url:string,origin:string,expected:ReadonlySet<string>,blobs:ReadonlyMap<string,string>):{url:string;sharedPath?:string} {
  if(url.startsWith('blob:'))return {url};
  const u=new URL(url,origin);
  if(u.origin!==origin||u.search||u.hash||!expected.has(u.pathname)||!blobs.has(u.pathname))
    throw Error('Unexpected review-speed URI');
  return {url:blobs.get(u.pathname)!,sharedPath:u.pathname};
}

export async function createReviewTextureSpeed(bytes:ArrayBuffer,base:ReviewManifest,dispose:(root:T.Object3D)=>void,signal:AbortSignal,useCache=false) {
  const packed=compactReviewManifest(base,v3Manifest);
  const slices=await verifiedCanonicalSlices(bytes,v3Manifest);signal.throwIfAborted();
  const blobs=new Map<string,string>();
  try {
    for(const s of slices)blobs.set(s.uri,URL.createObjectURL(new Blob([s.bytes],{type:s.mimeType})));
  }catch(e){for(const url of blobs.values())URL.revokeObjectURL(url);throw e;}
  let closed=false;
  const close=()=>{if(closed)return;closed=true;for(const url of blobs.values())URL.revokeObjectURL(url);blobs.clear();};
  async function load(asset:ReviewAsset,signal:AbortSignal):Promise<T.Group>{
    if(closed)throw Error('Review-speed session closed');
    const m=v3Manifest.assets.find(x=>x.derivative.url===asset.url);
    if(!m)return verifiedAsset(asset,signal,useCache);
    if(m.derivative.sha256!==asset.sha256||m.derivative.bytes!==asset.bytes)throw Error('Review-speed derivative mismatch');
    let raw:ArrayBuffer;
    if(useCache)raw=await fetchLockedBuildingAsset(asset,signal,true);
    else {
      const response=await fetch(asset.url,{signal});
      if(!response.ok)throw Error('Candidate asset unavailable '+asset.url);
      raw=await response.arrayBuffer();
      if(raw.byteLength!==asset.bytes||await sha256(raw)!==asset.sha256)throw Error('Review-speed derivative hash mismatch');
    }
    signal.throwIfAborted();
    const expected=new Set(m.sharedUris),seen=new Set<string>(),errors:string[]=[];
    const manager=new T.LoadingManager();
    manager.onError=url=>errors.push(url);
    manager.setURLModifier(url=>{
      // Internal bufferView images are already verified inside the derivative GLB.
      try {
        const mapped=resolveReviewTextureUri(url,location.origin,expected,blobs);
        if(mapped.sharedPath)seen.add(mapped.sharedPath);
        return mapped.url;
      }catch(e){errors.push(url);throw e;}
    });
    const gltf=await new GLTFLoader(manager).parseAsync(raw,new URL('/review-speed/addons/',location.origin).href);
    try{
      signal.throwIfAborted();
      if(errors.length||seen.size!==expected.size)throw Error('Review-speed image decode missing or rejected');
      return gltf.scene;
    }catch(e){dispose(gltf.scene);throw e;}
  }
  return {manifest:packed,load,close};
}
