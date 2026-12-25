/** Provisional shell-only plan. Separate approval from detailed asset recipe;
 * no source files, asset fetch, Three or renderer allocation at this boundary. */
import {validateIndependentLayout,parseIndependentLayout,type IndependentLayoutV1,type LayoutWall,type XZ,type LayoutOpening} from './independentLayout';
import {orientedFootprintBoxes} from './independentOrientedFootprint';
import {verifiedExactGeometry,type ShellSolidLayer} from './independentExactShellGeometry';
import {fingerprintIndependentLayout} from './independentSceneRecipe';
import {segmentCollisionBox,circleBoxPenetration,walkMoveBlocked,type WalkCollisionBox} from '../utils/walkCollision';
export type ShellApproval={stage:'shell-preview-approved';layoutId:string;revision:string;sha256:string;receiptId:string;provisional:true;acceptedUncertaintyIds:readonly string[];geometrySha256?:string;fixtureCollisionMode?:'rotated-conservative';doorOperationHolds?:readonly string[]};
export const SHELL_WALK={wallRadius:.36,furnitureRadius:.34,wallPadding:.06,eyeM:1.55,doorThicknessM:.045,raySide:.22,rayFront:.38,raySideFront:.30} as const;
export type ShellWallPiece={id:string;owner:string;a:XZ;b:XZ;thickness:number;baseY:number;topY:number;polygonXZ?:readonly XZ[]};
export type ShellDoor={id:string;hingeXZ:XZ;width:number;thicknessM:number;bottomY:number;topY:number;closedYaw:number;swingRad:number;wallId:string;connects:readonly [string,string];operationHold?:true};
export type ShellFloor={perimeterXZ:readonly XZ[];floorY:number;ceilingY:number};
export type ShellFixture={id:string;roomId:string;kind:string;footprintXZ:readonly XZ[];boxes:readonly WalkCollisionBox[];qualification:'provisional footprint only'};
export type ShellPlan={layout:IndependentLayoutV1;digest:string;geometryDigest:string|null;floor:ShellFloor;wallPieces:readonly ShellWallPiece[];solidLayers:readonly ShellSolidLayer[]|null;wallBoxes:readonly WalkCollisionBox[];doors:readonly ShellDoor[];fixtures:readonly ShellFixture[];windows:readonly ShellWallPiece[];qualification:'illustrative approved shell; not surveyed or furniture render';fixtureCollisionMode?:'rotated-conservative'};
type Result={ok:true;plan:ShellPlan}|{ok:false;issues:readonly string[]};
const EPS=1e-7;
function signedArea(p:readonly XZ[]){return p.reduce((s,a,i)=>s+a[0]*p[(i+1)%p.length][1]-p[(i+1)%p.length][0]*a[1],0)/2}
function cross(a:XZ,b:XZ,p:XZ){return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])}
export function shellContains(p:XZ,poly:readonly XZ[]){
 let state=false;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];if(Math.abs(cross(a,b,p))<EPS&&p[0]>=Math.min(a[0],b[0])-EPS&&p[0]<=Math.max(a[0],b[0])+EPS&&p[1]>=Math.min(a[1],b[1])-EPS&&p[1]<=Math.max(a[1],b[1])+EPS)return true;if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])state=!state}return state;
}
function wallLine(w:LayoutWall,bound:readonly XZ[]):readonly [XZ,XZ]{
 const a=w.startXZ,b=w.endXZ,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
 if(w.referenceLine==='centerline')return[a,b];
 if(w.role!=='perimeter'||w.referenceLine==='unknown')throw Error('Unresolved face direction '+w.id);
 const mid:[number,number]=[(a[0]+b[0])/2,(a[1]+b[1])/2],normal:[number,number]=[-dz/len,dx/len];
 // Probe both normals, independent of source vertex order.
 const left=shellContains([mid[0]+normal[0]*.001,mid[1]+normal[1]*.001],bound),right=shellContains([mid[0]-normal[0]*.001,mid[1]-normal[1]*.001],bound);
 if(left===right)throw Error('Unresolved perimeter normal '+w.id);
 const k=(left?1:-1)*(w.referenceLine==='exterior-face'?1:-1)*w.thicknessM!/2;
 return [[a[0]+normal[0]*k,a[1]+normal[1]*k],[b[0]+normal[0]*k,b[1]+normal[1]*k]];
}
function cover(v:IndependentLayoutV1){
 return v.perimeter.polygonXZ.every((a,i)=>{const b=v.perimeter.polygonXZ[(i+1)%v.perimeter.polygonXZ.length],dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz,proj=(x:XZ)=>((x[0]-a[0])*dx+(x[1]-a[1])*dz)/l2,on=(x:XZ)=>Math.abs(cross(a,b,x))<EPS&&proj(x)>=-EPS&&proj(x)<=1+EPS;
 const spans=v.walls.filter(w=>w.role==='perimeter'&&on(w.startXZ)&&on(w.endXZ)).map(w=>[Math.min(proj(w.startXZ),proj(w.endXZ)),Math.max(proj(w.startXZ),proj(w.endXZ))]).sort((x,y)=>x[0]-y[0]);let end=0;for(const [lo,hi] of spans){if(Math.abs(lo-end)>EPS)return false;end=hi}return end>=1-EPS});
}
export function footprintBoxes(id:string,poly:readonly XZ[],floorY:number):WalkCollisionBox[]{
 // Preserve actual orthogonal L-shaped plan as exact rectangles when axis
 // aligned; otherwise a conservative world envelope, never relaxed collision.
 const xs=[...new Set(poly.map(x=>Math.round(x[0]*1000)/1000))].sort((a,b)=>a-b),zs=[...new Set(poly.map(x=>Math.round(x[1]*1000)/1000))].sort((a,b)=>a-b);
 const aligned=poly.every((a,i)=>{const b=poly[(i+1)%poly.length];return Math.abs(a[0]-b[0])<=.001||Math.abs(a[1]-b[1])<=.001});
 const box=(a:number,b:number,c:number,d:number,i:number)=>({id:id+'/footprint-'+i,cx:(a+b)/2,cz:(c+d)/2,hx:(b-a)/2,hz:(d-c)/2,minY:floorY,maxY:floorY+1.55});
 if(aligned&&xs.length*zs.length<200){const boxes:WalkCollisionBox[]=[];for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++)if(shellContains([(xs[i]+xs[i+1])/2,(zs[j]+zs[j+1])/2],poly))boxes.push(box(xs[i],xs[i+1],zs[j],zs[j+1],boxes.length));if(boxes.length)return boxes;}
 return[box(Math.min(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[0])),Math.min(...poly.map(p=>p[1])),Math.max(...poly.map(p=>p[1])),0)];
}
function lerp(a:XZ,b:XZ,t:number):XZ{return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
/** Clip convex traced wall polygon by longitudinal span; endpoint extension
 * preserves actual corner polygons rather than trimming to a fabricated strip. */
function clipSpan(poly:XZ[],a:XZ,b:XZ,lo:number,hi:number):XZ[]{
 const dx=b[0]-a[0],dz=b[1]-a[1],l2=dx*dx+dz*dz,t=(p:XZ)=>((p[0]-a[0])*dx+(p[1]-a[1])*dz)/l2;
 const clip=(p:XZ[],at:number,keepAbove:boolean)=>{if(!Number.isFinite(at))return p;const out:XZ[]=[];for(let i=0;i<p.length;i++){const x=p[i],y=p[(i+1)%p.length],tx=t(x),ty=t(y),inside=(u:number)=>keepAbove?u>=at-EPS:u<=at+EPS,ix=inside(tx),iy=inside(ty);if(ix)out.push(x);if(ix!==iy)out.push(lerp(x,y,(at-tx)/(ty-tx)))}return out};
 return clip(clip(poly,lo,true),hi,false);
}
function exactWallBox(p:ShellWallPiece,axisA:XZ,axisB:XZ):WalkCollisionBox{
 const dx=axisB[0]-axisA[0],dz=axisB[1]-axisA[1],l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,nx=-uz,nz=ux;
 const q=p.polygonXZ!,xs=q.map(x=>(x[0]-axisA[0])*ux+(x[1]-axisA[1])*uz),zs=q.map(x=>(x[0]-axisA[0])*nx+(x[1]-axisA[1])*nz),lo=Math.min(...xs),hi=Math.max(...xs),za=Math.min(...zs),zb=Math.max(...zs),x=(lo+hi)/2,z=(za+zb)/2;
 return{id:p.id,cx:axisA[0]+x*ux+z*nx,cz:axisA[1]+x*uz+z*nz,hx:(hi-lo)/2,hz:(zb-za+SHELL_WALK.wallPadding)/2,rotY:-Math.atan2(uz,ux),minY:p.baseY,maxY:p.topY};
}
export async function createIndependentShellPlan(input:unknown,receipt:ShellApproval|null,supplementRaw?:string):Promise<Result>{
 const neutralRaw=typeof input==='string'?input:null,parsed=neutralRaw!==null?parseIndependentLayout(neutralRaw):validateIndependentLayout(input);if(!parsed.ok)return{ok:false,issues:parsed.issues.map(x=>x.path+': '+x.message)};
 const v=parsed.value,issues:string[]=[];if(v.status!=='accepted2d')issues.push('Stage1 not accepted');
 let digest='';try{digest=await fingerprintIndependentLayout(v)}catch{issues.push('SHA unavailable')}
 if(!receipt||receipt.stage!=='shell-preview-approved'||receipt.provisional!==true||receipt.layoutId!==v.layoutId||receipt.revision!==v.revision||receipt.sha256!==digest||typeof receipt.receiptId!=='string'||!receipt.receiptId.trim()||!Array.isArray(receipt.acceptedUncertaintyIds))issues.push('Exact separately qualified shell-preview receipt required');
 const acknowledged=new Set(receipt?.acceptedUncertaintyIds??[]);if([...acknowledged].some(id=>!v.uncertainties.some(u=>u.id===id)))issues.push('Receipt references unknown uncertainty');
 if(v.uncertainties.some(u=>u.blockingStage==='2d'||u.blockingStage==='3d'&&!acknowledged.has(u.id)))issues.push('Unacknowledged uncertainty');
 if(v.frame.scaleUncertaintyMPerPixel===null&&!v.uncertainties.some(u=>u.path.startsWith('frame')&&acknowledged.has(u.id)))issues.push('Unknown calibration must be explicit acknowledged assumption');
 const floorY=v.rooms[0]?.floorY,ceilingY=v.rooms[0]?.ceilingY;if(floorY==null||ceilingY==null||v.rooms.some(r=>r.floorY!==floorY||r.ceilingY!==ceilingY))issues.push('Shell pilot requires one explicit floor and ceiling level');
 if(!cover(v))issues.push('Perimeter coverage incomplete or overlapping');
 for(const w of v.walls)if(w.role==='unknown'||w.referenceLine==='unknown'||w.thicknessM===null||w.baseY===null||w.topY===null||w.provenance.quality==='unknown')issues.push('Wall unresolved '+w.id);
 for(const o of v.openings)if(o.kind==='unknown'||o.bottomY===null||o.topY===null||o.kind==='door'&&(o.hinge==='unknown'||o.swingRad===null||!o.connects))issues.push('Opening unresolved '+o.id);
 if(!v.openings.some(o=>o.kind==='door'&&o.connects?.includes('outside')))issues.push('Entry door linkage required');
 if(receipt?.fixtureCollisionMode!==undefined&&receipt.fixtureCollisionMode!=='rotated-conservative')issues.push('Unknown approved collision mode');
 if(receipt?.doorOperationHolds!==undefined&&(!Array.isArray(receipt.doorOperationHolds)||new Set(receipt.doorOperationHolds).size!==receipt.doorOperationHolds.length||receipt.doorOperationHolds.some(id=>!v.openings.some(o=>o.id===id&&o.kind==='door'))))issues.push('Unknown door operation hold');
 for(const f of v.fixtures)if(f.collidable===null||f.collidable&&!f.footprintXZ)issues.push('Physical footprint unresolved '+f.id);
 if(issues.length)return{ok:false,issues};
 try{
 const isSynthetic=v.sources.every(x=>x.kind==='synthetic');if(!isSynthetic&&!supplementRaw)throw Error('Exact traced supplemental geometry required');const exact=supplementRaw?await verifiedExactGeometry(supplementRaw,neutralRaw,v,receipt?.geometrySha256):null;
 const wallPieces:ShellWallPiece[]=[],windows:ShellWallPiece[]=[],wallBoxes:WalkCollisionBox[]=[],doors:ShellDoor[]=[];
 for(const w of v.walls){const ew=exact?.g.walls.find(x=>x.id===w.id),[a,b]=ew?[ew.startXZ,ew.endXZ]:wallLine(w,v.perimeter.polygonXZ),ops=v.openings.filter(o=>o.wallId===w.id).map(o=>{const e=exact?.g.openings.find(x=>x.id===o.id);return e?{...o,t0:e.t0,t1:e.t1,exact:e}:{...o,exact:undefined}}).sort((x,y)=>x.t0-y.t0);
 const piece=(id:string,t0:number,t1:number,baseY:number,topY:number)=>{if(t1-t0<EPS||topY-baseY<EPS)return;const polygonXZ=ew?.polygonXZ?clipSpan(ew.polygonXZ,a,b,t0===0?-Infinity:t0,t1===1?Infinity:t1):undefined;if(polygonXZ&&(polygonXZ.length<3||Math.abs(signedArea(polygonXZ))<EPS))return;const p={id:w.id+'/'+id,owner:w.id,a:lerp(a,b,t0),b:lerp(a,b,t1),thickness:w.thicknessM!,baseY,topY,polygonXZ};wallPieces.push(p);const box=polygonXZ?exactWallBox(p,a,b):segmentCollisionBox(p.id,...p.a,...p.b,w.thicknessM!+SHELL_WALK.wallPadding);box.minY=baseY;box.maxY=topY;wallBoxes.push(box)};
 let from=0;for(const o of ops){piece('solid-'+from,from,o.t0,w.baseY!,w.topY!);piece(o.id+'-below',o.t0,o.t1,w.baseY!,o.bottomY!);piece(o.id+'-above',o.t0,o.t1,o.topY!,w.topY!);
 const pa=lerp(a,b,o.t0),pb=lerp(a,b,o.t1);
 if(o.kind==='door'){const h=o.hinge==='start'?pa:pb,e=o.hinge==='start'?pb:pa;doors.push({id:o.id,wallId:w.id,hingeXZ:o.exact?.leafHingeXZ??h,width:o.exact?.leafWidthM??Math.hypot(e[0]-h[0],e[1]-h[1]),thicknessM:o.exact?.doorLeafThicknessM??SHELL_WALK.doorThicknessM,bottomY:o.bottomY!,topY:o.topY!,closedYaw:o.exact?.closedYawRad??-Math.atan2(e[1]-h[1],e[0]-h[0]),swingRad:o.swingRad!,connects:o.connects!,...(receipt?.doorOperationHolds?.includes(o.id)?{operationHold:true as const}:{})});}
 if(o.kind==='window'){const p={id:o.id,owner:w.id,a:pa,b:pb,thickness:.02,baseY:o.bottomY!,topY:o.topY!};windows.push(p);const box=segmentCollisionBox(o.id,...pa,...pb,w.thicknessM!+SHELL_WALK.wallPadding);box.minY=o.bottomY!;box.maxY=o.topY!;wallBoxes.push(box);}
 from=o.t1;}piece('solid-'+from,from,1,w.baseY!,w.topY!);
 }
 const fixtures=v.fixtures.filter(f=>f.footprintXZ).map(f=>({id:f.id,roomId:f.roomId,kind:f.kind,footprintXZ:f.footprintXZ!,boxes:f.collidable?(receipt?.fixtureCollisionMode==='rotated-conservative'?orientedFootprintBoxes(f.id,f.footprintXZ!,floorY!):footprintBoxes(f.id,f.footprintXZ!,floorY!)):[],qualification:'provisional footprint only' as const}));
 return{ok:true,plan:{layout:v,digest,geometryDigest:exact?.digest??null,floor:{perimeterXZ:exact?.g.inner??v.perimeter.polygonXZ,floorY:floorY!,ceilingY:ceilingY!},wallPieces,solidLayers:exact?.g.solidLayers??null,wallBoxes,doors,fixtures,windows,qualification:'illustrative approved shell; not surveyed or furniture render',...(receipt?.fixtureCollisionMode?{fixtureCollisionMode:receipt.fixtureCollisionMode}:{})}};
 }catch(e){return{ok:false,issues:[String(e)]}}
}
export function doorBox(d:ShellDoor,angle:number):WalkCollisionBox{
 const a=d.hingeXZ,yaw=d.closedYaw+angle,b:XZ=[a[0]+Math.cos(yaw)*d.width,a[1]-Math.sin(yaw)*d.width];return {...segmentCollisionBox(d.id,...a,...b,d.thicknessM),minY:d.bottomY,maxY:d.topY};
}
export function shellBlocked(p:XZ,delta:XZ,plan:ShellPlan,doorBoxes:readonly WalkCollisionBox[]):string[]{
 const [x,z]=p,[dx,dz]=delta;if(!shellContains([x+dx,z+dz],plan.floor.perimeterXZ))return['shell-boundary'];
 const y=plan.floor.floorY,wall=plan.wallBoxes.filter(b=>walkMoveBlocked(x,z,dx,dz,[b],SHELL_WALK.wallRadius,y)),furniture=[...plan.fixtures.flatMap(f=>f.boxes),...doorBoxes].filter(b=>walkMoveBlocked(x,z,dx,dz,[b],SHELL_WALK.furnitureRadius,y));return [...wall,...furniture].map(b=>b.id);
}
export function findShellSpawn(plan:ShellPlan,doors:readonly WalkCollisionBox[]):XZ|null{
 const entry=plan.doors.find(d=>d.connects.includes('outside'));if(!entry)return null;
 const a=entry.hingeXZ,yaw=entry.closedYaw,m:XZ=[a[0]+Math.cos(yaw)*entry.width/2,a[1]-Math.sin(yaw)*entry.width/2],poly=plan.floor.perimeterXZ;
 const candidates:XZ[]=[];for(let r=.45;r<=2;r+=.1)for(let i=0;i<24;i++){const q:XZ=[m[0]+Math.cos(i*Math.PI/12)*r,m[1]+Math.sin(i*Math.PI/12)*r];if(shellContains(q,poly))candidates.push(q);}
 const fy=plan.floor.floorY,active=(b:WalkCollisionBox)=>!(b.maxY!==undefined&&b.maxY<fy+.22||b.minY!==undefined&&b.minY>fy+1.72);
 return candidates.find(q=>plan.wallBoxes.filter(active).every(b=>circleBoxPenetration(...q,SHELL_WALK.wallRadius,b)<=0)&&[...doors,...plan.fixtures.flatMap(f=>f.boxes)].filter(active).every(b=>circleBoxPenetration(...q,SHELL_WALK.furnitureRadius,b)<=0))??null;
}
function boxAxes(b:WalkCollisionBox){const c=Math.cos(b.rotY??0),s=Math.sin(b.rotY??0);return [[c,-s],[s,c]] as const}
function overlapBox(a:WalkCollisionBox,b:WalkCollisionBox){const aa=boxAxes(a),bb=boxAxes(b),dx=b.cx-a.cx,dz=b.cz-a.cz;
 for(const v of [...aa,...bb]){const r=(box:WalkCollisionBox,axes:ReturnType<typeof boxAxes>)=>box.hx*Math.abs(v[0]*axes[0][0]+v[1]*axes[0][1])+box.hz*Math.abs(v[0]*axes[1][0]+v[1]*axes[1][1]);if(Math.abs(dx*v[0]+dz*v[1])>=r(a,aa)+r(b,bb)-.001)return false;}return true}
export function doorSweepBlockers(plan:ShellPlan,d:ShellDoor,from:number,to:number,others:readonly WalkCollisionBox[],camera:XZ|null):string[]{
 const result=new Set<string>(),n=Math.max(1,Math.ceil(Math.abs(to-from)/(.025/d.width)));
 const physicalWalls=plan.wallBoxes.filter(b=>!b.id.startsWith(d.wallId+'/')&&b.id!==d.id).map(b=>({...b,hz:Math.max(.001,b.hz-SHELL_WALK.wallPadding/2)}));
 const obstacles=[...physicalWalls,...plan.fixtures.flatMap(f=>f.boxes),...others];
 for(let i=1;i<=n;i++){const b=doorBox(d,from+(to-from)*i/n);if(camera&&circleBoxPenetration(...camera,SHELL_WALK.wallRadius,b)>0)result.add('walker');for(const o of obstacles){if((o.maxY??Infinity)<=d.bottomY+.001||(o.minY??-Infinity)>=d.topY-.001)continue;if(overlapBox(b,o))result.add(o.id)}}
 return [...result];
}
