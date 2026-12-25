import {createLowerGfWorkerScene} from './lowerGfWorkerScene';
import type {WorkerSceneState,WorkerStateIntent} from './lowerGfWorkerProtocol';
type Init={kind:'init';canvas:OffscreenCanvas;search:string;width:number;height:number;dpr:number;state:WorkerSceneState};
const channel=self as unknown as {onmessage:((e:MessageEvent<Init|WorkerStateIntent|{kind:'close'}>)=>void)|null;postMessage(m:unknown):void};
let renderer:ReturnType<typeof createLowerGfWorkerScene>|undefined;
channel.onmessage=({data})=>{
 try{
  if(data.kind==='init'){
    if(renderer)throw Error('Duplicate initialization');
    channel.postMessage({kind:'accepted',seq:0});
    renderer=createLowerGfWorkerScene(data.canvas,data.search,data.width,data.height,data.dpr,data.state,m=>channel.postMessage(m));
  }else if(data.kind==='state')renderer?.apply(data.seq,data.state);
  else if(data.kind==='start-first')renderer?.startPreparedFrame(data.seq,data.state);
  else{renderer?.dispose();renderer=undefined;}
 }catch(e){channel.postMessage({kind:'error',message:String(e)});}
};
