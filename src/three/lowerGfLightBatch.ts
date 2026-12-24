import type { PointLight } from 'three';

/** Batch only existing zero-intensity lights; final authored objects are untouched. */
export function createLowerGfLightBatch(onFlush:()=>void) {
  const staged=new Map<PointLight,boolean>();
  let pending=0, sealed=false, closed=false;
  let deadline:ReturnType<typeof setTimeout>|undefined;
  const flush=()=>{
    if(closed)return;
    closed=true;
    if(deadline)clearTimeout(deadline);
    for(const [light,visible] of staged)light.visible=visible;
    staged.clear();
    onFlush();
  };
  const finishIfReady=()=>{if(sealed&&pending===0)flush();};
  return {
    stage(light:PointLight){
      if(closed)return;
      if(light.intensity!==0){flush();return;}
      if(!staged.has(light)){staged.set(light,light.visible);light.visible=false;}
    },
    begin(){
      if(closed)return ()=>{};
      pending++;
      let done=false;
      return ()=>{if(done)return;done=true;pending--;finishIfReady();};
    },
    seal(){sealed=true;finishIfReady();if(!closed)deadline=setTimeout(flush,15000);},
    flush,
    dispose(){closed=true;if(deadline)clearTimeout(deadline);staged.clear();},
    get pending(){return pending;},
    get stagedCount(){return staged.size;},
  };
}
export type LowerGfLightBatch=ReturnType<typeof createLowerGfLightBatch>;
