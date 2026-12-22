/** Single-owner CPU payload cache. No canvas, renderer, input, or RAF belongs here. */
export type CacheClock = {
  now: () => number;
  schedule: (cb: () => void, ms: number) => ReturnType<typeof setTimeout>;
  cancel: (timer: ReturnType<typeof setTimeout>) => void;
};
const realClock: CacheClock = {now:()=>performance.now(),schedule:(cb,ms)=>setTimeout(cb,ms),cancel:clearTimeout};
export const PREPARED_BUILDING_TTL_MS=60_000;
export const PREPARED_BUILDING_MAX_BYTES=144*1024*1024;

export function createOwnedSceneSlot<T>(ttlMs:number,maxBytes:number,clock:CacheClock=realClock){
  let slot:{key:string;value:T;dispose:(value:T)=>void;until:number;timer:ReturnType<typeof setTimeout>}|undefined;
  function clear(){
    if(!slot)return;
    const old=slot;slot=undefined;
    clock.cancel(old.timer);old.dispose(old.value);
  }
  function put(key:string,value:T,bytes:number,dispose:(value:T)=>void){
    if(!key || !Number.isSafeInteger(bytes)||bytes<=0||bytes>maxBytes)return false;
    clear();
    const until=clock.now()+ttlMs;
    const owner={key,value,dispose,until,timer:undefined as unknown as ReturnType<typeof setTimeout>};
    owner.timer=clock.schedule(()=>{if(slot===owner)clear();},ttlMs);
    slot=owner;
    return true;
  }
  function take(key:string){
    if(!slot)return undefined;
    if(slot.key!==key||slot.until<=clock.now()){clear();return undefined;}
    const old=slot;slot=undefined;clock.cancel(old.timer);
    return old.value;
  }
  return {put,take,clear};
}

export type BuildingCacheDevice={memoryGiB?:number;width:number;coarse:boolean;saveData:boolean;visible:boolean};
export function buildingPreparedRequested(search:string,device:BuildingCacheDevice){
  const p=new URLSearchParams(search);
  const x=p.getAll('buildingResume');
  return x.length===1&&x[0]==='1'&&!p.has('canonicalOriginal')&&device.visible&&device.width>=900&&
    !device.coarse&&!device.saveData&&(device.memoryGiB??0)>=8;
}


export function canRetainPrepared(state:{configured:boolean;verified:boolean;drawn:boolean;contextLost:boolean;aborted:boolean}){
  return state.configured&&state.verified&&state.drawn&&!state.contextLost&&!state.aborted;
}
