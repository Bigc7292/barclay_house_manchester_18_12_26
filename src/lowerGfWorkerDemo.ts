import {createLatestWorkerStateQueue,workerInitialState,type WorkerSceneState,type WorkerStateIntent} from './three/lowerGfWorkerProtocol';
const el=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const canvas=el<HTMLCanvasElement>('scene'),status=el('status');
const mode=new URLSearchParams(location.search).get('mode')==='main'?'main':'worker';
const initial=workerInitialState();
let renderer:{apply(seq:number,state:WorkerSceneState):void;startPreparedFrame(seq:number,state:WorkerSceneState):void;dispose():void}|undefined;
let worker:Worker|undefined,stopped=false,firstRender=false;
let lastReport='';
const refresh=()=>{status.textContent=firstRender?
  mode+': local intent #'+queue.queuedSeq+'; renderer owner accepted #'+queue.accepted+'; render returned #'+queue.returned+'. '+lastReport:
  mode+': local intent #'+queue.queuedSeq+'; accepted #'+queue.accepted+'; waiting for actual first render return. '+lastReport;};
const queue=createLatestWorkerStateQueue((intent:WorkerStateIntent)=>{if(stopped)return;worker?worker.postMessage(intent):intent.kind==='start-first'?renderer?.startPreparedFrame(intent.seq,intent.state):renderer?.apply(intent.seq,intent.state);});
const report=(m:any)=>{
 if(stopped)return;
 if(m.kind==='error'){stopped=true;status.textContent='HOLD: '+m.message;status.className='hold';worker?.terminate();renderer?.dispose();return;}
 if(m.kind==='accepted')queue.onAccepted(m.seq);
 if(m.kind==='initialized')lastReport=String(m.gpu);
 if(m.kind==='prepared'){lastReport='Actual asset transactions closed; requesting first frame.';queue.onPrepared();}
 if(m.kind==='render-returned'){
   firstRender=true;queue.onRenderReturned(m.seq);
   lastReport='render '+m.renderMs.toFixed(1)+'ms; asset callbacks '+m.assetChanges+'; lamps '+m.lamps+'; programs '+m.programs+'; triangles '+m.triangles+'. Not a GPU-presented or settled-assets receipt.';
 }
 document.body.dataset.accepted=String(queue.accepted);document.body.dataset.renderReturned=String(queue.returned);
 console.info('[LGF WORKER REVIEW]',JSON.stringify(m));refresh();
};
function set(partial:Partial<WorkerSceneState>){
 if(stopped)return;
 const next={...queue.desired,...partial};queue.set(next);
 el('main').textContent='Main Light · '+(next.main?'On':'Off');
 el('lamp').textContent='Lamp · '+(next.lamps===null?'Auto':next.lamps?'On':'Off');
 refresh();
 document.body.dataset.intent=String(queue.queuedSeq);
}
el('main').onclick=()=>set({main:!queue.desired.main});
el('lamp').onclick=()=>set({lamps:!queue.desired.lamps});
el('left').onclick=()=>set({yaw:queue.desired.yaw-.15});
el('right').onclick=()=>set({yaw:queue.desired.yaw+.15});
el('reset').onclick=()=>set({yaw:0,pitch:0,zoom:1});
el('stop').onclick=()=>{stopped=true;worker?.terminate();renderer?.dispose();status.textContent='Test stopped. No production changes.';};
window.addEventListener('pagehide',()=>{worker?.terminate();renderer?.dispose();});
let drag:{id:number;x:number;y:number}|null=null;
canvas.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);});
canvas.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const x=e.clientX-drag.x,y=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
 set({yaw:queue.desired.yaw-x*.004,pitch:Math.max(-1,Math.min(1,queue.desired.pitch-y*.004))});});
for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const)canvas.addEventListener(ev,e=>{if(drag?.id===e.pointerId)drag=null;});
canvas.addEventListener('wheel',e=>{e.preventDefault();set({zoom:Math.max(.25,Math.min(1.5,queue.desired.zoom*Math.exp(e.deltaY*.001)))});},{passive:false});
const width=canvas.clientWidth,height=canvas.clientHeight,dpr=devicePixelRatio;
try {
 if(mode==='worker'){
   if(!canvas.transferControlToOffscreen)throw Error('OffscreenCanvas not supported; no downgrade/fake success');
   worker=new Worker(new URL('./three/lowerGfSceneReview.worker.ts',import.meta.url),{type:'module'});
   worker.onmessage=e=>report(e.data);worker.onerror=e=>report({kind:'error',message:e.message});
   const offscreen=canvas.transferControlToOffscreen();
   worker.postMessage({kind:'init',canvas:offscreen,search:location.search,width,height,dpr,state:initial},[offscreen]);
 }else{
   // Control is the same harness (not the full app), using identical real source
   // and renderer settings on the browser main thread instead of in a worker.
   const {createLowerGfWorkerScene}=await import('./three/lowerGfWorkerScene');
   report({kind:'accepted',seq:0});
   renderer=createLowerGfWorkerScene(canvas,location.search,width,height,dpr,initial,report);
 }
}catch(e){report({kind:'error',message:String(e)});}
