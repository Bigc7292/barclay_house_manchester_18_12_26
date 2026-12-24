import * as THREE from 'three';
import { LOWER_GF_WALLS } from '../data/lowerGfPlan';
import type { WalkCollisionBox } from './walkCollision';

/** Exact oriented proxy for the first canal-window lower masonry box only.
 * The authored wall is rotated; an additional world AABB in the seat-only
 * obstacle list falsely occupies open room space. Preserve the original
 * fallback for every unexpected mesh/transform; the padded analytic wall
 * and ordinary Walk collision/raycast are not changed. */
export function g13SeatFirstCanalWallObb(mesh: THREE.Object3D): WalkCollisionBox | null {
  if (!(mesh instanceof THREE.Mesh) || mesh.parent?.name !== 'Wall_ext_north_canal' || !(mesh.geometry instanceof THREE.BoxGeometry)) return null;
  const wall=LOWER_GF_WALLS.find(w=>w.id==='ext_north_canal');
  const op=wall?.openings?.[0];
  if(!wall||!op||op.kind!=='window'||wall.thicknessM===undefined)return null;
  const dx=wall.end[0]-wall.start[0],dz=wall.end[1]-wall.start[1],length=Math.hypot(dx,dz);
  const angle=-Math.atan2(dz,dx),t=(op.t0+op.t1)/2;
  const expectedCenter=[wall.start[0]+dx*t,(wall.baseY+op.bottomY)/2,wall.start[1]+dz*t];
  const expectedDims=[length*(op.t1-op.t0),op.bottomY-wall.baseY,wall.thicknessM];
  // Use the actual geometry and world matrix, not a transient mesh ID, an
  // assumed angle, or a projected world box. Only this authored direct child
  // is recognized when its actual signature matches the source dimensions.
  mesh.geometry.computeBoundingBox();
  const b=mesh.geometry.boundingBox;
  if(!b||b.isEmpty())return null;
  const size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());
  const e=mesh.matrixWorld.elements,tol=1e-5;
  const cos=Math.cos(angle),sin=Math.sin(angle);
  // Strict rotation-only world basis prevents accepting scale/shear/tilt or
  // mirrored/offset future variants as the previously verified wall box.
  const axes=[e[0],e[1],e[2],e[4],e[5],e[6],e[8],e[9],e[10]];
  const expectedAxes=[cos,0,-sin,0,1,0,sin,0,cos];
  if(axes.some((v,i)=>!Number.isFinite(v)||Math.abs(v-expectedAxes[i])>tol))return null;
  const dim=size.toArray();
  if(dim.some((v,i)=>!Number.isFinite(v)||Math.abs(v-expectedDims[i])>tol)||center.length()>tol)return null;
  center.applyMatrix4(mesh.matrixWorld);
  if(center.toArray().some((v,i)=>!Number.isFinite(v)||Math.abs(v-expectedCenter[i])>tol))return null;
  return{id:'seat_g13_canal_first_window_lower_obb',cx:center.x,cz:center.z,hx:size.x/2,hz:size.z/2,
    rotY:Math.atan2(-e[2],e[0]),minY:center.y-size.y/2,maxY:center.y+size.y/2};
}
