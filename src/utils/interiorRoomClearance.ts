/** Relative to the renderer viewport, not the whole page. Null means hidden/unmounted.
 * Eight pixels of free space between the room HUD and other overlays. */
export function interiorRoomClearance(viewerTop:number,roomBottom:number,roomHeight:number):number|null{
  if(![viewerTop,roomBottom,roomHeight].every(Number.isFinite)||roomHeight<=0)return null;
  return Math.max(0,Math.ceil(roomBottom-viewerTop)+8);
}
