import type {IndependentLayoutV1,XZ} from './independentLayout';
import {segmentCollisionBox,circleBoxPenetration,walkMoveBlocked,type WalkCollisionBox} from '../utils/walkCollision';
export const BODY_WALL_RADIUS=.36,BODY_FURNITURE_RADIUS=.34;
type P=readonly XZ[];
export type SharedWalkSource={innerSourcePx:P;openings:readonly {id:string;sourceLeafPx:P|null}[]};
const add=(a:XZ,b:XZ,t=1):XZ=>[a[0]+t*b[0],a[1]+t*b[1]],sub=(a:XZ,b:XZ):XZ=>[a[0]-b[0],a[1]-b[1]],dot=(a:XZ,b:XZ)=>a[0]*b[0]+a[1]*b[1];
const norm=(a:XZ):XZ=>{const l=Math.hypot(...a);if(l<1e-8)throw Error('degenerate line');return [a[0]/l,a[1]/l];};
function inside(p:XZ,poly:P){let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],c=poly[j];if((a[1]>p[1])!==(c[1]>p[1])&&p[0]<(c[0]-a[0])*(p[1]-a[1])/(c[1]-a[1])+a[0])b=!b;}return b;}
const areaSign=(poly:P)=>Math.sign(poly.reduce((s,p,i)=>s+p[0]*poly[(i+1)%poly.length][1]-p[1]*poly[(i+1)%poly.length][0],0));
/** Conservative minimum enclosing rectangle among traced edge directions; never use an oblique counter's enlarged axis-aligned AABB. */
export function enclosingOrientedBox(id:string,poly:P):WalkCollisionBox{
 if(poly.length<3)throw Error('footprint has no area');let best:{area:number;box:WalkCollisionBox}|null=null;
 for(let i=0;i<poly.length;i++){const u=norm(sub(poly[(i+1)%poly.length],poly[i])),v:XZ=[-u[1],u[0]];const us=poly.map(p=>dot(p,u)),vs=poly.map(p=>dot(p,v));const lo=Math.min(...us),hi=Math.max(...us),a=Math.min(...vs),b=Math.max(...vs),cx=(lo+hi)/2,cz=(a+b)/2;const box={id,cx:u[0]*cx+v[0]*cz,cz:u[1]*cx+v[1]*cz,hx:(hi-lo)/2,hz:(b-a)/2,rotY:-Math.atan2(u[1],u[0])};if(box.hx<1e-8||box.hz<1e-8)continue;const area=(hi-lo)*(b-a);if(!best||area<best.area-1e-10)best={area,box};}
 if(!best)throw Error('no enclosing rectangle');return best.box;
}
export function sharedWalkPreflight(l:IndependentLayoutV1,source:SharedWalkSource,entryDoorId:string,assumptions:{partitionThicknessM:number;leafThicknessM:number;cellM:number},footprintOverride?:ReadonlyMap<string,P>,doorStates?:Readonly<Record<string,boolean>>){
 if(l.status!=='draft')throw Error('private draft only');if(![assumptions.partitionThicknessM,assumptions.leafThicknessM,assumptions.cellM].every(Number.isFinite)||assumptions.partitionThicknessM<=0||assumptions.leafThicknessM<=0||assumptions.cellM<.015||assumptions.cellM>.05)throw Error('explicit bounded assumptions required');
 const m=(p:XZ):XZ=>[(p[0]-l.frame.originPixel[0])*l.frame.metersPerPixel,(p[1]-l.frame.originPixel[1])*l.frame.metersPerPixel];const floor=source.innerSourcePx.map(m);if(floor.length<3)throw Error('missing source inner envelope');
 const walls:WalkCollisionBox[]=[],furniture:WalkCollisionBox[]=[];const inward=areaSign(l.perimeter.polygonXZ);
 for(const w of l.walls){const dir=norm(sub(w.endXZ,w.startXZ)),th=w.thicknessM??assumptions.partitionThicknessM;let a=w.startXZ,b=w.endXZ;
  if(w.role==='perimeter'&&w.referenceLine==='exterior-face'){const n:XZ=[-dir[1]*inward,dir[0]*inward];a=add(a,n,th/2);b=add(b,n,th/2);}const vec=sub(b,a),os=l.openings.filter(o=>o.wallId===w.id&&(o.kind==='door'||o.kind==='opening')).sort((x,y)=>x.t0-y.t0);let cursor=0;
  for(const o of os){if(o.t0>cursor+1e-8){const p=add(a,vec,cursor),q=add(a,vec,o.t0);walls.push(segmentCollisionBox(w.id+':'+cursor,...p,...q,th+.06));}cursor=o.t1;
   if(o.kind==='door'){const leaf=source.openings.find(x=>x.id===o.id)?.sourceLeafPx;if(!leaf||leaf.length!==2)throw Error('missing visible source leaf '+o.id);if(doorStates?.[o.id]===false){const p=add(a,vec,o.t0),q=add(a,vec,o.t1);walls.push(segmentCollisionBox(o.id+':candidate-closed',...p,...q,assumptions.leafThicknessM));}else walls.push(segmentCollisionBox(o.id+':drawn-open',...m(leaf[0]),...m(leaf[1]),assumptions.leafThicknessM));}}
  if(cursor<1-1e-8){const p=add(a,vec,cursor);walls.push(segmentCollisionBox(w.id+':'+cursor,...p,...b,th+.06));}
 }
 for(const f of l.fixtures){if(f.collidable===false)continue;if(!f.footprintXZ)throw Error('missing conservative footprint '+f.id);furniture.push(enclosingOrientedBox(f.id,footprintOverride?.get(f.id)??f.footprintXZ));}
 const entry=l.openings.find(x=>x.id===entryDoorId),ew=l.walls.find(x=>x.id===entry?.wallId);if(!entry||!ew||entry.connects?.[1]!=='outside'||ew.role!=='perimeter')throw Error('explicit actual entry needed');const v=sub(ew.endXZ,ew.startXZ),dir=norm(v),n:XZ=[-dir[1]*inward,dir[0]*inward],mid=add(ew.startXZ,v,(entry.t0+entry.t1)/2),target=add(mid,n,.55);
 const clear=(p:XZ)=>inside(p,floor)&&walls.every(b=>circleBoxPenetration(...p,BODY_WALL_RADIUS,b)<=0)&&furniture.every(b=>circleBoxPenetration(...p,BODY_FURNITURE_RADIUS,b)<=0);
 const cell=assumptions.cellM,x0=Math.min(...floor.map(p=>p[0])),z0=Math.min(...floor.map(p=>p[1])),nx=Math.ceil((Math.max(...floor.map(p=>p[0]))-x0)/cell)+1,nz=Math.ceil((Math.max(...floor.map(p=>p[1]))-z0)/cell)+1; if(nx*nz>300000)throw Error('bounded grid exceeded');const point=(i:number):XZ=>[x0+i%nx*cell,z0+Math.floor(i/nx)*cell],valid=new Uint8Array(nx*nz),visited=new Uint8Array(nx*nz);let spawn=-1,sd=Infinity;
 // Root must be near the actual inner side of the entrance, never any unrelated fragment of the entry zone.
 for(let i=0;i<valid.length;i++){const p=point(i);if(!clear(p))continue;valid[i]=1;const inwardDistance=dot(sub(p,mid),n),along=Math.abs(dot(sub(p,mid),dir));const d=Math.hypot(...sub(p,target));if(inwardDistance>=.36&&inwardDistance<=.85&&along<=.28&&d<sd){sd=d;spawn=i;}}
 const q:number[]=[];if(spawn>=0){q.push(spawn);visited[spawn]=1;}const edge=(a:XZ,b:XZ)=>inside([(a[0]+b[0])/2,(a[1]+b[1])/2],floor)&&!walkMoveBlocked(...a,b[0]-a[0],b[1]-a[1],walls,BODY_WALL_RADIUS,0)&&!walkMoveBlocked(...a,b[0]-a[0],b[1]-a[1],furniture,BODY_FURNITURE_RADIUS,0);
 for(let h=0;h<q.length;h++){const i=q[h],x=i%nx,z=Math.floor(i/nx),a=point(i);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const xx=x+dx,zz=z+dz,j=zz*nx+xx;if(xx<0||xx>=nx||zz<0||zz>=nz||!valid[j]||visited[j])continue;const b=point(j);if(!edge(a,b)||!edge(b,a))continue;visited[j]=1;q.push(j);}}
 const zones=l.rooms.map(r=>{let safe=0,reached=0;for(let i=0;i<valid.length;i++)if(valid[i]&&inside(point(i),r.polygonXZ)){safe++;if(visited[i])reached++;}return {id:r.id,safeCenters:safe,reachableCenters:reached,status:reached?'CPU_CANDIDATE':'HOLD'};});
 const fixtureApproaches=furniture.map(b=>({id:b.id,reachableCenters:q.filter(i=>{const p=point(i);return circleBoxPenetration(...p,.9,b)>=0;}).length}));
 return {layoutId:l.layoutId,spawnFound:spawn>=0,spawnDistanceFromTargetM:spawn>=0?sd:null,grid:[nx,nz],cellM:cell,bodyRadiiM:{wall:BODY_WALL_RADIUS,furniture:BODY_FURNITURE_RADIUS},obstacles:{walls:walls.length,fixtures:furniture.length},reachableCenters:q.length,zones,fixtureApproaches,doorStates:doorStates??'source drawn open leaves',footprintQualification:footprintOverride?'explicit private fitted alternative; source geometry immutable':'nominal source footprint',qualification:'Existing native analytic OBB/circle swept checks on draft conservative envelopes, drawn open leaf poses and assumed partition thickness; not real native browser or actual exterior crossing. No collision radius lowered.'};
}
