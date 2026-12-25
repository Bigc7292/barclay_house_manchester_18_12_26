import * as T from 'three';
import type {FurnishedManifest} from './independentFurnishingPreview';
import {hash} from './independentFurnishingPreview';
import {shellContains,type ShellPlan} from './independentShellPlan';
import {chooseModernSeatContactArc,chooseModernSeatAutoApproach,sofaSeatLocalPose,modernSeatLateralIntent,seatPathClear,seatContactSegmentClear,seatSegmentExtraClearance,SEAT_ARC_MIN_EXTRA_CLEARANCE_M,type SeatPoint,type SeatContactBounds} from '../utils/g13Seat';
import type {WalkCollisionBox} from '../utils/walkCollision';
type XZ=[number,number];
export type SeatReceipt={schema:1;manifestSha256:string;kitSha256:string;sofaSha256:string;coffeeVertices:number;coffeeHull:XZ[];strips:WalkCollisionBox[];cushionNames:[string,string];armNames:[string,string]};
export type VerifiedSeat={boxes:WalkCollisionBox[];sofa:T.Object3D;bounds:SeatContactBounds;cushions:[SeatContactBounds,SeatContactBounds];arms:[SeatContactBounds,SeatContactBounds];sofaMeshes:Set<T.Mesh>};
const cross=(a:XZ,b:XZ,c:XZ)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
export const seatPreviewRequested=(search:string)=>{const v=new URLSearchParams(search).getAll('seatPreview');return v.length===1&&v[0]==='1'};
// The cover is a series of contiguous Z bands with independent conservative X bounds. Check its
// full convex polygon cross-section, not only exported vertices, so no triangle interior is lost.
export function verifyCoffeeCover(hull:XZ[],strips:WalkCollisionBox[],verts:readonly T.Vector3[],expected:number):boolean{
 if(!Number.isInteger(expected)||expected!==verts.length||expected<3||expected>100000||hull.length<3||hull.length>256||strips.length<1||strips.length>512)return false;
 if(!hull.every((p,i)=>p.length===2&&p.every(Number.isFinite)&&cross(p,hull[(i+1)%hull.length],hull[(i+2)%hull.length])>=-1e-11))return false;
 const ymin=Math.min(...verts.map(v=>v.y)),ymax=Math.max(...verts.map(v=>v.y)),zmin=Math.min(...hull.map(v=>v[1])),zmax=Math.max(...hull.map(v=>v[1]));
 if(verts.some(v=>!Number.isFinite(v.x+v.y+v.z)||hull.some((a,i)=>cross(a,hull[(i+1)%hull.length],[v.x,v.z])< -1e-9)))return false;
 if(verts.some(v=>!strips.some(b=>Math.abs(v.x-b.cx)<=b.hx&&Math.abs(v.z-b.cz)<=b.hz)))return false;
 const sorted=[...strips].sort((a,b)=>a.cz-b.cz);let end=zmin;
 for(const b of sorted){if(![b.cx,b.cz,b.hx,b.hz,b.minY,b.maxY].every(Number.isFinite)||b.hx<=0||b.hz<=0||b.rotY!==undefined&&b.rotY!==0||b.minY!>ymin+1e-7||b.maxY!<ymax-1e-7||b.cz-b.hz>end+1e-8)return false;
  const lo=Math.max(zmin,b.cz-b.hz),hi=Math.min(zmax,b.cz+b.hz);if(hi<lo)return false;
  const xs:number[]=[];for(let i=0;i<hull.length;i++){const a=hull[i],q=hull[(i+1)%hull.length];if(a[1]>=lo&&a[1]<=hi)xs.push(a[0]);if(q[1]!==a[1])for(const z of [lo,hi])if(z>=Math.min(a[1],q[1])&&z<=Math.max(a[1],q[1]))xs.push(a[0]+(q[0]-a[0])*(z-a[1])/(q[1]-a[1]));}
  if(!xs.length||Math.min(...xs)<b.cx-b.hx-1e-8||Math.max(...xs)>b.cx+b.hx+1e-8)return false;end=Math.max(end,b.cz+b.hz);
 }
 return end>=zmax-1e-8;
}
function boundsFor(root:T.Object3D,meshes:T.Mesh[]):SeatContactBounds|null{
 root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),b=new T.Box3(),v=new T.Vector3();
 for(const o of meshes){o.updateWorldMatrix(true,false);const p=o.geometry.getAttribute('position');for(let i=0;i<p.count;i++)b.expandByPoint(v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).applyMatrix4(inv));}
 return b.isEmpty()?null:{xMin:b.min.x,xMax:b.max.x,zMin:b.min.z,zMax:b.max.z,yMax:b.max.y};
}
export async function verifyPrivateSeat(raw:string,sha:string,manifestSha:string,manifest:FurnishedManifest,meshes:T.Mesh[],group:T.Group,plan:ShellPlan):Promise<VerifiedSeat|null>{
 try {
 if(await hash(new TextEncoder().encode(raw).buffer)!==sha)return null;const q=JSON.parse(raw) as SeatReceipt;
 if(q.schema!==1||q.manifestSha256!==manifestSha||manifest.files.find(x=>x.id==='kit')?.sha256!==q.kitSha256||manifest.files.find(x=>x.id==='sofa')?.sha256!==q.sofaSha256)return null;
 const cm=manifest.models.find(m=>m.file==='kit'),sm=manifest.models.find(m=>m.file==='sofa');if(cm?.owners.filter(x=>x.id==='coffee').length!==1||cm.owners.find(x=>x.id==='coffee')?.actions?.length||sm?.owners.length!==1||sm.owners[0].id!=='sofa'||sm.owners[0].actions?.length)return null;
 group.updateMatrixWorld(true);const coffee=meshes.filter(x=>x.userData.owner==='coffee'),sofaMeshes=meshes.filter(x=>x.userData.owner==='sofa');const owners:T.Object3D[]=[];group.traverse(x=>{if(x.userData.owner==='sofa'&&! (x instanceof T.Mesh))owners.push(x)});
 if(!coffee.length||!sofaMeshes.length||owners.length!==1)return null;const sofa=owners[0],world=sofa.matrixWorld,translation=new T.Vector3(),rotation=new T.Quaternion(),scale=new T.Vector3();world.decompose(translation,rotation,scale);if(scale.distanceTo(new T.Vector3(1,1,1))>1e-7||translation.distanceTo(new T.Vector3(...sm.positionXYZ))>1e-7||1-Math.abs(rotation.dot(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),sm.yaw)))>1e-7)return null;
 const vertices:T.Vector3[]=[];for(const mesh of coffee){const p=mesh.geometry.getAttribute('position');for(let i=0;i<p.count;i++)vertices.push(new T.Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld));}
 // Receipt binds loaded byte hash and verifies every loaded vertex and whole convex cross-section.
 if(!verifyCoffeeCover(q.coffeeHull,q.strips,vertices,q.coffeeVertices))return null;
 const fit=plan.fixtures.find(x=>x.id==='coffee');if(!fit?.boxes.length||q.strips.some(b=>!b.id.startsWith('coffee/actualHullStrip-')||!shellContains([b.cx,b.cz],plan.floor.perimeterXZ)))return null;
 const get=(names:[string,string])=>names.map(n=>{const found=sofaMeshes.filter(m=>m.name===T.PropertyBinding.sanitizeNodeName(n));return found.length===1?boundsFor(sofa,found):null});
 const cushion=get(q.cushionNames),arms=get(q.armNames),bounds=boundsFor(sofa,sofaMeshes);if(!bounds||cushion.some(x=>!x)||arms.some(x=>!x)||!q.cushionNames.every(n=>typeof n==='string')||!q.armNames.every(n=>typeof n==='string'))return null;
 if(cushion[0]!.xMin>=cushion[1]!.xMin||arms[0]!.xMin>=arms[1]!.xMin)return null;
 return{boxes:q.strips,sofa,bounds,cushions:cushion as VerifiedSeat['cushions'],arms:arms as VerifiedSeat['arms'],sofaMeshes:new Set(sofaMeshes)};
 }catch{return null}
}
export type SeatRoute={points:SeatPoint[];contactStart:number;clearance:number};
export function planPrivateSit(verified:VerifiedSeat,from:SeatPoint,standing:WalkCollisionBox[],contact:WalkCollisionBox[],floor:number,ordinaryClear:(a:SeatPoint,b:SeatPoint)=>boolean,contactRayClear:(a:SeatPoint,b:SeatPoint)=>boolean,floorAt:(x:number,z:number)=>number):SeatRoute|null{
 const s=verified.sofa; const toWorld=(p:SeatPoint):SeatPoint=>s.localToWorld(new T.Vector3(...p)).toArray(),local=s.worldToLocal(new T.Vector3(...from)).toArray() as unknown as SeatPoint;
 const target=sofaSeatLocalPose(local,verified.bounds)??modernSeatLateralIntent(local,verified.bounds);if(!target)return null;
 const cushion=verified.cushions[target[0]>=0?1:0],strict=sofaSeatLocalPose(local,verified.bounds),arc=strict&&seatSegmentExtraClearance(from,from,standing,floor)>=SEAT_ARC_MIN_EXTRA_CLEARANCE_M?chooseModernSeatContactArc(local,target,verified.bounds,cushion,verified.arms,toWorld,contact,floor):null;
 const auto=arc?null:chooseModernSeatAutoApproach(local,target,verified.bounds,cushion,verified.arms,toWorld,contact,standing,floor,ordinaryClear,floorAt,true);
 if(!arc&&!auto)return null;const entry=auto?toWorld(auto.entry):from,mid=toWorld((arc??auto!).waypoint),end=toWorld(target);
 if(!contactRayClear(entry,mid)||!contactRayClear(mid,entry)||!contactRayClear(mid,end)||!contactRayClear(end,mid)||!seatPathClear(entry,mid,contact,floor)||!seatPathClear(mid,entry,contact,floor)||!seatContactSegmentClear(mid,end,contact,floor)||!seatContactSegmentClear(end,mid,contact,floor))return null;
 return{points:auto?[from,entry,mid,end]:[from,mid,end],contactStart:auto?1:0,clearance:(arc??auto!).clearance};
}

