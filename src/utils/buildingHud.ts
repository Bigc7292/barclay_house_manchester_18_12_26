/** Building-only clean view; independent of Maps and interior HUD. */
export const BUILDING_HUD_RESET_EVENT='building-hud-input-reset';
export function buildingHudEnabled(search:string,exterior:boolean,tourActive:boolean,clear:boolean){
 const key='buildingHud',flags=new URLSearchParams(search).getAll(key);
 return exterior&&!tourActive&&!clear&&(flags.length===0||(flags.length===1&&flags[0]==='1'&&search.replace(/^\?/,'').split('&').includes(key+'=1')));
}
/** HUD layout changes must never snap the camera back to its preset. */
export function preserveBuildingHudPose(previousHidden:boolean,currentHidden:boolean){return previousHidden!==currentHidden||currentHidden;}
/** Cancel in-progress OrbitControls input with public API only, preserve pose. */
export function resetBuildingHudInput(controls:{disconnect():void;connect(element:HTMLElement):void},element:HTMLElement,held:Set<number>,clearTap:()=>void){
 clearTap();controls.disconnect();
 for(const id of held){try{if(element.hasPointerCapture(id))element.releasePointerCapture(id);}catch{/* pointer already ended */}}
 held.clear();controls.connect(element);
}
