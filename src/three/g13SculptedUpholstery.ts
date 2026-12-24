import * as THREE from 'three';

export type SculptUpholsteryRole='seat'|'back'|'arm'|'scatter'|'base'|'frame';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
const gauss=(x:number,w:number)=>Math.exp(-Math.pow(x/w,2));
// Sculpted compression groove: pressure falls away from the sewn seam;
// paired shoulder shoulders retain loft. No random or periodic displacement.
const tuck=(x:number,center:number,width:number)=>gauss(x-center,width);
const towardZero=(v:number,delta:number)=>Math.sign(v)*Math.max(Math.abs(v)*.40,Math.abs(v)-Math.max(0,delta));

/** Authored tailored upholstery, inspired by pressure-loaded cloth panels.
 * All offsets draw material inward into the original structural model. The
 * caller additionally clips to the measured old triangle hull. The result
 * is not a simulated cloth recording nor an as-built survey. */
export function sculptUpholsteryPoint(half:THREE.Vector3,role:SculptUpholsteryRole,side:number,d:THREE.Vector3){
  const a=d.clone().divideScalar(Math.max(Math.abs(d.x),Math.abs(d.y),Math.abs(d.z)));
  const [x,y,z]=a.toArray();
  // Distinct panel profiles: broad supported seat center, loose sloping
  // back, rolled arm and stuffed two-panel pillow; no identical cube form.
  const exp={seat:3.65,back:3.15,arm:2.85,scatter:3.35,base:3.8,frame:3.1}[role];
  const e=exp+.18*side*x*z;
  const q=a.clone().multiplyScalar(Math.pow(Math.abs(x)**e+Math.abs(y)**e+Math.abs(z)**e,-1/e)).multiply(half);
  const outer=smooth(.35,.98,Math.abs(x)),front=smooth(.28,1,Math.max(0,z)),top=Math.max(0,y),face=Math.max(0,z);
  if(role==='seat'){
    // The support zone remains near the prior seat center. The outer and
    // front rolled edges descend into the welt; a diagonal pair of tucks
    // appears where each cushion presses into its arm and the front seam.
    const outerLoad=smooth(.40,.98,side*x),offSupport=smooth(.42,.87,Math.max(Math.abs(x),Math.abs(z)));
    const line1=side*(.58-.30*z+.11*z*z),line2=side*(.82-.18*z);
    const wrinkle=.017*tuck(x,line1,.14)*gauss(z-.68,.32)+.009*tuck(x,line2,.12)*gauss(z-.47,.30);
    if(q.y>0)q.y=towardZero(q.y,top**2*(.017*outer+.012*front+.009*outerLoad+wrinkle)*offSupport);
    if(q.z>0)q.z=towardZero(q.z,face**2*(.010*outer+.012*tuck(x,side*.64,.17)*gauss(y-.15,.54)+.005*side*x*side*x));
    q.x=towardZero(q.x,.008*Math.abs(x)*front*gauss(y,.75));
  }else if(role==='back'){
    // Loose shoulder crown slopes down at the corners. Two curved lower
    // compression folds run upward from the arm/seat bearing, fading into
    // a broad, slightly asymmetric lumbar hollow, not sinusoidal noise.
    const lower=smooth(-.12,-.98,y),line1=side*(.62+.28*y+.12*y*y),line2=side*(.84+.19*y);
    if(q.z>0)q.z=towardZero(q.z,face**2*(.021*tuck(x,line1,.17)*lower+.012*tuck(x,line2,.13)*gauss(y+.60,.40)+.009*gauss(x+side*.15,.46)*gauss(y+.28,.48)));
    if(q.y>0)q.y=towardZero(q.y,top*(.020*outer+.007*smooth(.35,.95,side*x)));
    q.x=towardZero(q.x,.010*Math.abs(x)*gauss(y+.72,.34));
  }else if(role==='arm'){
    // Upholstered arm rolls into its front cap and is compressed beside the
    // neighboring cushion rather than looking like a vertical flat panel.
    if(q.y>0)q.y=towardZero(q.y,top**2*(.018*front+.009*gauss(z+.28,.38)));
    if(q.z>0)q.z=towardZero(q.z,face**2*(.012*top+.009*gauss(y-.14,.24)));
    if(side*q.x<0)q.x=towardZero(q.x,.011*gauss(z-.10,.48)*gauss(y-.24,.42));
  }else if(role==='scatter'){
    // Two sewn panels pinch to the perimeter and retain loft in the center.
    // A bent, diagonal tuck creates different drape on each accent pillow.
    const edge=smooth(.25,1,Math.max(Math.abs(x),Math.abs(y))),diagonal=side*(.48+.36*y+.20*y*y);
    q.z=towardZero(q.z,Math.abs(q.z)*(.43*edge)+.011*tuck(x,diagonal,.14)*gauss(y+.38,.43)*Math.abs(z));
    q.x=towardZero(q.x,.008*smooth(.5,1,Math.abs(x))*gauss(y+side*.68,.30));
    q.y=towardZero(q.y,.010*smooth(.5,1,Math.abs(y))*gauss(x-side*.68,.31));
  }else if(role==='base'){
    // Sewn apron carries pressure beneath the two seat cushions. Slightly
    // uneven upper edge and two soft lobes remove the flat rectangular rail.
    const load=tuck(x,-.48,.29)+.85*tuck(x,.46,.32);
    if(q.z>0)q.z=towardZero(q.z,face**2*(.011*outer+.008*load*gauss(y-.58,.24)+.004*tuck(x,.03,.13)));
    if(q.y>0)q.y=towardZero(q.y,top*.011*load*front);
  }else{
    // Soft upholstered rear frame crown behind the separate loose backs.
    if(q.y>0)q.y=towardZero(q.y,top*(.028*outer+.008*gauss(x-.25,.42)));
    if(q.z>0)q.z=towardZero(q.z,face*.007*outer);
  }
  return q;
}
export function sculptGrid(role:SculptUpholsteryRole){return role==='seat'||role==='back'?20:role==='scatter'?18:role==='arm'?16:12;}
