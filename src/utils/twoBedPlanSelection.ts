import type { InteriorPresetKey } from '../data/barclayGeo';
/** A failed 3D viewer may still select a room in the 2D sheet, never invoke 3D or close. */
export function selectTwoBedPlanRoom(unavailable:boolean,preset:InteriorPresetKey,highlight:(p:InteriorPresetKey)=>void,navigate:(p:InteriorPresetKey)=>void,close:()=>void){
  if(unavailable){highlight(preset);return;}
  navigate(preset);
  close();
}
