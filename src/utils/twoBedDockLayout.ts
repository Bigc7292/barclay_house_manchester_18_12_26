/** Typical two-bed only; fail closed for malformed rollback values. */
export function twoBedDockLayoutRequested(search:string){
  const flags=new URLSearchParams(search).getAll('interiorDock');
  return flags.length===0 || (flags.length===1&&flags[0]==='1');
}
/** Dock and viewer are siblings in the same clipped main viewport. Place
 * existing joystick above measured top rather than raising its z-index. */
export function twoBedDockClearance(viewportBottom:number,dockTop:number){
  return Number.isFinite(viewportBottom)&&Number.isFinite(dockTop)?Math.max(0,Math.ceil(viewportBottom-dockTop)+8):0;
}
