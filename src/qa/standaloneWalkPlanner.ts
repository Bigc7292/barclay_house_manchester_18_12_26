import {TWO_BED_ROOMS,pointInPolygonXZ,findTwoBedRoomAt} from '../data/twoBedPlan';
import {walkMoveBlocked,circleBoxPenetration,type WalkCollisionBox} from '../utils/walkCollision';
export type XZ=[number,number];
export type World={boxes:readonly WalkCollisionBox[]};
const shell=[[-3.69,-3.86],[-1.32,-4.08],[-.02,-4.5],[-.02,-4.68],[2.69,-4.88],[3.63,-.82],[3.68,-.82],[3.68,4.56],[-3.5,4.56],[-3.5,-.15],[-3.59,-.15]] as const;
export const roomAt=(p:XZ)=>findTwoBedRoomAt(...p)?.id??null;
export const insideShell=(p:XZ)=>pointInPolygonXZ(...p,shell);
export const distance=(a:XZ,b:XZ)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const sourceEdge=(a:XZ,b:XZ,w:World)=>insideShell(b)&&!walkMoveBlocked(...a,b[0]-a[0],b[1]-a[1],w.boxes,.34,0);
export const penetrators=(p:XZ,w:World)=>w.boxes.filter(b=>(b.maxY??Infinity)>=.22&&(b.minY??-Infinity)<=1.72&&circleBoxPenetration(...p,.34,b)>0).map(b=>b.id);
export function route(start:XZ,roomId:string,w:World,avoid:XZ[]=[],goal?:XZ,tolerance=.20){
  const room=TWO_BED_ROOMS.find(r=>r.id===roomId);if(!room||!insideShell(start))return null;
  const target:XZ=goal??[...room.labelXZ],step=.10,round=(v:number)=>Math.round(v/step),key=(x:number,z:number)=>x+','+z;
  // The public room polygons are plan labels, not collision geometry. Permit the
  // continuous source-wall-bounded envelope between them; accept a room only
  // when actual centre AND eight 0.20m surrounding points are in its polygon.
  const inGoal=(p:XZ)=>pointInPolygonXZ(...p,room.polygonXZ)&&(!goal||distance(p,goal)<=tolerance)&&Array.from({length:8},(_,i)=>[p[0]+Math.cos(i*Math.PI/4)*.20,p[1]+Math.sin(i*Math.PI/4)*.20] as XZ).every(q=>pointInPolygonXZ(...q,room.polygonXZ));
  const sx=round(start[0]),sz=round(start[1]),root=key(sx,sz),seen=new Set<string>(),parents=new Map<string,string>(),pos=new Map<string,XZ>([[root,start]]),cost=new Map<string,number>([[root,0]]);
  const open=[{x:sx,z:sz,p:start,g:0,f:distance(start,target)}];
  // Bounded candidate only. Actual native ray/door decision supersedes it.
  while(open.length&&seen.size<12000){
    open.sort((a,b)=>b.f-a.f);const q=open.pop()!,id=key(q.x,q.z);if(seen.has(id))continue;seen.add(id);
    if(inGoal(q.p)){const ps=[q.p];let k=id;while(parents.has(k)){k=parents.get(k)!;ps.push(pos.get(k)!)}return {path:ps.reverse(),visited:seen.size};}
    for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      const x=q.x+dx,z=q.z+dz,p:XZ=[x*step,z*step],k=key(x,z),g=q.g+distance(q.p,p);
      if(seen.has(k)||g>=(cost.get(k)??Infinity)||avoid.some(a=>distance(a,p)<.12)||!sourceEdge(q.p,p,w))continue;
      pos.set(k,p);parents.set(k,id);cost.set(k,g);open.push({x,z,p,g,f:g+distance(p,target)});
    }
  }
  return null;
}
