type IdleDeadline={didTimeout:boolean;timeRemaining:()=>number};
type ConnectionHint={saveData?:boolean;effectiveType?:string};
/** A module-only promise shared by the speculative idle request and normal lazy mount. */
export function sharedModuleImport<T>(loader:()=>Promise<T>):()=>Promise<T>{
 let promise:Promise<T>|undefined;
 return()=>{if(!promise)promise=loader().catch(error=>{promise=undefined;throw error});return promise};
}
export function eligibleMapWarmup(visible:boolean,connection?:ConnectionHint){
 return visible&&!connection?.saveData&&!['slow-2g','2g'].includes(connection?.effectiveType??'');
}
interface IdleWarmupOptions {
 signal:AbortSignal;
 requestIdle:(callback:(deadline:IdleDeadline)=>void)=>number;
 cancelIdle:(id:number)=>void;
 eligible:()=>boolean;
 load:()=>Promise<unknown>;
}
/** Do not force load at a timeout or timer fallback. A visitor can cancel a queued job before
 * dispatch; an already dispatched dynamic import is not abortable but remains module-only. */
export function scheduleMapModuleWarmup(options:IdleWarmupOptions):()=>void{
 let id:number|undefined,stopped=false,attempts=0;
 const cancel=()=>{if(stopped)return;stopped=true;if(id!==undefined)options.cancelIdle(id);id=undefined;options.signal.removeEventListener('abort',cancel)};
 const schedule=()=>{if(stopped||options.signal.aborted||!options.eligible()){cancel();return}
  id=options.requestIdle(deadline=>{id=undefined;if(stopped||options.signal.aborted||!options.eligible()){cancel();return}
    if(deadline.didTimeout||deadline.timeRemaining()<12){if(++attempts<3)schedule();else cancel();return}
    stopped=true;options.signal.removeEventListener('abort',cancel);void options.load().catch(()=>{});});
 };
 if(options.signal.aborted||!options.eligible())return cancel;
 options.signal.addEventListener('abort',cancel,{once:true});schedule();return cancel;
}
