/**
 * Offline Stage-1 source topology preflight. Uses existing app analytic
 * walkCollision implementation, never creates a scene or grants runtime PASS.
 * Caller supplies private canonical plan; never copy source-derived data to repo.
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { segmentCollisionBox, circleBoxPenetration, walkMoveBlocked, type WalkCollisionBox } from '../../src/utils/walkCollision';
type XZ=[number,number];
type Poly=XZ[];
type Wall={id:string;role:string;startXZ:XZ;endXZ:XZ;thicknessM:number|null};
type Opening={id:string;kind:string;wallId:string;t0:number;t1:number;hinge:string;sourceLeafPx?:XZ[]|null;prototypeClosedDirectionXZ?:XZ;prototypeOpenDirectionXZ?:XZ};
type Furn={id:string;kind:string;roomId:string;footprintXZ:Poly;heightM:number|null};
type Room={id:string;polygonXZ:Poly;label:string};
type Plan={layoutId:string;frame:{axis:string;metersPerPixel:number;originPixel:XZ};interiorEnvelope:{polygonXZ:Poly};walls:Wall[];openings:Opening[];rooms:Room[];furniture:Furn[]};
type Config={scale:number;partitionThicknessM:number;doorLeafThicknessM:number;cellM:number;entryRoomId:string;goals:{id:string;roomId:string;nearFurnitureId?:string;distanceM?:number}[]};
type Mode=Record<string,boolean>;
export const QA_WALL_RADIUS=.36,QA_FURNITURE_RADIUS=.34,QA_EYE_HEIGHT=1.55;
const INSIDE_EPS=1e-8;
function assert(ok:unknown,msg:string):asserts ok {if(!ok)throw new Error(msg);}
function isPoint(p:any):p is XZ{return Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);}
function polyValid(p:any):p is Poly{return Array.isArray(p)&&p.length>=3&&p.every(isPoint)&&Math.abs(p.reduce((a:number,v:XZ,i:number)=>a+v[0]*p[(i+1)%p.length][1]-p[(i+1)%p.length][0]*v[1],0))>INSIDE_EPS;}
function pointIn(p:XZ,poly:Poly){let b=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],c=poly[j];if((a[1]>p[1])!==(c[1]>p[1])&&p[0]<(c[0]-a[0])*(p[1]-a[1])/(c[1]-a[1])+a[0])b=!b;}return b;}
function bb(poly:Poly){return [Math.min(...poly.map(p=>p[0])),Math.min(...poly.map(p=>p[1])),Math.max(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[1]))];}
function rect(id:string,b:number[]):WalkCollisionBox{return {id,cx:(b[0]+b[2])/2,cz:(b[1]+b[3])/2,hx:(b[2]-b[0])/2,hz:(b[3]-b[1])/2};}
function unique(xs:{id:string}[],kind:string){const set=new Set(xs.map(x=>x.id));assert(set.size===xs.length&&xs.every(x=>typeof x.id==='string'&&x.id.length>0),kind+' invalid/duplicate IDs');}
function lineAt(a:XZ,b:XZ,t:number):XZ{return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
function scale(p:XZ,k:number):XZ{return [p[0]*k,p[1]*k];}
function localSource(p:XZ,frame:Plan['frame'],k:number):XZ{return [(p[0]-frame.originPixel[0])*frame.metersPerPixel*k,(p[1]-frame.originPixel[1])*frame.metersPerPixel*k];}
function bboxDistance(p:XZ,b:number[]){return Math.hypot(Math.max(0,b[0]-p[0],p[0]-b[2]),Math.max(0,b[1]-p[1],p[1]-b[3]));}
function orthogonalRects(id:string,poly:Poly):WalkCollisionBox[]{
 // Counter L-shaped footprint stays L, rather than one false obstructing AABB.
 assert(poly.every((p,i)=>Math.abs(p[0]-poly[(i+1)%poly.length][0])<1e-7||Math.abs(p[1]-poly[(i+1)%poly.length][1])<1e-7),'non-orthogonal counter requires explicit source boxes');
 const xs=[...new Set(poly.map(p=>p[0]))].sort((a,b)=>a-b),zs=[...new Set(poly.map(p=>p[1]))].sort((a,b)=>a-b),boxes:WalkCollisionBox[]=[];
 for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++)if(pointIn([(xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2],poly))boxes.push(rect(id+':'+i+','+j,[xs[i],zs[j],xs[i+1],zs[j+1]]));
 assert(boxes.length,'counter has no rectangles');return boxes;
}
export function buildScenario(plan:Plan,config:Config,mode:Mode){
 const k=config.scale;
 assert(plan.frame.axis==='x-right-z-down-y-up','coordinate frame mismatch');
 assert(isPoint(plan.frame.originPixel)&&Number.isFinite(plan.frame.metersPerPixel)&&plan.frame.metersPerPixel>0,'bad source frame');
 assert(Number.isFinite(k)&&k>0&&k<=3,'invalid explicit scale');
 assert(Number.isFinite(config.partitionThicknessM)&&config.partitionThicknessM>0&&config.partitionThicknessM<=.5,'unknown partition hypothesis required');
 assert(Number.isFinite(config.doorLeafThicknessM)&&config.doorLeafThicknessM>0&&config.doorLeafThicknessM<=.25,'unknown door-thickness hypothesis required');
 assert(Number.isFinite(config.cellM)&&config.cellM>=.015&&config.cellM<=.05,'precision grid must be .015–.05 m');
 assert(polyValid(plan.interiorEnvelope.polygonXZ),'invalid interior envelope');
 unique(plan.walls,'walls');unique(plan.openings,'openings');unique(plan.rooms,'rooms');unique(plan.furniture,'furniture');unique(config.goals,'goals');
 assert(plan.rooms.every(r=>polyValid(r.polygonXZ)),'bad room polygon');
 assert(plan.walls.every(w=>isPoint(w.startXZ)&&isPoint(w.endXZ)&&Math.hypot(w.startXZ[0]-w.endXZ[0],w.startXZ[1]-w.endXZ[1])>.05),'invalid wall');
 for(const o of plan.openings){assert(plan.walls.some(w=>w.id===o.wallId)&&['door','window','passage'].includes(o.kind)&&o.t0>=0&&o.t0<o.t1&&o.t1<=1,'invalid opening '+o.id);}
 for(const d of plan.openings.filter(o=>o.kind==='door'))assert(typeof mode[d.id]==='boolean','explicit door state required: '+d.id);
 const walls:WalkCollisionBox[]=[],leaves:WalkCollisionBox[]=[],furniture:WalkCollisionBox[]=[];
 const roomPolys=new Map(plan.rooms.map(r=>[r.id,r.polygonXZ.map(p=>scale(p,k))]));
 const furnBounds=new Map<string,number[]>();
 for(const w of plan.walls){
   const a=scale(w.startXZ,k),b=scale(w.endXZ,k),t=(w.thicknessM??config.partitionThicknessM)*k+.06; // same analytic wall margin as existing app
   assert(t>.06&&t<2,'invalid wall thickness');
   const os=plan.openings.filter(o=>o.wallId===w.id&&(o.kind==='door'||o.kind==='passage')).sort((a,b)=>a.t0-b.t0);
   let cursor=0;for(const o of os){assert(o.t0>=cursor-INSIDE_EPS,'overlapping openings');if(o.t0>cursor+INSIDE_EPS){const x=lineAt(a,b,cursor),z=lineAt(a,b,o.t0);walls.push(segmentCollisionBox(w.id+':'+cursor,...x,...z,t));}cursor=o.t1;
      if(o.kind==='door'){
        let p: XZ,q:XZ;
        if(mode[o.id]){
          if(o.prototypeOpenDirectionXZ){assert(isPoint(o.prototypeOpenDirectionXZ)&&Math.abs(Math.hypot(...o.prototypeOpenDirectionXZ)-1)<1e-6&&['start','end'].includes(o.hinge),'invalid explicit prototype leaf direction');p=lineAt(a,b,o.hinge==='start'?o.t0:o.t1);const len=Math.hypot(b[0]-a[0],b[1]-a[1])*(o.t1-o.t0);q=[p[0]+o.prototypeOpenDirectionXZ[0]*len,p[1]+o.prototypeOpenDirectionXZ[1]*len];}
          else{assert(o.sourceLeafPx?.length===2&&o.sourceLeafPx.every(isPoint),'unknown source opened leaf');p=localSource(o.sourceLeafPx[0],plan.frame,k);q=localSource(o.sourceLeafPx[1],plan.frame,k);}
        } else {p=lineAt(a,b,o.t0);q=lineAt(a,b,o.t1);}
        leaves.push(segmentCollisionBox(o.id+':'+(mode[o.id]?'open':'closed'),...p,...q,config.doorLeafThicknessM*k));
      }
   }
   if(cursor<1-INSIDE_EPS){const p=lineAt(a,b,cursor);walls.push(segmentCollisionBox(w.id+':'+cursor,...p,...b,t));}
 }
 for(const f of plan.furniture){
   assert(polyValid(f.footprintXZ),'invalid furniture polygon '+f.id);
   const poly=f.footprintXZ.map(p=>scale(p,k)); const b=bb(poly);furnBounds.set(f.id,b);
   if(f.kind==='hob'||f.kind==='sink'){
     const counter=plan.furniture.find(x=>x.roomId===f.roomId&&x.kind==='counter');
     assert(counter&&pointIn([(b[0]+b[2])/2,(b[1]+b[3])/2],counter.footprintXZ.map(p=>scale(p,k))),'fixture not on counter: '+f.id);
     continue; // physically represented by the counter base, not a second exclusion volume
   }
   // Unknown Y, preserve conservative full body obstacle rather than assuming any furniture noncolliding.
   if(f.kind==='counter')furniture.push(...orthogonalRects(f.id,poly));else furniture.push(rect(f.id,b));
 }
 return {floor:plan.interiorEnvelope.polygonXZ.map(p=>scale(p,k)),walls,leaves,furniture,roomPolys,furnBounds};
}
function axes(b:WalkCollisionBox):XZ[]{const r=b.rotY??0;return [[Math.cos(r),-Math.sin(r)],[Math.sin(r),Math.cos(r)]];}
function intersects2D(a:WalkCollisionBox,b:WalkCollisionBox){const ax=axes(a),bx=axes(b),d:XZ=[b.cx-a.cx,b.cz-a.cz];for(const n of [...ax,...bx]){const dot=(u:XZ,v:XZ)=>u[0]*v[0]+u[1]*v[1];const ar=a.hx*Math.abs(dot(ax[0],n))+a.hz*Math.abs(dot(ax[1],n)),br=b.hx*Math.abs(dot(bx[0],n))+b.hz*Math.abs(dot(bx[1],n));if(Math.abs(dot(d,n))>ar+br+1e-8)return false;}return true;}
/** Approximate source leaf mutual sweep only, not the native door-controller
 * behavior. A blocker is a sequencing/natural movement question, not a demand
 * to force open both leaves or remove the wall. Unknown frame/height remain HOLD. */
