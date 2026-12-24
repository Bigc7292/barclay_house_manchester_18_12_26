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

/** Native Maps center is the look target, not the eye. Keep one commanded
 * camera in geographic coordinates; do not feed the asynchronous native
 * cameraPosition getter back into the setter while turning. */
export interface PedestrianTarget {center:Eye; heading:number; tilt:number; range:number}
export interface PedestrianCamera {eye:Eye; heading:number; tilt:number; range:number}
const rad=(degrees:number)=>degrees*Math.PI/180;
const wrapHeading=(degrees:number)=>((degrees%360)+360)%360;
export function pedestrianCameraFromTarget(p:PedestrianTarget):PedestrianCamera {
 const r=p.range*Math.sin(rad(p.tilt)), north=r*Math.cos(rad(p.heading)), east=r*Math.sin(rad(p.heading));
 const lat=p.center.lat-north/111320;
 return {eye:{lat,lng:p.center.lng-east/(111320*Math.max(.2,Math.cos(rad(lat)))),altitude:p.center.altitude+p.range*Math.cos(rad(p.tilt))},heading:wrapHeading(p.heading),tilt:p.tilt,range:p.range};
}
export function pedestrianTargetFromCamera(p:PedestrianCamera):PedestrianTarget {
 const r=p.range*Math.sin(rad(p.tilt)),north=r*Math.cos(rad(p.heading)),east=r*Math.sin(rad(p.heading));
 return {center:{lat:p.eye.lat+north/111320,lng:p.eye.lng+east/(111320*Math.max(.2,Math.cos(rad(p.eye.lat)))),altitude:p.eye.altitude-p.range*Math.cos(rad(p.tilt))},heading:p.heading,tilt:p.tilt,range:p.range};
}
export function stepPedestrianCamera(p:PedestrianCamera,input:Motion,seconds:number):PedestrianCamera{
 const dt=Math.max(0,Math.min(.08,finite(seconds)));
 const heading=wrapHeading(p.heading+input.dHeading*dt);
 const tilt=Math.max(15,Math.min(90,p.tilt+input.dTilt*dt));
 return {...p,heading,tilt,eye:walkEye(p.eye,heading,input.panForward,input.panRight,dt)};
}
export function pedestrianSharePose(p:PedestrianCamera):string {
 const t=pedestrianTargetFromCamera(p),c=t.center;
 return [c.lat,c.lng,c.altitude,t.heading,t.tilt,t.range].map(x=>x.toFixed(7)).join(',');
}
