import type { TimeOfDayKey } from '../data/barclayGeo';
export type WorkerSceneState={yaw:number;pitch:number;zoom:number;tod:TimeOfDayKey;main:boolean;lamps:boolean|null};
export const workerInitialState=():WorkerSceneState=>({yaw:0,pitch:0,zoom:1,tod:'noon',main:true,lamps:null});
export type WorkerStateIntent={kind:'state'|'start-first';seq:number;state:WorkerSceneState};
/** Keep at most one unrendered state in the worker, one latest desired state
 * on the host. No unbounded orbit event backlog when the GPU stalls. */
export function createLatestWorkerStateQueue(send:(intent:WorkerStateIntent)=>void){
 let desired=workerInitialState(),seq=0,inFlight=0,returned=-1,accepted=-1,preparedStarted=false;
 const pump=()=>{if(returned<inFlight||seq===inFlight)return;inFlight=seq;send({kind:'state',seq,state:{...desired}});};
 return {
   get desired(){return {...desired};},get queuedSeq(){return seq;},get inFlight(){return inFlight;},
   get accepted(){return accepted;},get returned(){return returned;},
   set(state:WorkerSceneState){desired={...state};seq++;pump();return seq;},
   onPrepared(){if(preparedStarted||returned>=0)return;preparedStarted=true;inFlight=seq;send({kind:'start-first',seq,state:{...desired}});},
   onAccepted(n:number){if(n===inFlight&&n>accepted)accepted=n;},
   onRenderReturned(n:number){if(n===inFlight&&n>returned){returned=n;accepted=Math.max(n,accepted);pump();}}
 };
}
