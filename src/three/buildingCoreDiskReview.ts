/** Optional local raw-byte cache for the one public, verified Building core.
 * No service worker, decoded scene/texture/GPU retention or private data.
 * Version identity is SHA-256 + exact size; the fixed key intentionally
 * replaces its prior body instead of accumulating versions. */
export const BUILDING_CORE_DISK_CAP=17_149_972;
export const BUILDING_CORE_DISK_NAME='barclay-building-core-disk-review-v1';
const KEY_PATH='/stage/plain.glb?bh-core-disk-entry=1';
const HASH='x-bh-core-sha256',SIZE='x-bh-core-bytes',BORN='x-bh-core-written-ms';
export const CORE_DISK_TTL_MS=7*24*60*60*1000;
export const CORE_DISK_HEADROOM=128*1024*1024;
const MAX_PENDING_MS=10_000;
const DEFAULT_READ_MS=350;
const DEFAULT_WRITE_MS=3_000;
type AssetLock={sha256:string;bytes:number};
export type CoreDiskTrace=(phase:string,detail?:Record<string,number|boolean>)=>void;
export function buildingCoreDiskTraceRequested(search:string,hostname:string){
 const flags=new URLSearchParams(search).getAll('buildingCoreDiskTrace');
 return (hostname==='127.0.0.1'||hostname==='localhost'||hostname==='[::1]')&&flags.length===1&&flags[0]==='1';
}
type OwnCache=Pick<Cache,'match'|'put'|'delete'|'keys'>;
export type CoreDiskStorage={has:(name:string)=>Promise<boolean>;open:(name:string)=>Promise<OwnCache>};
type Estimate={usage?:number;quota?:number};
export type CoreDiskClock={
 now:()=>number;visible:()=>boolean;
 requestFrame:(cb:()=>void)=>number;cancelFrame:(id:number)=>void;
 requestIdle:(cb:()=>void)=>number;cancelIdle:(id:number)=>void;
 timeout:(cb:()=>void,ms:number)=>ReturnType<typeof setTimeout>;clearTimeout:(id:ReturnType<typeof setTimeout>)=>void;
};
export type BuildingCoreDiskSession={
 load:(network:()=>Promise<ArrayBuffer>,signal:AbortSignal)=>Promise<ArrayBuffer>;
 afterFirstDraw:()=>void;dispose:()=>void;
};
export function buildingCoreDiskRequested(search:string,verifiedWest:boolean) {
 const f=new URLSearchParams(search).getAll('buildingCoreDiskReview');
 // Guarded default after exact-byte, visual and simulated warm route proof.
 // Explicit rollback and invalid/duplicate values never access storage.
 return verifiedWest&&(f.length===0||(f.length===1&&f[0]==='1'));
}
export type BuildingCoreDiskDevice={
 secure:boolean;visible:boolean;width:number;coarse:boolean;mobile:boolean;memoryGiB?:number;saveData:boolean;storageSupported:boolean;idleSupported:boolean;
};
export function buildingCoreDiskEligible(d:BuildingCoreDiskDevice) {
 return d.secure&&d.visible&&Number.isFinite(d.width)&&d.width>=900&&!d.coarse&&!d.mobile&&
  Number.isFinite(d.memoryGiB)&&(d.memoryGiB??0)>=8&&!d.saveData&&d.storageSupported&&d.idleSupported;
}

