import { circleBoxPenetration, type WalkCollisionBox } from './walkCollision';

type HorizontalPoint=readonly[number,number,number];
interface Prepared {
  box:WalkCollisionBox;
  cx:number;cz:number;hx:number;hz:number;rot:number;
  cos:number;sin:number;minX:number;maxX:number;minZ:number;maxZ:number;
  valid:boolean;
}
const prepared=new WeakMap<WalkCollisionBox,Prepared>();
/** Read-only snapshot cache. A changed box field always reconstructs its
 * projection; fresh scene/door/asset revisions already produce new boxes. */
function prepare(b:WalkCollisionBox):Prepared{
  const rot=b.rotY??0,old=prepared.get(b);
  if(old&&old.cx===b.cx&&old.cz===b.cz&&old.hx===b.hx&&old.hz===b.hz&&old.rot===rot)return old;
  const cos=Math.cos(rot),sin=Math.sin(rot),ex=Math.abs(cos)*b.hx+Math.abs(sin)*b.hz,ez=Math.abs(sin)*b.hx+Math.abs(cos)*b.hz;
  const valid=[b.cx,b.cz,b.hx,b.hz,rot,ex,ez].every(Number.isFinite)&&b.hx>=0&&b.hz>=0;
  const p={box:b,cx:b.cx,cz:b.cz,hx:b.hx,hz:b.hz,rot,cos,sin,minX:b.cx-ex,maxX:b.cx+ex,minZ:b.cz-ez,maxZ:b.cz+ez,valid};
  prepared.set(b,p);return p;
}
function nearBody(b:WalkCollisionBox,floorY:number){
  return (b.maxY===undefined||b.maxY>=floorY+.22)&&(b.minY===undefined||b.minY<=floorY+1.72);
}
/** A planner-owned snapshot is used only within one synchronous route
 * search. Revalidation and later Stand create fresh data from current scene. */
export interface SeatObstacleSnapshot {readonly obstacles:readonly WalkCollisionBox[];readonly floorY:number;readonly near:readonly Prepared[]}
export function seatObstacleSnapshot(obstacles:readonly WalkCollisionBox[],floorY:number):SeatObstacleSnapshot{
  return{obstacles,floorY,near:obstacles.filter(b=>nearBody(b,floorY)).map(prepare)};
}
function useSnapshot(obstacles:readonly WalkCollisionBox[],floorY:number,p?:SeatObstacleSnapshot){return p?.obstacles===obstacles&&p.floorY===floorY?p:seatObstacleSnapshot(obstacles,floorY);}
function segmentBounds(from:HorizontalPoint,to:HorizontalPoint){
  return{minX:Math.min(from[0],to[0]),maxX:Math.max(from[0],to[0]),minZ:Math.min(from[2],to[2]),maxZ:Math.max(from[2],to[2])};
}
/** Padding for bound arithmetic only, never the actual collision margin.
 * Invalid/overlapping bounds remain unculled rather than assuming safety. */
function epsilon(p:Prepared,s:ReturnType<typeof segmentBounds>){return 1e-9*(1+Math.max(Math.abs(p.minX),Math.abs(p.maxX),Math.abs(p.minZ),Math.abs(p.maxZ),Math.abs(s.minX),Math.abs(s.maxX),Math.abs(s.minZ),Math.abs(s.maxZ)));}
function separation(p:Prepared,s:ReturnType<typeof segmentBounds>){
  if(!p.valid)return 0;
  const dx=Math.max(0,p.minX-s.maxX,s.minX-p.maxX),dz=Math.max(0,p.minZ-s.maxZ,s.minZ-p.maxZ);
  return Math.hypot(dx,dz);
}
/** A sphere/circle intersecting the true OBB must intersect its enclosing
 * world AABB. Candidate filtering is conservative; all remaining original
 * endpoint and swept samples use the exact same radius/penetration logic. */
export function seatSweepCandidates(from:HorizontalPoint,to:HorizontalPoint,obstacles:readonly WalkCollisionBox[],floorY:number,radius:number,snapshot?:SeatObstacleSnapshot){
  const s=segmentBounds(from,to),near=useSnapshot(obstacles,floorY,snapshot).near;
  const result:WalkCollisionBox[]=[];
  for(const p of near){
    const pad=radius+epsilon(p,s);
    if(!p.valid||!(s.maxX+pad<p.minX||s.minX-pad>p.maxX||s.maxZ+pad<p.minZ||s.minZ-pad>p.maxZ))result.push(p.box);
  }
  return result;
}
/** Same signed distance formula/operations as circleBoxPenetration, with
 * invariant trigonometry cached for the immutable prepared obstacle. */
function penetration(x:number,z:number,radius:number,p:Prepared){
  if(!p.valid)return circleBoxPenetration(x,z,radius,p.box);
  const dx=x-p.cx,dz=z-p.cz,lx=p.cos*dx-p.sin*dz,lz=p.sin*dx+p.cos*dz;
  const qx=Math.max(-p.hx,Math.min(p.hx,lx)),qz=Math.max(-p.hz,Math.min(p.hz,lz));
  const ex=lx-qx,ez=lz-qz,outside=Math.hypot(ex,ez);
  if(outside>0)return radius-outside;
  return radius+Math.min(p.hx-Math.abs(lx),p.hz-Math.abs(lz));
}
/** Exact original sampled minimum, not just a threshold pass: for separated
 * world AABBs their gap bounds the distance to the actual OBB from below.
 * Only prune if that conservative lower bound is strictly greater than an
 * already measured minimum. Overlap, ties, invalid or uncertain arithmetic
 * always evaluate. Nearest-first changes no finite min or route tie-break.
 */
export function seatSampledMinimum(from:HorizontalPoint,to:HorizontalPoint,obstacles:readonly WalkCollisionBox[],floorY:number,radius:number,steps:number,snapshot?:SeatObstacleSnapshot){
  const s=segmentBounds(from,to),near=useSnapshot(obstacles,floorY,snapshot).near;
  // Establish an incumbent from the nearest lower-bound candidate, without
  // allocating/sorting the whole obstacle list for every arc segment.
  const lowerBounds=new Float64Array(near.length);let nearest=-1,nearestBound=Infinity;
  for(let i=0;i<near.length;i++){
    const p=near[i],sep=separation(p,s),pad=epsilon(p,s);
    const lower=p.valid&&Number.isFinite(sep)&&Number.isFinite(pad)&&sep>pad?sep-radius-pad:-Infinity;
    lowerBounds[i]=lower;if(lower<nearestBound){nearest=i;nearestBound=lower;}
  }
  let minimum=Infinity;
  const sample=(p:Prepared)=>{
    for(let i=0;i<=steps;i++){
      const x=from[0]+(to[0]-from[0])*i/steps,z=from[2]+(to[2]-from[2])*i/steps;
      minimum=Math.min(minimum,-penetration(x,z,radius,p));
    }
  };
  if(nearest>=0)sample(near[nearest]);
  for(let i=0;i<near.length;i++){if(i===nearest||lowerBounds[i]>minimum)continue;sample(near[i]);}
  return minimum;
}
