import * as T from 'three';
import type {MeshSweep} from './splitLevelLocomotion';
/** Existing independent viewer ray side/front distances, unchanged. All actual non-support meshes are targets; actual source-proven supports are handled by explicit floor/portal contract. */
export const SPLIT_NATIVE_RAY = Object.freeze({sideM:.22,frontM:.38,sideFrontM:.30,heightsM:[.25,.75,1.25,1.58] as const});
export function createSplitLevelMeshSweep(targets:readonly T.Mesh[],onHit?:(id:string,distance:number)=>void):MeshSweep {
 if(!targets.length)throw new Error('Actual mesh collision targets required');
 const fixed=[...targets],origin=new T.Vector3(),direction=new T.Vector3(),ray=new T.Raycaster();
 return q=>{
  const dx=q.toXZ[0]-q.fromXZ[0],dz=q.toXZ[1]-q.fromXZ[1],len=Math.hypot(dx,dz);if(len<1e-8)return false;
  direction.set(dx/len,0,dz/len);const floors=q.fromFloorY===q.toFloorY?[q.fromFloorY]:[q.fromFloorY,q.toFloorY];
  for(const floor of floors)for(const h of SPLIT_NATIVE_RAY.heightsM)for(const s of [-SPLIT_NATIVE_RAY.sideM,0,SPLIT_NATIVE_RAY.sideM]){
   origin.set(q.fromXZ[0]-s*direction.z,floor+h,q.fromXZ[1]+s*direction.x);ray.set(origin,direction);ray.far=len+(s===0?SPLIT_NATIVE_RAY.frontM:SPLIT_NATIVE_RAY.sideFrontM);
   const hit=ray.intersectObjects(fixed,false).find(h=>h.object.visible);
   if(hit){onHit?.(hit.object.name,hit.distance);return true;}
  }
  return false;
 };
}
