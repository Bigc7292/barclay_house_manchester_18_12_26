import { Box3, MathUtils, Ray, Vector3, type PerspectiveCamera } from 'three';
import { useCanonicalExterior } from '../utils/canonicalRoute';

export type ExteriorZoom = 'in' | 'out';
export function explicitZoomRequested(search: string) {
  const flags=new URLSearchParams(search).getAll('zoomControls');
  return useCanonicalExterior(search) && (flags.length===0 || (flags.length===1 && flags[0]==='1'));
}

/** Reuse existing orbit direction and distance limits. A newly introduced
 * explicit action cannot move an otherwise safe eye through verified mesh. */
export function stepExteriorZoom(camera: PerspectiveCamera,target: Vector3,direction: ExteriorZoom,
  minDistance: number,maxDistance: number,constrain:()=>void,bounds?:Box3):'moved'|'limit' {
  const previous=camera.position.clone(),previousTarget=target.clone();
  const offset=new Vector3().subVectors(previous,target),distance=offset.length();
  if(![...offset.toArray(),...target.toArray(),minDistance,maxDistance].every(Number.isFinite)||distance<1e-8||minDistance<=0||maxDistance<minDistance)return 'limit';
  const wanted=MathUtils.clamp(distance*(direction==='in'?.8:1.25),minDistance,maxDistance);
  if(Math.abs(wanted-distance)<1e-7)return 'limit';
  const halfY=camera.near*Math.tan(MathUtils.degToRad(camera.fov)/2);
  const margin=Math.hypot(camera.near,halfY,halfY*camera.aspect)+.15;
  const safe=bounds?.clone().expandByScalar(margin);
  camera.position.copy(target).add(offset.multiplyScalar(wanted/distance));
  // For a safe starting eye, cap a close step at the first padded boundary
  // rather than jumping into geometry or denying safe remaining travel.
  if(direction==='in' && safe && !safe.containsPoint(previous) && safe.containsPoint(camera.position)){
    const inward=new Vector3().subVectors(camera.position,previous).normalize();
    const hit=new Ray(previous,inward).intersectBox(safe,new Vector3());
    if(hit)camera.position.copy(hit).addScaledVector(inward,-.01);
  }
  if(direction==='out' && safe && safe.containsPoint(previous) && safe.containsPoint(camera.position)){
    const outward=new Vector3().subVectors(previous,target).normalize();
    const hit=new Ray(previous,outward).intersectBox(safe,new Vector3());
    if(hit)camera.position.copy(hit).addScaledVector(outward,.01);
  }
  constrain();
  const finalDistance=camera.position.distanceTo(target);
  const progress=direction==='in'?distance-finalDistance:finalDistance-distance;
  if(![...camera.position.toArray(),...target.toArray(),finalDistance].every(Number.isFinite)||
    (safe?.containsPoint(camera.position))||camera.position.y<Math.max(.65,-.48+margin)-1e-7||
    finalDistance<minDistance-1e-7||finalDistance>maxDistance+1e-7||progress<=1e-7){
    camera.position.copy(previous);target.copy(previousTarget);camera.lookAt(target);return 'limit';
  }
  camera.lookAt(target);return 'moved';
}

type Contact={id:number,x:number,y:number,t:number};
const near=(a:Contact,b:Contact,px:number)=>Math.hypot(a.x-b.x,a.y-b.y)<=px;
/** Recognize two deliberate short taps only. Never owns pointers, calls
 * preventDefault, or handles drag/pinch. Multi-touch/cancel clears tap history. */
export function createCanvasDoubleTap(onDoubleTap:()=>void) {
  const active=new Map<number,{start:Contact,moved:boolean}>();
  let previous:Contact|null=null,blocked=false;
  return {
    down(p:Contact){active.set(p.id,{start:p,moved:false});if(active.size>1){blocked=true;previous=null}},
    move(p:Contact){const a=active.get(p.id);if(a&&!near(a.start,p,10)){a.moved=true;previous=null}},
    up(p:Contact){const a=active.get(p.id);active.delete(p.id);
      if(blocked||!a||a.moved||!near(a.start,p,10)||p.t-a.start.t<0||p.t-a.start.t>250){previous=null;if(!active.size)blocked=false;return}
      if(previous&&p.t-previous.t>=0&&p.t-previous.t<=350&&near(previous,p,24)){previous=null;onDoubleTap()}else previous=p;
    },
    cancel(){active.clear();previous=null;blocked=false},
  };
}
