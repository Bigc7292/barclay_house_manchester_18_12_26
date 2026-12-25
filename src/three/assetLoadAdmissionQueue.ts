import { effectiveAssetAdmission, takeNextAssetJob, type AssetLoadPriorityToken } from './g13AssetPriorityReview';

interface WaitingJob {priority:AssetLoadPriorityToken; run:()=>void}

/** Original default path starts available FIFO slots synchronously. Only the
 * exact apartment admission review posts one task to collect synchronous initial
 * registrations before the first GLTF load (and another task on completion).
 * It never cancels a shared load, changes concurrency, or skips callbacks. */
export class AssetLoadAdmissionQueue {
 private active=0;
 private waiting:WaitingJob[]=[];
 private scheduled=false;
 constructor(private capacity:number,private postTask:(fn:()=>void)=>void=fn=>{setTimeout(fn,0);}){}
 enqueue<T>(task:()=>Promise<T>,priority:AssetLoadPriorityToken):Promise<T>{
  return new Promise<T>((resolve,reject)=>{
   const job:WaitingJob={priority,run:()=>{
    priority.waiting=false;this.active++;
    // A synchronous loader exception must release the same slot as a rejected
    // promise, leaving all waiting jobs eligible and no unhandled rejection.
    let promise:Promise<T>;
    try{promise=task();}catch(err){promise=Promise.reject(err);}
    Promise.resolve(promise).then(resolve,reject).finally(()=>{
      this.active--;this.pumpOrPost();
    });
   }};
   if(this.active<this.capacity&&!this.waiting.length&&!this.scheduled&&!effectiveAssetAdmission(priority)){job.run();return;}
   priority.waiting=true;this.waiting.push(job);this.pumpOrPost();
  });
 }
 private drain(){
  while(this.active<this.capacity&&this.waiting.length){const next=takeNextAssetJob(this.waiting);if(next)next.run();}
 }
 private pumpOrPost(){
  if(this.active>=this.capacity||!this.waiting.length||this.scheduled)return;
  if(!this.waiting.some(j=>effectiveAssetAdmission(j.priority))){this.drain();return;}
  this.scheduled=true;
  const run=()=>{this.scheduled=false;this.drain();};
  try{this.postTask(run);}catch{run();}
 }
}
