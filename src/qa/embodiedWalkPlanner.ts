import {LOWER_GF_ROOMS,LOWER_GF_STAIRS,LOWER_GF_PRESETS,lowerGfFloorYAt,type LowerGfUnitId} from '../data/lowerGfPlan';
import {resolveG12WalkClearance} from '../utils/g12BedroomPassage';
import {walkMoveBlocked,type WalkCollisionBox} from '../utils/walkCollision';
export type XZ=[number,number];
export function pointInRoom(x:number,z:number,p:ReadonlyArray<readonly [number,number]>){let inside=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
export const roomAt=(p:XZ,unit:LowerGfUnitId)=>LOWER_GF_ROOMS.find(r=>r.unit===unit&&pointInRoom(...p,r.polygonXZ))?.id??null;
const dist=(a:XZ,b:XZ)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export type Obstacles={wallBoxes:readonly WalkCollisionBox[];furnitureBoxes:readonly WalkCollisionBox[];fridgeBoxes:readonly WalkCollisionBox[];passage:boolean;pose:{preset:string}};
export function candidateEdge(a:XZ,b:XZ,w:Obstacles){const dx=b[0]-a[0],dz=b[1]-a[1],floor=lowerGfFloorYAt(...a),r=resolveG12WalkClearance(w.passage,w.pose.preset,...a,dx,dz);return !walkMoveBlocked(...a,dx,dz,w.wallBoxes,r.wallRadius,floor)&&!walkMoveBlocked(...a,dx,dz,w.furnitureBoxes,r.furnitureRadius,floor)&&!walkMoveBlocked(...a,dx,dz,w.fridgeBoxes,.36,floor);}
/** Source-derived grid is only a candidate suggestion. Live raycasts, actual
 * doors, the actual trusted keyboard path and final position are separate gates. */
export function planCandidate(start:XZ,unit:LowerGfUnitId,target:string,w:Obstacles,avoid:readonly XZ[]=[],desired?:XZ,goalTolerance=.45){
 const room=LOWER_GF_ROOMS.find(r=>r.id===target&&r.unit===unit);if(!room)return null;
 const fineG13=unit==='g13'&&(target==='g13_bed2'||roomAt(start,unit)==='g13_bed2'||(start[0]>=-4.12&&start[0]<=-1.65&&start[1]>=.55&&start[1]<=1.5));const step=fineG13?.05:.15,round=(x:number)=>Math.round(x/step),node=(ix:number,iz:number):XZ=>[ix*step,iz*step],key=(ix:number,iz:number)=>`${ix},${iz}`;
 const allowed=(p:XZ)=>!!roomAt(p,unit)||(unit==='g13'&&p[0]>=-4.12&&p[0]<=(p[1]<=1.35?-1.65:-2.75)&&p[1]>=.55&&p[1]<=1.5)||(unit==='g12'&&p[0]>=.15&&p[0]<=.62&&p[1]>=1.35&&p[1]<=2.48)||LOWER_GF_STAIRS.some(s=>s.id===`stair_${unit}`&&p[0]>=s.x0-.18&&p[0]<=s.x1+.18&&p[1]>=Math.min(s.zStartZero,s.zEndMinus)-.18&&p[1]<=Math.max(s.zStartZero,s.zEndMinus)+.18);
 const center: XZ=desired??[room.polygonXZ.reduce((a,p)=>a+p[0],0)/room.polygonXZ.length,room.polygonXZ.reduce((a,p)=>a+p[1],0)/room.polygonXZ.length];
 const inTarget=(p:XZ)=>pointInRoom(...p,room.polygonXZ)&&(!desired||dist(p,desired)<goalTolerance)&&Array.from({length:8},(_,i)=>[p[0]+Math.cos(i*Math.PI/4)*.24,p[1]+Math.sin(i*Math.PI/4)*.24] as XZ).every(a=>pointInRoom(...a,room.polygonXZ));
 const root=[round(start[0]),round(start[1])] as XZ;const opens=[{ix:root[0],iz:root[1],p:start,g:0,f:dist(start,center)}],parents=new Map<string,string>(),positions=new Map<string,XZ>([[key(...root),start]]),cost=new Map<string,number>([[key(...root),0]]),visited=new Set<string>();
 for(let iter=0;opens.length&&iter<12000;iter++){opens.sort((a,b)=>b.f-a.f);const q=opens.pop()!,id=key(q.ix,q.iz);if(visited.has(id))continue;visited.add(id);if(inTarget(q.p)){const path=[q.p];let k=id;while(parents.has(k)){k=parents.get(k)!;path.push(positions.get(k)!);}path.reverse();return {path,visited:visited.size};}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const ix=q.ix+dx,iz=q.iz+dz,k=key(ix,iz),p=node(ix,iz);if(visited.has(k)||!allowed(p)||avoid.some(a=>dist(a,p)<.18)||!candidateEdge(q.p,p,w))continue;const g=q.g+dist(q.p,p);if(g>=(cost.get(k)??Infinity))continue;cost.set(k,g);parents.set(k,id);positions.set(k,p);opens.push({ix,iz,p,g,f:g+dist(p,center)});}
 }return null;
}
export const unitTargets=(unit:'g13'|'g12'|'g11')=>LOWER_GF_ROOMS.filter(r=>r.unit===unit).map(r=>r.id);
export const startPreset=(unit:'g13'|'g12'|'g11')=>LOWER_GF_PRESETS[`${unit}_lounge`];

/** QA planning-only micro-alignment candidate. The returned target must be
 * reached via trusted ordinary movement, never by setting the camera. */
export function narrowAlignmentCandidate(start:XZ,unit:LowerGfUnitId,target:string,w:Obstacles,avoid:readonly XZ[]=[],desired?:XZ,goalTolerance=.45):XZ|null {
 if(unit!=='g11'||target!=='g11_st'||Math.abs(start[0]-7.15)>.65||start[1]<3.79||start[1]>4.584)return null;
 const p:XZ=[start[0],4.2],distance=dist(start,p);
 if(distance<.003||distance>.03000001||!roomAt(p,unit)||!candidateEdge(start,p,w))return null;
 if(!planCandidate(p,unit,target,w,avoid,desired,goalTolerance))return null;
 return p;
}