export function coreDiskBudgetAllows(estimate:Estimate|undefined,bytes:number) {
 const {usage,quota}=estimate??{};
 return Number.isFinite(usage)&&Number.isFinite(quota)&&usage! >= 0&&quota! >= usage!&&
  Number.isSafeInteger(bytes)&&bytes>0&&bytes<=BUILDING_CORE_DISK_CAP&&quota!-usage!>=CORE_DISK_HEADROOM+2*bytes;
}
function validLock(lock:AssetLock){
 return /^[a-f0-9]{64}$/.test(lock.sha256)&&Number.isSafeInteger(lock.bytes)&&lock.bytes>0&&lock.bytes<=BUILDING_CORE_DISK_CAP;
}
function headerValid(response:Response,lock:AssetLock,now:number) {
 const born=response.headers.get(BORN);
 const written=Number(born);
 return response.ok&&response.headers.get(HASH)===lock.sha256&&response.headers.get(SIZE)===String(lock.bytes)&&
  !!born&&Number.isSafeInteger(written)&&written>=0&&written<=now&&now-written<=CORE_DISK_TTL_MS;
}
async function exactBytes(bytes:ArrayBuffer,lock:AssetLock){
 if(bytes.byteLength!==lock.bytes)return false;
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 return hash===lock.sha256;
}
// There is no Cache API cancellation. After a bounded read, every subsequent
// step checks active; a response/digest already in flight may complete but is
// ignored. This is an event-loop timeout, not an OS/GPU scheduling guarantee.
async function bounded<T>(work:(active:()=>boolean,cancelled:AbortSignal)=>Promise<T>,ms:number,signal?:AbortSignal){
 signal?.throwIfAborted();
 const local=new AbortController();
 let live=true,timer:ReturnType<typeof setTimeout>|undefined,abort:(()=>void)|undefined;
 try {
  return await Promise.race([
   Promise.resolve().then(()=>work(()=>live&&!signal?.aborted,local.signal)),
   new Promise<undefined>((resolve,reject)=>{
    timer=setTimeout(()=>resolve(undefined),ms);
    if(signal){abort=()=>reject(signal.reason??new DOMException('Aborted','AbortError'));signal.addEventListener('abort',abort,{once:true});}
   }),
  ]);
 }finally{live=false;local.abort();if(timer!==undefined)clearTimeout(timer);if(abort)signal?.removeEventListener('abort',abort);}
}
// Read the owned response into exactly the locked-size buffer; do not permit
// arrayBuffer() to allocate an arbitrary oversized cached body. Cancel a
// pending reader on timeout/abort so the app-held buffer can be released.
async function readCappedBody(response:Response,length:number,active:()=>boolean,cancelled:AbortSignal){
 if(!response.body||!active())return undefined;
 const reader=response.body.getReader(),buffer=new Uint8Array(length);
 let offset=0;
 const stop=()=>{void reader.cancel().catch(()=>{});};
 cancelled.addEventListener('abort',stop,{once:true});
 try{
  for(;;){
   if(!active()){stop();return undefined;}
   const {done,value}=await reader.read();
   if(!active()){stop();return undefined;}
   if(done)return offset===length?buffer.buffer:undefined;
   if(!value||value.byteLength>length-offset){stop();return undefined;}
   buffer.set(value,offset);offset+=value.byteLength;
  }
 }finally{
  cancelled.removeEventListener('abort',stop);
  try{reader.releaseLock();}catch{}
 }
}

