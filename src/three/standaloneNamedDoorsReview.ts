import * as THREE from 'three';
import {OBB} from 'three/examples/jsm/math/OBB.js';
import {circleBoxPenetration,type WalkCollisionBox} from '../utils/walkCollision';
import {wardrobeMeshObstacle,type WardrobeObstacle} from './g13Wardrobe';
export type NamedDoorId='bath'|'entrance';
export interface NamedDoorPlan{
 id:NamedDoorId; sourceName:string; mesh:THREE.Mesh; originalYaw:number;
 sourceHinge:THREE.Vector3; hinge:THREE.Vector3; halfWidth:number; halfThickness:number;
 minY:number;maxY:number; closedYaw:number;openYaw:number;initialOpen:boolean;
}
const EXPECTED={
 bath:{sourceName:'Door_-15',center:[-1.1027697325,1.05,3.2196662426],yaw:.0872664775,width:.7998925456,hinge:[-1.5011940884,0,3.2545238630],shiftZ:0,closedYaw:-Math.PI/2,openYaw:.0872664775,initialOpen:true},
 entrance:{sourceName:'Door_entrance',center:[-1.0109987259,1.05,4.1194519997],yaw:1.3962637791,width:.8999347572,hinge:[-1.0891345739,0,4.5625833922],shiftZ:-.09704,closedYaw:0,openYaw:1.3962637791,initialOpen:false},
} as const;
export function standaloneNamedDoorsRequested(search:string){
 const v=new URLSearchParams(search).getAll('standaloneNamedDoorsReview');
 return v.length===1&&v[0]==='1'&&search.replace(/^\?/,'').split('&').includes('standaloneNamedDoorsReview=1');
}
/** Exact world-source donor leaf, not a replacement mesh. The entrance's
 * south shell remains solid; the closed leaf is a visual interior panel on
 * the measured inner wall face, not an invented external doorway. */