export function checkDoorSequence(plan:Plan,config:Config,mode:Mode){
 const s=buildScenario(plan,config,mode),k=config.scale;
 return plan.openings.filter(o=>o.kind==='door').map(o=>{
   const w=plan.walls.find(w=>w.id===o.wallId)!;assert(o.hinge==='start'||o.hinge==='end','unknown door hinge '+o.id);assert(o.sourceLeafPx?.length===2,'unknown source leaf '+o.id);
   const a=scale(w.startXZ,k),b=scale(w.endXZ,k),p=lineAt(a,b,o.hinge==='start'?o.t0:o.t1),q=lineAt(a,b,o.hinge==='start'?o.t1:o.t0);
   const op=localSource(o.sourceLeafPx![0],plan.frame,k),oq=localSource(o.sourceLeafPx![1],plan.frame,k),length=Math.hypot(q[0]-p[0],q[1]-p[1]);
   // Source leaf must reasonably map to own hinge; the adapter does not relocate it.
   const hingeOffset=Math.hypot(op[0]-p[0],op[1]-p[1]);
   const closedYaw=Math.atan2(q[1]-p[1],q[0]-p[0]),openYaw=o.prototypeOpenDirectionXZ?Math.atan2(o.prototypeOpenDirectionXZ[1],o.prototypeOpenDirectionXZ[0]):Math.atan2(oq[1]-op[1],oq[0]-op[0]),delta=Math.atan2(Math.sin(openYaw-closedYaw),Math.cos(openYaw-closedYaw));
   const steps=Math.max(1,Math.ceil(Math.abs(delta)/(2*Math.PI/180)));let mutual:any=null;
   const other=s.leaves.filter(b=>!b.id.startsWith(o.id+':'));
   for(let i=0;i<=steps&&!mutual;i++){const ang=closedYaw+delta*i/steps;const leaf=segmentCollisionBox(o.id,...p,p[0]+Math.cos(ang)*length,p[1]+Math.sin(ang)*length,config.doorLeafThicknessM*k);const hit=other.find(b=>intersects2D(leaf,b));if(hit)mutual={other:hit.id,angleDeg:delta*i/steps*180/Math.PI};}
   return {id:o.id,status:mutual?'SOURCE_MUTUAL_SWEEP_HOLD':'NO_MUTUAL_OVERLAP_IN_APPROX_SWEEP',hingeOffsetM:hingeOffset,mutual,qualification:'Symbolic leaf and centerline swing only; real frame, thickness, obstruction, walker and sequential trusted interaction mandatory.'};
 });
}
export function checkScenario(plan:Plan,config:Config,mode:Mode){
 const s=buildScenario(plan,config,mode),wall=[...s.walls,...s.leaves],f=s.furniture,box=bb(s.floor),cell=config.cellM;
 const nX=Math.ceil((box[2]-box[0])/cell)+1,nZ=Math.ceil((box[3]-box[1])/cell)+1;assert(nX*nZ<=300000,'grid too large; do not resample secretly');
 const point=(i:number):XZ=>[box[0]+i%nX*cell,box[1]+Math.floor(i/nX)*cell];
 const clear=(p:XZ)=>pointIn(p,s.floor)&&wall.every(b=>circleBoxPenetration(...p,QA_WALL_RADIUS,b)<=0)&&f.every(b=>circleBoxPenetration(...p,QA_FURNITURE_RADIUS,b)<=0);
 const valid=new Uint8Array(nX*nZ);const entry=s.roomPolys.get(config.entryRoomId);assert(entry,'missing entry room');
 const entries:number[]=[];for(let i=0;i<valid.length;i++){const p=point(i);if(clear(p)){valid[i]=1;if(pointIn(p,entry))entries.push(i);}}
 // Do not teleport between disconnected entry fragments; require one actual candidate component.
 const centre:XZ=[entry.reduce((a,p)=>a+p[0],0)/entry.length,entry.reduce((a,p)=>a+p[1],0)/entry.length];
 entries.sort((a,b)=>Math.hypot(point(a)[0]-centre[0],point(a)[1]-centre[1])-Math.hypot(point(b)[0]-centre[0],point(b)[1]-centre[1]));
 const visited=new Uint8Array(valid.length),parent=new Int32Array(valid.length);parent.fill(-1);const queue:number[]=[];
 if(entries.length){const root=entries[0];queue.push(root);visited[root]=1;}
 const edge=(a:XZ,b:XZ)=>pointIn([(a[0]+b[0])/2,(a[1]+b[1])/2],s.floor)&&!walkMoveBlocked(...a,b[0]-a[0],b[1]-a[1],wall,QA_WALL_RADIUS,0)&&!walkMoveBlocked(...a,b[0]-a[0],b[1]-a[1],f,QA_FURNITURE_RADIUS,0);
 for(let h=0;h<queue.length;h++){const i=queue[h],x=i%nX,z=Math.floor(i/nX),a=point(i);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const xx=x+dx,zz=z+dz,j=zz*nX+xx;if(xx<0||xx>=nX||zz<0||zz>=nZ||!valid[j]||visited[j])continue;const b=point(j);if(!edge(a,b)||!edge(b,a))continue;visited[j]=1;parent[j]=i;queue.push(j);}}
 const goals=config.goals.map(g=>{const room=s.roomPolys.get(g.roomId);assert(room,'unknown goal room');const b=g.nearFurnitureId?s.furnBounds.get(g.nearFurnitureId):null;assert(!g.nearFurnitureId||b,'unknown goal furniture');const qualifies=(p:XZ)=>pointIn(p,room)&&(!b||bboxDistance(p,b)<=(g.distanceM??.85));
    let candidate=-1,free=0,reached=0;for(let i=0;i<valid.length;i++){if(valid[i]&&qualifies(point(i))){free++;if(visited[i]){reached++;if(candidate<0)candidate=i;}}}
    const path:XZ[]=[];if(candidate>=0){let i=candidate;while(i>=0){path.push(point(i));i=parent[i];}path.reverse();}
    return {id:g.id,status:candidate>=0?'SOURCE_ROUTE_CANDIDATE':'HOLD',freeStances:free,reachableStances:reached,path};});
 return {qualification:'Source-only conservative candidate, not actual browser PASS or certified scale. Unknown/assumed Y, door frames/angles, mesh rays and real controls unverified.',doorGeometry:plan.openings.some(o=>o.prototypeOpenDirectionXZ)?'explicit provisional prototype direction':'source drawn leaf symbol',mode,cellM:cell,scale:config.scale,entryCandidate:queue.length?point(queue[0]):null,totalValidCells:valid.reduce((a,b)=>a+b,0),reachableCells:queue.length,goals,doorSequence:checkDoorSequence(plan,config,mode)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [planPath,configPath,outputPath]=process.argv.slice(2);assert(planPath&&configPath,'usage: node --import tsx check-native-walk-candidate.mts PRIVATE_PLAN PRIVATE_CONFIG [PRIVATE_OUTPUT]');
 const plan=JSON.parse(fs.readFileSync(planPath,'utf8')) as Plan;const input=JSON.parse(fs.readFileSync(configPath,'utf8')) as {config:Config;modes:Mode[]};assert(input.modes?.length>0,'explicit state scenarios required');
 const report=input.modes.map(mode=>checkScenario(plan,input.config,mode));const payload=JSON.stringify(report,null,2);
 if(outputPath)fs.writeFileSync(outputPath,payload);else process.stdout.write(payload+'\n');
}
