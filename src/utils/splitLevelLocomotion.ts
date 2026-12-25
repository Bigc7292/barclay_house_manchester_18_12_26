import {circleBoxPenetration, walkMoveBlocked, type WalkCollisionBox} from './walkCollision';

/** Opt-in independent layout locomotion. Does not alter existing planar viewers, source dimensions or collision radii. */
export const SPLIT_WALK = Object.freeze({wallRadius:.36,furnitureRadius:.34,eyeM:1.55,maxInputSpeedMps:2.2,maxFrameSeconds:.05,maxSweepM:.0125,maxRiseM:.1750001,maxEyeSpeedMps:2.8});
export type XZ = readonly [number,number];
export type FloorBand = {id:string;level:string;boundsXZ:readonly [number,number,number,number];floorY:number};
export type StairPortal = {id:string;levels:readonly [string,string];axis:'x'|'z';at:number;span:readonly [number,number]};
export type SplitLevelConfig = {qualification:'illustrative-unmeasured'|'surveyed-verified';bands:readonly FloorBand[];portals:readonly StairPortal[];sourceEvidence:string;requireMeshSweep?:boolean};
export type SplitObstacleSet = {walls:readonly WalkCollisionBox[];furniture:readonly WalkCollisionBox[];guards:readonly WalkCollisionBox[];dynamic?:readonly WalkCollisionBox[]};
/** Callback must include real mesh walls, guards, furniture, closed/dynamic leaves, and use floor-relative ray heights at both supplied support levels. Support meshes are separately handled by the band contract. */
export type MeshSweepRequest = {fromXZ:XZ;toXZ:XZ;fromFloorY:number;toFloorY:number;fromLevel:string;toLevel:string};
export type MeshSweep = (request:MeshSweepRequest)=>boolean;
export type SplitWalkPose = {x:number;z:number;floorY:number;eyeY:number;level:string;bandId:string;qualification:SplitLevelConfig['qualification']};
export type SplitBlockReason = 'invalid-input'|'unsupported-floor'|'unsafe-edge'|'wall-or-guard'|'furniture-or-action'|'mesh-blocked'|'mesh-sweep-required';
export type SplitAdvance = {pose:SplitWalkPose;acceptedDistanceM:number;blocked:SplitBlockReason|null;transitions:readonly {portalId:string;from:string;to:string;atXZ:XZ}[];settling:boolean};
const EPS=1e-8;
const finite=(n:number)=>Number.isFinite(n)&&Math.abs(n)<10000;
const overlap=(a:number,b:number,c:number,d:number)=>Math.min(b,d)-Math.max(a,c);
const inside=(p:XZ,b:FloorBand)=>p[0]>=b.boundsXZ[0]-EPS&&p[0]<=b.boundsXZ[2]+EPS&&p[1]>=b.boundsXZ[1]-EPS&&p[1]<=b.boundsXZ[3]+EPS;
const lerp=(a:XZ,b:XZ,t:number):XZ=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const near=(a:number,b:number)=>Math.abs(a-b)<1e-7;
function deepConfig(raw:SplitLevelConfig):SplitLevelConfig {
 return {qualification:raw.qualification,sourceEvidence:raw.sourceEvidence,requireMeshSweep:!!raw.requireMeshSweep,bands:raw.bands.map(b=>({...b,boundsXZ:[...b.boundsXZ] as [number,number,number,number]})),portals:raw.portals.map(p=>({...p,levels:[...p.levels] as [string,string],span:[...p.span] as [number,number]}))};
}
export function validateSplitLevelConfig(raw:SplitLevelConfig):readonly string[] {
 const issues:string[]=[];if(!raw||!['illustrative-unmeasured','surveyed-verified'].includes(raw.qualification)||typeof raw.sourceEvidence!=='string'||!raw.sourceEvidence.trim())return ['explicit vertical evidence qualification required'];
 if(!Array.isArray(raw.bands)||!raw.bands.length||!Array.isArray(raw.portals))return ['floor bands/portals required'];
 const levels=new Map<string,number>(),ids=new Set<string>();
 for(const b of raw.bands){if(!b.id||ids.has(b.id)||!b.level||!finite(b.floorY)||!Array.isArray(b.boundsXZ)||b.boundsXZ.length!==4||!b.boundsXZ.every(finite)||b.boundsXZ[2]-b.boundsXZ[0]<.001||b.boundsXZ[3]-b.boundsXZ[1]<.001){issues.push('invalid floor band');continue;}ids.add(b.id);
  if(levels.has(b.level)&&!near(levels.get(b.level)!,b.floorY))issues.push('same level has inconsistent heights');levels.set(b.level,b.floorY);
 }
 if(issues.length)return issues;
 for(let i=0;i<raw.bands.length;i++)for(let j=i+1;j<raw.bands.length;j++){const a=raw.bands[i],b=raw.bands[j];if(a.level!==b.level&&overlap(a.boundsXZ[0],a.boundsXZ[2],b.boundsXZ[0],b.boundsXZ[2])>EPS&&overlap(a.boundsXZ[1],a.boundsXZ[3],b.boundsXZ[1],b.boundsXZ[3])>EPS)issues.push('overlapping different-height floor bands');}
 const portalIds=new Set<string>();
 for(const p of raw.portals){if(!p.id||portalIds.has(p.id)||!Array.isArray(p.levels)||p.levels.length!==2||p.levels[0]===p.levels[1]||!p.levels.every((l:string)=>levels.has(l))||!['x','z'].includes(p.axis)||!finite(p.at)||!Array.isArray(p.span)||p.span.length!==2||!p.span.every(finite)||p.span[1]-p.span[0]<2*SPLIT_WALK.wallRadius){issues.push('invalid portal or insufficient body width');continue;}portalIds.add(p.id);
  const rise=Math.abs(levels.get(p.levels[0])!-levels.get(p.levels[1])!);if(rise<EPS||rise>SPLIT_WALK.maxRiseM)issues.push('nonadjacent or excessive stair riser');
  const i=p.axis==='x'?0:1,j=1-i;
  const ab=raw.bands.filter(b=>b.level===p.levels[0]),bb=raw.bands.filter(b=>b.level===p.levels[1]);
  const touch=ab.some(a=>bb.some(b=>{const q=a.boundsXZ,r=b.boundsXZ;const opposite=(near(q[i+2],p.at)&&near(r[i],p.at))||(near(r[i+2],p.at)&&near(q[i],p.at));return opposite&&p.span[0]>=Math.max(q[j],r[j])-EPS&&p.span[1]<=Math.min(q[j+2],r[j+2])+EPS;}));
  if(!touch)issues.push('portal not on exact touching floor edges');
 }
 return issues;
}
function surfaceAt(config:SplitLevelConfig,p:XZ,preferred?:string):FloorBand|undefined {
 const q=config.bands.filter(b=>inside(p,b));return q.find(b=>b.level===preferred)??q[0];
}
function verticalOverlap(box:WalkCollisionBox, floor:number){return (box.maxY===undefined||box.maxY>=floor+.22)&&(box.minY===undefined||box.minY<=floor+1.72);}
function validBoxes(boxes:readonly WalkCollisionBox[]){return Array.isArray(boxes)&&boxes.every(b=>typeof b.id==='string'&&b.id.length>0&&[b.cx,b.cz,b.hx,b.hz,b.rotY??0].every(finite)&&b.hx>0&&b.hz>0&&(b.minY===undefined||finite(b.minY))&&(b.maxY===undefined||finite(b.maxY))&&(b.minY===undefined||b.maxY===undefined||b.minY<=b.maxY));}
function occupied(p:XZ,floor:number,boxes:readonly WalkCollisionBox[],radius:number){return boxes.some(b=>verticalOverlap(b,floor)&&circleBoxPenetration(p[0],p[1],radius,b)>EPS);}
function portalAt(config:SplitLevelConfig,a:FloorBand,b:FloorBand,cross:XZ):StairPortal|undefined {
 if(a.level===b.level)return undefined;return config.portals.find(p=>p.levels.includes(a.level)&&p.levels.includes(b.level)&&near(cross[p.axis==='x'?0:1],p.at)&&cross[p.axis==='x'?1:0]>=p.span[0]+SPLIT_WALK.wallRadius-EPS&&cross[p.axis==='x'?1:0]<=p.span[1]-SPLIT_WALK.wallRadius+EPS);
}
/** Create one new navigator per explicit enter-Walk action. No setPose/teleport API. The caller must derive initial stance from source-bound entry search. */
export function createSplitLevelNavigator(raw:SplitLevelConfig, initial:XZ, initialLevel:string, obstacles:SplitObstacleSet) {
 const issues=validateSplitLevelConfig(raw);if(issues.length)throw new Error(issues.join('; '));const config=deepConfig(raw);
 function checkBoxes(o:SplitObstacleSet){return !!o&&validBoxes(o.walls)&&validBoxes(o.furniture)&&validBoxes(o.guards)&&validBoxes(o.dynamic??[]);}
 if(!checkBoxes(obstacles))throw new Error('invalid collision input');
 if(!Array.isArray(initial)||initial.length!==2||!initial.every(finite))throw new Error('invalid entry stance');
 let pos:XZ=[initial[0],initial[1]],band=surfaceAt(config,pos,initialLevel);if(!band||band.level!==initialLevel)throw new Error('entry stance unsupported');
 const fixedWalls=[...obstacles.walls,...obstacles.guards].map(b=>({...b})),fixedFurn=obstacles.furniture.map(b=>({...b}));
 const initialWalls=fixedWalls,initialFurn=[...fixedFurn,...(obstacles.dynamic??[])];
 if(occupied(pos,band.floorY,initialWalls,SPLIT_WALK.wallRadius)||occupied(pos,band.floorY,initialFurn,SPLIT_WALK.furnitureRadius))throw new Error('entry stance overlaps obstacles');
 let eyeY=band.floorY+SPLIT_WALK.eyeM;
 const pose=():SplitWalkPose=>({x:pos[0],z:pos[1],floorY:band!.floorY,eyeY,level:band!.level,bandId:band!.id,qualification:config.qualification});
 const blockedResult=(blocked:SplitBlockReason):SplitAdvance=>({pose:pose(),acceptedDistanceM:0,blocked,transitions:[],settling:Math.abs(eyeY-(band!.floorY+SPLIT_WALK.eyeM))>1e-5});
 /** A frame receives only desired horizontal movement direction (unit-normalized if larger), time, live collision boxes and optional exact mesh veto. No absolute target. */
 function advance(direction:XZ,seconds:number,live:SplitObstacleSet=obstacles,meshSweep?:MeshSweep):SplitAdvance {
  if(!Array.isArray(direction)||direction.length!==2||!direction.every(finite)||!Number.isFinite(seconds)||seconds<0||!checkBoxes(live))return blockedResult('invalid-input');
  if(config.requireMeshSweep&&!meshSweep)return blockedResult('mesh-sweep-required');
  const dedup=(fixed:readonly WalkCollisionBox[],current:readonly WalkCollisionBox[])=>{const sig=(b:WalkCollisionBox)=>[b.id,b.cx,b.cz,b.hx,b.hz,b.rotY??0,b.minY??'',b.maxY??''].join('|');const known=new Set(fixed.map(sig));return [...fixed,...current.filter(b=>!known.has(sig(b)))];};
  // Static authored colliders cannot disappear because a caller passes an empty live list. New blockers append; only dynamic leaf list is replaceable.
  const walls=dedup(fixedWalls,[...live.walls,...live.guards]),furn=[...dedup(fixedFurn,live.furniture),...(live.dynamic??[])],dt=Math.min(seconds,SPLIT_WALK.maxFrameSeconds),n=Math.max(1,Math.hypot(...direction)),dx=direction[0]/n*SPLIT_WALK.maxInputSpeedMps*dt,dz=direction[1]/n*SPLIT_WALK.maxInputSpeedMps*dt,steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/SPLIT_WALK.maxSweepM));
  let blocked:SplitBlockReason|null=null,distance=0;const frameStart=pos,frameBand=band!;const meshRequests:MeshSweepRequest[]=[];const transitions:{portalId:string;from:string;to:string;atXZ:XZ}[]=[];
  const sweep=(a:XZ,b:XZ,fa:FloorBand,fb:FloorBand):SplitBlockReason|null=>{
   const delta:XZ=[b[0]-a[0],b[1]-a[1]];
   const floors=[fa.floorY,fb.floorY,eyeY-SPLIT_WALK.eyeM];
   // Conservative union of current support, destination support and smoothed eye/body height. No smaller radii.
   for(const floor of floors){if(occupied(b,floor,walls,SPLIT_WALK.wallRadius)||walkMoveBlocked(a[0],a[1],delta[0],delta[1],walls,SPLIT_WALK.wallRadius,floor))return'wall-or-guard';if(occupied(b,floor,furn,SPLIT_WALK.furnitureRadius)||walkMoveBlocked(a[0],a[1],delta[0],delta[1],furn,SPLIT_WALK.furnitureRadius,floor))return'furniture-or-action';}
   return null;
  };
  for(let i=0;i<steps&&Math.hypot(dx,dz)>EPS;i++){
   const a=pos,b:XZ=[a[0]+dx/steps,a[1]+dz/steps];const cuts=[0,1];
   // Exact rectangle-edge events prevent even a substep jumping over a tiny unsupported gap or intermediate level.
   for(const f of config.bands)for(let axis=0;axis<2;axis++){const d=b[axis]-a[axis];if(Math.abs(d)<EPS)continue;for(const edge of [f.boundsXZ[axis],f.boundsXZ[axis+2]]){const t=(edge-a[axis])/d;if(t>EPS&&t<1-EPS)cuts.push(t);}}
   cuts.sort((x,y)=>x-y);let prev=band!,start=a;const local:{portalId:string;from:string;to:string;atXZ:XZ}[]=[],localRays:MeshSweepRequest[]=[];
   for(let j=1;j<cuts.length;j++){
    if(cuts[j]-cuts[j-1]<EPS)continue;const middle=lerp(a,b,(cuts[j]+cuts[j-1])/2),end=lerp(a,b,cuts[j]),next=surfaceAt(config,middle,prev.level);
    if(!next){blocked='unsupported-floor';break;}
    if(next.level!==prev.level){const portal=portalAt(config,prev,next,start);if(!portal){blocked='unsafe-edge';break;}local.push({portalId:portal.id,from:prev.level,to:next.level,atXZ:[...start]});}
    blocked=sweep(start,end,prev,next);if(blocked)break;localRays.push({fromXZ:start,toXZ:end,fromFloorY:prev.floorY,toFloorY:next.floorY,fromLevel:prev.level,toLevel:next.level});prev=next;start=end;
   }
   if(blocked)break;const terminal=surfaceAt(config,b,prev.level);
   if(!terminal||terminal.level!==prev.level){blocked='unsupported-floor';break;}
   pos=b;band=terminal;distance+=Math.hypot(dx/steps,dz/steps);transitions.push(...local);for(const q of localRays){const last=meshRequests[meshRequests.length-1];if(last&&last.fromLevel===q.fromLevel&&last.toLevel===q.toLevel&&near(last.toXZ[0],q.fromXZ[0])&&near(last.toXZ[1],q.fromXZ[1]))last.toXZ=q.toXZ;else meshRequests.push(q);}
  }
  // Coalesce same-support sweeps within this straight input frame; mesh veto rolls back whole accepted frame, reducing ray work without skipping exact level edges.
  if(meshSweep){try{if(meshRequests.some(q=>meshSweep(q)!==false)){pos=frameStart;band=frameBand;distance=0;transitions.length=0;blocked='mesh-blocked';}}catch{pos=frameStart;band=frameBand;distance=0;transitions.length=0;blocked='mesh-blocked';}}
  const target=band!.floorY+SPLIT_WALK.eyeM,delta=target-eyeY,limit=SPLIT_WALK.maxEyeSpeedMps*dt;eyeY+=Math.sign(delta)*Math.min(Math.abs(delta),limit);
  return {pose:pose(),acceptedDistanceM:distance,blocked,transitions,settling:Math.abs(target-eyeY)>1e-5};
 }
 return {pose,advance};
}