export function identifyStandaloneNamedDoor(mesh:THREE.Object3D,id:NamedDoorId):NamedDoorPlan|null{
 const spec=EXPECTED[id];if(!(mesh instanceof THREE.Mesh)||mesh.name!==spec.sourceName||mesh.children.length)return null;
 mesh.parent?.updateWorldMatrix(true,false);if(!mesh.parent?.matrixWorld.equals(new THREE.Matrix4()))return null;
 mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox;if(!b||b.isEmpty())return null;
 mesh.updateWorldMatrix(true,false);const q=new THREE.Quaternion(),scale=new THREE.Vector3();mesh.matrixWorld.decompose(new THREE.Vector3(),q,scale);
 const d=b.getSize(new THREE.Vector3()).multiply(scale),c=mesh.localToWorld(b.getCenter(new THREE.Vector3())),yaw=new THREE.Euler().setFromQuaternion(q,'YXZ').y;
 if(c.distanceTo(new THREE.Vector3().fromArray(spec.center))>.002||Math.abs(yaw-spec.yaw)>.002||Math.abs(d.x-spec.width)>.002||Math.abs(d.y-2.08)>.002||Math.abs(d.z-.0401184)>.002)return null;
 const sourceHinge=new THREE.Vector3(c.x-d.x/2*Math.cos(yaw),0,c.z+d.x/2*Math.sin(yaw));
 if(sourceHinge.distanceTo(new THREE.Vector3().fromArray(spec.hinge))>.002)return null;
 const hinge=sourceHinge.clone();hinge.z+=spec.shiftZ;
 return {id,sourceName:spec.sourceName,mesh,sourceHinge,hinge,originalYaw:yaw,halfWidth:d.x/2,halfThickness:d.z/2,minY:c.y-d.y/2,maxY:c.y+d.y/2,closedYaw:spec.closedYaw,openYaw:spec.openYaw,initialOpen:spec.initialOpen};
}
export function namedDoorBox(plan:NamedDoorPlan,yaw:number,cropHinge=0):WalkCollisionBox{
 const hx=plan.halfWidth-cropHinge/2,c=plan.halfWidth+cropHinge/2;
 return {id:'standalone_named_'+plan.id,cx:plan.hinge.x+c*Math.cos(yaw),cz:plan.hinge.z-c*Math.sin(yaw),hx,hz:plan.halfThickness,rotY:yaw,minY:plan.minY,maxY:plan.maxY};
}
function doorObb(box:WalkCollisionBox,margin=.003){
 const y0=box.minY!,y1=box.maxY!,co=Math.cos(box.rotY??0),si=Math.sin(box.rotY??0);
 return new OBB(new THREE.Vector3(box.cx,(y0+y1)/2,box.cz),new THREE.Vector3(box.hx+margin,(y1-y0)/2+margin,box.hz+margin),new THREE.Matrix3().set(co,0,si,0,1,0,-si,0,co));
}
export type NamedDoorObstacle={name:string;shape:WardrobeObstacle};
export function namedDoorSweepClear(plan:NamedDoorPlan,fromYaw:number,toYaw:number,obstacles:readonly NamedDoorObstacle[],camera:THREE.Vector3|null){
 if(!Number.isFinite(fromYaw)||!Number.isFinite(toYaw))return false;
 const n=Math.max(1,Math.ceil(Math.abs(toYaw-fromYaw)/(Math.PI/90)));
 for(let i=0;i<=n;i++){
  const yaw=fromYaw+(toYaw-fromYaw)*i/n,full=namedDoorBox(plan,yaw);
  if(camera&&circleBoxPenetration(camera.x,camera.z,.34,full)>-.003)return false;
  for(const o of obstacles){
   // Only the exact adjacent source hinge jamb may contact the hinge mounting
   // zone. Retain the full leaf for every other obstacle and walker collision.
   const atHinge=plan.id==='bath'&&(o.name==='Wall_bath_east'||o.name==='Wall_bath_east_skirting');
   const box=doorObb(atHinge?namedDoorBox(plan,yaw,.09):full);
   if(o.shape instanceof THREE.Box3?box.intersectsBox3(o.shape):box.intersectsOBB(o.shape))return false;
  }
 }
 return true;
}
export function namedDoorWalkEnvelope(plan:NamedDoorPlan,curYaw:number,targetYaw:number):WalkCollisionBox{
 const a=namedDoorBox(plan,curYaw);if(Math.abs(curYaw-targetYaw)<.002)return a;
 const n=Math.max(1,Math.ceil(Math.abs(curYaw-targetYaw)/(Math.PI/90)));
 let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;
 for(let i=0;i<=n;i++){
  const b=namedDoorBox(plan,curYaw+(targetYaw-curYaw)*i/n),c=Math.cos(b.rotY!),s=Math.sin(b.rotY!);
  const hx=Math.abs(c)*b.hx+Math.abs(s)*b.hz,hz=Math.abs(s)*b.hx+Math.abs(c)*b.hz;
  minX=Math.min(minX,b.cx-hx);maxX=Math.max(maxX,b.cx+hx);minZ=Math.min(minZ,b.cz-hz);maxZ=Math.max(maxZ,b.cz+hz);
 }
 // 2-degree sampling chord sagitta is below 0.2mm; reserve 1mm more.
 return {...a,cx:(minX+maxX)/2,cz:(minZ+maxZ)/2,hx:(maxX-minX)/2+.001,hz:(maxZ-minZ)/2+.001,rotY:0};
}
export function mountStandaloneNamedDoor(plan:NamedDoorPlan){
 const parent=plan.mesh.parent;if(!parent)return null;
 const pivot=new THREE.Group();pivot.name='StandaloneNamedHinge_'+plan.id;parent.add(pivot);
 pivot.position.copy(parent.worldToLocal(plan.sourceHinge.clone()));pivot.updateWorldMatrix(true,false);pivot.attach(plan.mesh);
 pivot.position.copy(parent.worldToLocal(plan.hinge.clone()));
 const cur=(plan.initialOpen?plan.openYaw:plan.closedYaw)-plan.originalYaw;
 pivot.rotation.y=cur; pivot.updateWorldMatrix(true,true);
 plan.mesh.name=plan.id==='bath'?'Door_bath':'Door_entrance';
 return {pivot,mesh:plan.mesh,openRotY:plan.openYaw-plan.originalYaw,closedRotY:plan.closedYaw-plan.originalYaw,curRotY:cur,open:plan.initialOpen,named:plan};
}

// Exact nearby visible meshes only. Filter by broad measured world range
// before constructing source OBBs; retain all relevant walls/furniture.
export function namedDoorObstacles(plan:NamedDoorPlan,objects:readonly THREE.Object3D[],excluded:ReadonlySet<THREE.Object3D>,visible:(o:THREE.Object3D)=>boolean){
 const out:NamedDoorObstacle[]=[],reach=2*plan.halfWidth+plan.halfThickness+.08;
 const region=new THREE.Box3(new THREE.Vector3(plan.hinge.x-reach,plan.minY-.003,plan.hinge.z-reach),new THREE.Vector3(plan.hinge.x+reach,plan.maxY+.003,plan.hinge.z+reach));
 for(const o of objects){if(!(o instanceof THREE.Mesh)||excluded.has(o)||!visible(o))continue;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;if(!b)continue;
  o.updateWorldMatrix(true,false);if(!b.clone().applyMatrix4(o.matrixWorld).intersectsBox(region))continue;
  out.push({name:o.name,shape:wardrobeMeshObstacle(o)});
 }
 return out;
}