export function createBuildingCoreDiskSession({
 lock,origin,storage,estimate,clock,state=()=>{},trace,readMs=DEFAULT_READ_MS,writeMs=DEFAULT_WRITE_MS,pendingMs=MAX_PENDING_MS,
}:{lock:AssetLock;origin:string;storage:CoreDiskStorage;estimate:()=>Promise<Estimate>;clock:CoreDiskClock;state?:(s:string)=>void;trace?:CoreDiskTrace;readMs?:number;writeMs?:number;pendingMs?:number}):BuildingCoreDiskSession{
 const url=new URL(origin);
 if(!validLock(lock)||!/^https?:$/.test(url.protocol)||url.origin!==origin)throw new Error('Invalid Building core disk lock');
 const key=new URL(KEY_PATH,origin).href;
 let disposed=false,pending:ArrayBuffer|undefined,expiry:ReturnType<typeof setTimeout>|undefined;
 let frame:number|undefined,idle:number|undefined,drawn=false,loaded=false;
 const note=(phase:string,detail?:Record<string,number|boolean>)=>{if(trace)try{trace(phase,detail)}catch{/* diagnostics cannot alter cache behavior */}};
 const emit=(s:string)=>{if(!disposed){state(s);note('state-'+s);}};
 const clearPending=()=>{
  pending=undefined;
  if(expiry!==undefined){clock.clearTimeout(expiry);expiry=undefined;}
  if(frame!==undefined){clock.cancelFrame(frame);frame=undefined;}
  if(idle!==undefined){clock.cancelIdle(idle);idle=undefined;}
 };
 async function owned(cache:OwnCache){
  const keys=await cache.keys();
  // Name is app-only; fail closed if unknown content ever exists. Do not
  // remove anything except the one exact synthetic key.
  return keys.length<=1&&keys.every(x=>x.url===key);
 }
 async function read(signal:AbortSignal){
  try{
   const result=await bounded(async (active,cancelled)=>{
    if(!await storage.has(BUILDING_CORE_DISK_NAME)||!active()||disposed)return undefined;
    const cache=await storage.open(BUILDING_CORE_DISK_NAME);
    if(!active()||disposed||!await owned(cache)||!active()||disposed)return undefined;
    const response=await cache.match(key);
    if(!active()||disposed||!response)return undefined;
    if(!headerValid(response,lock,clock.now())){
     // Exact app-owned derived entry only; never clear namespace/storage.
     await cache.delete(key);return undefined;
    }
    const bytes=await readCappedBody(response,lock.bytes,active,cancelled);
    if(!active()||disposed)return undefined;
    const valid=!!bytes&&await exactBytes(bytes,lock);
    if(!active()||disposed)return undefined;
    if(!valid){await cache.delete(key);return undefined;}
    return bytes;
   },readMs,signal);
   signal.throwIfAborted();return result;
  }catch(e){signal.throwIfAborted();return undefined;}
 }
 async function persist(raw:ArrayBuffer|undefined){
  try {
   if(disposed||!clock.visible())return emit('write-skipped-view');
   note('quota-start');
   const budget=await bounded(()=>estimate(),readMs);
   note('quota-end');
   if(!coreDiskBudgetAllows(budget,lock.bytes))return emit('write-skipped-budget');
   if(disposed||!clock.visible())return emit('write-skipped-view');
   note('hash-start');
   const exact=await bounded(()=>exactBytes(raw!,lock),readMs);
   note('hash-end',{exact:exact===true});
   if(!exact||disposed)return emit('write-skipped-hash');
   note('owner-start');
   const cache=await bounded(()=>storage.open(BUILDING_CORE_DISK_NAME),readMs);
   if(!cache||disposed||!await bounded(()=>owned(cache),readMs)||disposed)return emit('write-skipped-owner');
   note('owner-end');
   if(!clock.visible())return emit('write-skipped-view');
   const response=new Response(raw,{headers:{'Content-Type':'model/gltf-binary',[HASH]:lock.sha256,[SIZE]:String(lock.bytes),[BORN]:String(Math.floor(clock.now()))}});
   raw=undefined; // Browser owns only the bounded response body now.
   emit('writing');
   note('put-start');
   const stored=await bounded(async active=>{if(!active()||disposed)return false;await cache.put(key,response);return true;},writeMs);
   note('put-end',{stored:stored===true});
   emit(stored?'stored':'write-timeout');
  } catch {emit('write-unavailable');}
  finally{raw=undefined;}
 }
 return {
  async load(network,signal){
   signal.throwIfAborted();
   if(loaded||disposed)return network(); // No second retained body or cache job.
   loaded=true;
   note('read-start');
   const cached=await read(signal);signal.throwIfAborted();
   note('read-end',{hit:!!cached});
   if(cached){emit('hit');return cached;}
   emit('miss');
   note('network-start');
   const verified=await network();signal.throwIfAborted();
   note('network-verified',{bytes:verified.byteLength});
   // Network callback is the original exact SHA verifier. Storage still
   // re-verifies independently, after presentation, before writing.
   if(!disposed&&verified.byteLength===lock.bytes){
    pending=verified;
    expiry=clock.timeout(()=>{note('lease-expiry-fired');clearPending();emit('write-expired');},pendingMs);
    note('lease-start',{leaseMs:pendingMs});
    emit('pending-first-frame');
   }
   return verified;
  },
  afterFirstDraw(){
   note('after-first-draw',{pending:!!pending,drawn,disposed});
   if(drawn||disposed)return;drawn=true;
   if(!pending)return;
   if(!clock.visible()){clearPending();emit('write-skipped-view');return;}
   frame=clock.requestFrame(()=>{frame=undefined;note('post-draw-raf-one');if(disposed||!pending)return;
    frame=clock.requestFrame(()=>{frame=undefined;note('post-draw-raf-two');if(disposed||!pending)return;
     note('idle-requested');
     idle=clock.requestIdle(()=>{idle=undefined;note('idle-admitted');if(disposed||!pending)return;
      const bytes=pending;clearPending();
      void persist(bytes);
     });
    });
   });
  },
  dispose(){note('disposed');disposed=true;clearPending();},
 };
}
/** Browser pilot only on a visible, secure, eligible desktop. No storage
 * permission/persistence request. Unsupported/quota-failing browsers fall back. */
export function browserBuildingCoreDiskSession(lock:AssetLock,state:(s:string)=>void):BuildingCoreDiskSession|undefined{
 try{
  const nav=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}};
  if(!buildingCoreDiskEligible({
   secure:window.isSecureContext,visible:!document.hidden,width:window.innerWidth,
   coarse:matchMedia('(pointer: coarse)').matches,mobile:/Android|iPhone|iPad|iPod|Mobi|Samsung|Windows Phone/i.test(nav.userAgent),
   memoryGiB:nav.deviceMemory,saveData:!!nav.connection?.saveData,storageSupported:typeof navigator.storage?.estimate==='function'&&typeof window.caches?.open==='function'&&typeof window.caches?.has==='function',
   idleSupported:typeof window.requestIdleCallback==='function'&&typeof window.cancelIdleCallback==='function',
  })||!validLock(lock))return undefined;
  let trace:CoreDiskTrace|undefined;
  if(buildingCoreDiskTraceRequested(location.search,location.hostname)){
   let count=0;
   trace=(phase,detail)=>{if(++count<=48)performance.mark('bh-core-disk:'+phase,{detail});};
  }
  return createBuildingCoreDiskSession({lock,origin:location.origin,storage:window.caches,estimate:()=>navigator.storage.estimate(),state,trace,
   clock:{now:()=>Date.now(),visible:()=>!document.hidden,requestFrame:cb=>requestAnimationFrame(cb),cancelFrame:id=>cancelAnimationFrame(id),
    requestIdle:cb=>window.requestIdleCallback(()=>cb()),cancelIdle:id=>window.cancelIdleCallback(id),
    timeout:(cb,ms)=>setTimeout(cb,ms),clearTimeout:id=>clearTimeout(id)},
  });
 }catch{return undefined;}
}

