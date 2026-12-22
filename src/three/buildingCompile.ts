/** Race one supported compilation against a deadline without owning its GL context.
 * Three does not expose a cancellation API. Abort stops our callbacks/timer only;
 * the caller retains context lifetime, and never starts a second compilation.
 */
export type CompileOutcome='compiled'|'timeout'|'rejected';
export type CompileClock={
  request:(cb:()=>void)=>number;
  cancel:(i:number)=>void;
  timeout:(cb:()=>void,ms:number)=>ReturnType<typeof setTimeout>;
  clear:(i:ReturnType<typeof setTimeout>)=>void;
};
const browserClock:CompileClock={
  request:cb=>requestAnimationFrame(cb),cancel:i=>cancelAnimationFrame(i),
  timeout:(cb,ms)=>setTimeout(cb,ms),clear:i=>clearTimeout(i),
};
export const BUILDING_COMPILE_TIMEOUT_MS=8_000;
export type BuildingCompileDevice={
  memoryGiB?:number;
  width:number;
  coarse:boolean;
  saveData:boolean;
  visible:boolean;
};
export function buildingCompileRequested(search:string,device:BuildingCompileDevice){
  const p=new URLSearchParams(search),values=p.getAll('buildingCompile');
  const enabled=values.length===0||(values.length===1&&values[0]==='1');
  return enabled&&!p.has('canonicalOriginal')&&device.visible&&device.width>=900&&
    !device.coarse&&!device.saveData&&(device.memoryGiB??0)>=8;
}
export function scheduleBuildingCompile({
  signal, compile, begin, finish, clock=browserClock, timeoutMs=BUILDING_COMPILE_TIMEOUT_MS,
}:{
  signal:AbortSignal;
  compile:()=>Promise<unknown>;
  begin:()=>void;
  finish:(result:CompileOutcome)=>void;
  clock?:CompileClock;
  timeoutMs?:number;
}){
  let frame:number|undefined,timer:ReturnType<typeof setTimeout>|undefined,done=false;
  function clean(){
    if(frame!==undefined){clock.cancel(frame);frame=undefined;}
    if(timer!==undefined){clock.clear(timer);timer=undefined;}
    signal.removeEventListener('abort',abort);
  }
  function abort(){done=true;clean();}
  function settle(result:CompileOutcome){
    if(done||signal.aborted)return;
    done=true;clean();finish(result);
  }
  if(signal.aborted)return abort;
  signal.addEventListener('abort',abort,{once:true});
  // Allow controls and the truthful loading overlay a paint before compiling.
  frame=clock.request(()=>{
    frame=undefined;
    if(done||signal.aborted)return;
    frame=clock.request(()=>{
      frame=undefined;
      if(done||signal.aborted)return;
      begin();
      if(done||signal.aborted)return;
      timer=clock.timeout(()=>settle('timeout'),timeoutMs);
      try{void compile().then(()=>settle('compiled'),()=>settle('rejected'));}
      catch{settle('rejected');}
    });
  });
  return abort;
}
