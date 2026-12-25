export type PreparationTerminal='loaded'|'intentional-placeholder'|'failed'|'cancelled';
export type PreparationRecord={kind:'slot'|'texture';id:string;terminal:PreparationTerminal|null};
export type PreparationSnapshot={sealed:boolean;pending:number;terminal:number;failed:number;lateOrDuplicate:boolean;ready:boolean;records:PreparationRecord[]};
/** Entry/exit ledger, not a network-idle heuristic. Child placements register
 * inside the parent's onLoaded callback, before the parent's terminal signal.
 * Sealing initial synchronous scene build does not close descendant creation. */
export function createScenePreparationTracker(onChange:()=>void=()=>{}){
 const records:PreparationRecord[]=[];
 let sealed=false,closed=false,lateOrDuplicate=false,pending=0,failed=0;
 const snapshot=():PreparationSnapshot=>({sealed,pending,terminal:records.length-pending,failed,lateOrDuplicate,
  ready:sealed&&pending===0&&failed===0&&!lateOrDuplicate,
  records:records.map(x=>({...x}))});
 const change=()=>{if(sealed&&pending===0)closed=true;onChange();};
 return {
   start(kind:PreparationRecord['kind'],id:string){
     if(closed||kind==='slot'&&records.some(x=>x.kind===kind&&x.id===id)){lateOrDuplicate=true;change();}
     const r:PreparationRecord={kind,id,terminal:null};
     records.push(r);pending++;
     return (terminal:PreparationTerminal)=>{
       if(r.terminal!==null){lateOrDuplicate=true;change();return;}
       r.terminal=terminal;pending--;
       if(terminal==='failed'||terminal==='cancelled')failed++;
       change();
     };
   },
   seal(){if(sealed){lateOrDuplicate=true;}sealed=true;change();},
   snapshot
 };
}
export type ScenePreparationTracker=ReturnType<typeof createScenePreparationTracker>;
