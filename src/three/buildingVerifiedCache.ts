/** Opt-in warm transport experiment for already hash-locked Building assets.
 * No byte is trusted merely because the HTTP cache returned it. No Cache
 * Storage, persistent JS cache, service worker, prefetch, or Maps requests. */
export function buildingVerifiedCacheRequested(search:string,verifiedCanonical:boolean) {
 const flags=new URLSearchParams(search).getAll('buildingVerifiedCache');
 return verifiedCanonical&&flags.length===1&&flags[0]==='1';
}

export type StaticAssetLock = {url:string;sha256:string;bytes?:number};
class InvalidStaticAsset extends Error {}
function assertLock(lock:StaticAssetLock) {
 if(!/^\/(?:[\w.-]+\/)*[\w.-]+$/.test(lock.url)||lock.url.split('/').some(p=>p==='.'||p==='..')||
    !/^[a-f0-9]{64}$/.test(lock.sha256)||
    (lock.bytes!==undefined&&(!Number.isSafeInteger(lock.bytes)||lock.bytes<=0)))
  throw new Error('Invalid static asset lock');
}
async function verify(lock:StaticAssetLock,signal:AbortSignal,request:typeof fetch,cache?:RequestCache){
 signal.throwIfAborted();
 const options:RequestInit=cache?{signal,cache,redirect:'error'}:{signal};
 const res=await request(lock.url,options);
 if(!res.ok)throw new InvalidStaticAsset('Static asset HTTP '+res.status+' '+lock.url);
 const raw=await res.arrayBuffer();
 signal.throwIfAborted();
 if(lock.bytes!==undefined&&raw.byteLength!==lock.bytes)throw new InvalidStaticAsset('Static asset length mismatch '+lock.url);
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),n=>n.toString(16).padStart(2,'0')).join('');
 signal.throwIfAborted();
 if(digest!==lock.sha256)throw new InvalidStaticAsset('Static asset SHA-256 mismatch '+lock.url);
 return raw;
}
/** Normal route keeps ordinary cache mode. Review may reuse an expired HTTP
 * response, but exact length and SHA-256 are checked before parse. A stale or
 * invalid cached response causes at most one network reload, itself checked.
 * Abort/network failures are never converted into retry loops. */
export async function fetchLockedBuildingAsset(lock:StaticAssetLock,signal:AbortSignal,useCache=false,request:typeof fetch=fetch){
 assertLock(lock);
 try{return await verify(lock,signal,request,useCache?'force-cache':undefined);}
 catch(e){
  signal.throwIfAborted();
  if(!useCache||!(e instanceof InvalidStaticAsset))throw e;
  return verify(lock,signal,request,'reload');
 }
}

