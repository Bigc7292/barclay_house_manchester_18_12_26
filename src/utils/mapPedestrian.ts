export const PEDESTRIAN_SPEED = 1.7;
export const PEDESTRIAN_KEYS = ['KeyW','KeyA','KeyS','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'] as const;
export type PedestrianKey = typeof PEDESTRIAN_KEYS[number];
export interface Eye {lat:number; lng:number; altitude:number}
export interface Motion {panForward:number;panRight:number;dHeading:number;dTilt:number;zoomRate:number}
export const zeroMotion=():Motion=>({panForward:0,panRight:0,dHeading:0,dTilt:0,zoomRate:0});
export function pedestrianReviewRequested(search:string){
 const values=new URLSearchParams(search).getAll('mapPedestrianReview');
 return values.length===0 || (values.length===1&&values[0]==='1'&&search.replace(/^\?/,'').split('&').includes('mapPedestrianReview=1'));
}
export const isPedestrianKey=(code:string):code is PedestrianKey => (PEDESTRIAN_KEYS as readonly string[]).includes(code);
export function keyboardMotion(keys:ReadonlySet<PedestrianKey>):Motion{
  const axis=(positive:PedestrianKey,negative:PedestrianKey)=> Number(keys.has(positive))-Number(keys.has(negative));
  return {panForward:axis('KeyW','KeyS'),panRight:axis('KeyD','KeyA'),dHeading:axis('ArrowRight','ArrowLeft')*95,dTilt:axis('ArrowUp','ArrowDown')*46,zoomRate:0};
}
const finite=(value:number)=>Number.isFinite(value)?value:0;
export function pedestrianMotion(pad:Motion,key:Motion):Motion{
  const clamp=(n:number,max:number)=>Math.max(-max,Math.min(max,finite(n)));
  let x=clamp(pad.panRight+key.panRight,1),y=clamp(pad.panForward+key.panForward,1);
  const length=Math.max(1,Math.hypot(x,y)); x/=length;y/=length;
  return {panRight:x,panForward:y,dHeading:clamp(pad.dHeading+key.dHeading,95),dTilt:clamp(pad.dTilt+key.dTilt,46),zoomRate:clamp(pad.zoomRate,1.15)};
}
export function walkEye(eye:Eye,heading:number,forward:number,right:number,seconds:number):Eye{
  if(![eye.lat,eye.lng,eye.altitude,heading,forward,right,seconds].every(Number.isFinite)) return eye;
  const dt=Math.max(0,Math.min(.08,seconds));
  const magnitude=Math.max(1,Math.hypot(forward,right));
  const r=heading*Math.PI/180;
  const distance=PEDESTRIAN_SPEED*dt/magnitude;
  return {lat:eye.lat+distance*(forward*Math.cos(r)-right*Math.sin(r))/111320,
    lng:eye.lng+distance*(forward*Math.sin(r)+right*Math.cos(r))/(111320*Math.max(.2,Math.cos(eye.lat*Math.PI/180))),
    altitude:eye.altitude};
}
