/** Opt-in standalone startup sequencing. No asset identity, geometry or shader changes. */
export function standaloneStartupReviewRequested(search:string):boolean {
  const q=new URLSearchParams(search);
  return !q.getAll('interiorRelease').includes('0')&&q.getAll('standaloneStartupReview').length===1&&q.get('standaloneStartupReview')==='1'&&search.replace(/^\?/,'').split('&').includes('standaloneStartupReview=1');
}
const artIds=new Set(['tb_art_living','tb_bed1_art','tb_bed2_art']);
/** Only these existing non-collidable art slots have an immediate procedural fallback. */
export function standaloneDeferredArt(id:string,collidable:boolean|undefined,hasFallback:boolean):boolean {
 return artIds.has(id)&&!collidable&&hasFallback;
}
export type DetailProgress={total:number;loaded:number;failed:number};
/** Per-slot terminal result once; cached/shared master slots still have independent visible admission. */
export function createStandaloneDetailProgress(ids:readonly string[],notify:(p:DetailProgress)=>void){
 const pending=new Set(ids),total=pending.size;let loaded=0,failed=0,disposed=false;
 const emit=()=>{if(!disposed)notify({total,loaded,failed});};emit();
 return {settle(id:string,ok:boolean){if(disposed||!pending.delete(id))return;if(ok)loaded++;else failed++;emit();},dispose(){disposed=true;pending.clear();}};
}
/** Admit only deferred decorative jobs after two RAF boundaries; one job per frame. */
export function createStandaloneDeferredAdmission(raf:(fn:()=>void)=>number,cancel:(id:number)=>void){
 const pending:Array<()=>void>=[];let first=false,disposed=false,id:number|null=null;
 const flush=()=>{id=null;if(disposed)return;pending.shift()?.();if(pending.length)id=raf(flush);};
 const queue=()=>{if(first&&!disposed&&id===null&&pending.length)id=raf(flush);};
 return {defer(start:()=>void){if(disposed)return;pending.push(start);queue();},afterFirstDraw(){if(first||disposed)return;first=true;id=raf(()=>{id=null;queue();});},dispose(){disposed=true;pending.length=0;if(id!==null)cancel(id);id=null;}};
}
