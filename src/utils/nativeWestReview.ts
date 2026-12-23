import { useCanonicalExterior } from './canonicalRoute';
import { assertNativeAsset } from './nativeReplacement';

// QA-only local body. No candidate GLB is committed/hosted; never reuse a production URL.
export const nativeWestReviewAsset = Object.freeze({
  path:'/review-native-west/native-scene-v3-west-first-bay-retained-native-r1-188295a45c7c.glb',
  bytes:28644600,
  sha256:'188295a45c7cb5ee32010835877cfb4001655b93788cdbf6110dd7893f5812e5',
  rangeBytes:327680 as const,
  prefixBytes:310816,
  rangeSha256:'a05bf27b6edadf9c93f3152082936641e367586a69416b5754458b78a22f543c',
});
export type NativeWestReviewSelection = 'baseline'|'review'|'blocked';
const localOrigin=(origin:string)=>{
  try{const u=new URL(origin);return (u.protocol==='http:'||u.protocol==='https:')&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&u.origin===origin;}catch{return false;}
};
export function nativeWestReviewSelection(location:Pick<Location,'search'|'origin'>):NativeWestReviewSelection {
  if(!useCanonicalExterior(location.search))return 'baseline';
  const flags=new URLSearchParams(location.search).getAll('nativeWestReview');
  if(!flags.length)return 'baseline';
  return flags.length===1&&flags[0]==='1'&&localOrigin(location.origin)?'review':'blocked';
}
const hexSha=async(b:ArrayBuffer)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
function assertVersionPrefix(bytes:ArrayBuffer,fullLength:number){
  if(bytes.byteLength<nativeWestReviewAsset.prefixBytes)throw Error('Native west review truncated metadata');
  const v=new DataView(bytes),jsonLength=v.getUint32(12,true),binOffset=20+jsonLength;
  if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==fullLength||v.getUint32(16,true)!==0x4e4f534a||jsonLength%4||binOffset+8!==nativeWestReviewAsset.prefixBytes||v.getUint32(binOffset+4,true)!==0x004e4942||binOffset+8+v.getUint32(binOffset,true)!==fullLength)throw Error('Native west review metadata mismatch');
  const doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jsonLength)));
  if(doc.extensionsRequired?.length||doc.extensionsUsed?.length||!doc.meshes?.length||[...(doc.buffers??[]),...(doc.images??[])].some(x=>x.uri))throw Error('Native west review expected local core GLB');
}
export async function verifyNativeWestReviewFullBody(bytes:ArrayBuffer,signal?:AbortSignal){
  signal?.throwIfAborted();
  if(bytes.byteLength!==nativeWestReviewAsset.bytes)throw Error('Native west review exact length mismatch');
  assertNativeAsset(bytes);assertVersionPrefix(bytes,bytes.byteLength);
  if(await hexSha(bytes)!==nativeWestReviewAsset.sha256)throw Error('Native west review full SHA mismatch');
  signal?.throwIfAborted();
}
// For local QA only, deliberately stricter than original native preflight. Verify
// exact range and full body SHA before SDK install; SDK subsequently fetches the
// same versioned URL. The QA interceptor must serve identical bytes every time.
export async function preflightNativeWestReviewAsset(url:string,signal:AbortSignal,origin:string){
  if(!localOrigin(origin)||url!==new URL(nativeWestReviewAsset.path,origin).href)throw Error('Native west review invalid local asset URL');
  const options={signal,cache:'no-store' as const,credentials:'same-origin' as const,redirect:'error' as const};
  const end=nativeWestReviewAsset.rangeBytes-1;
  const response=await fetch(url,{...options,headers:{Range:'bytes=0-'+end}});
  if(response.redirected||(response.url&&response.url!==url))throw Error('Native west review redirected asset');
  if(response.status===200){
    if(response.headers.has('Content-Range'))throw Error('Native west review malformed full response');
    await verifyNativeWestReviewFullBody(await response.arrayBuffer(),signal);return nativeWestReviewAsset.bytes;
  }
  if(response.status!==206||response.headers.get('Content-Range')!==`bytes 0-${end}/${nativeWestReviewAsset.bytes}`){if(!response.bodyUsed)await response.body?.cancel();throw Error('Native west review range mismatch');}
  const prefix=await response.arrayBuffer();signal.throwIfAborted();
  if(prefix.byteLength!==nativeWestReviewAsset.rangeBytes)throw Error('Native west review range length mismatch');
  assertVersionPrefix(prefix,nativeWestReviewAsset.bytes);
  if(await hexSha(prefix)!==nativeWestReviewAsset.rangeSha256)throw Error('Native west review range SHA mismatch');
  signal.throwIfAborted();
  const full=await fetch(url,options);
  if(full.status!==200||full.headers.has('Content-Range')||full.redirected||(full.url&&full.url!==url))throw Error('Native west review full response mismatch');
  const body=await full.arrayBuffer();await verifyNativeWestReviewFullBody(body,signal);
  // The independently authenticated prefix must match the delivered full body.
  const first=new Uint8Array(prefix),head=new Uint8Array(body,0,prefix.byteLength);
  if(!first.every((value,index)=>value===head[index]))throw Error('Native west review prefix differs from full body');
  return nativeWestReviewAsset.bytes;
}
