import { Box3, MathUtils, Ray, Spherical, Vector3, type PerspectiveCamera } from 'three';
import { useCanonicalExterior } from '../utils/canonicalRoute';

export const buildingTiltMaxPolar = Math.PI * 2 / 3;
export function buildingTiltRequested(search: string) {
  const flags = new URLSearchParams(search).getAll('buildingTilt');
  return useCanonicalExterior(search) && (flags.length === 0 || (flags.length === 1 && flags[0] === '1'));
}
export function validTiltBounds(box: Box3) {
  return !box.isEmpty() && [...box.min.toArray(),...box.max.toArray()].every(Number.isFinite)
    && box.getSize(new Vector3()).length() < 120;
}

/** Clamp the newly enabled below-target orbit to floor and verified model clearance.
 * Preserve safe radius/azimuth/target and all old above-horizon interactions.
 * If the requested new low eye would enter the model, move out along the same
 * horizontal azimuth to the conservative footprint edge. Position corrected
 * before the next scheduled draw; never recursively call OrbitControls.update().
 */
export function constrainBuildingTilt(camera: PerspectiveCamera, target: Vector3, bounds: Box3) {
  if (!validTiltBounds(bounds) || camera.position.y >= target.y) return;
  const offset = new Vector3().subVectors(camera.position,target);
  if (![...offset.toArray(),...target.toArray(),camera.aspect,camera.fov,camera.near].every(Number.isFinite) || offset.lengthSq() < 1e-8) return;
  const nearHalfY = camera.near * Math.tan(MathUtils.degToRad(camera.fov)/2);
  const nearRadius = Math.hypot(camera.near,nearHalfY,nearHalfY*camera.aspect);
  const margin = nearRadius+.15;
  const minEyeY = Math.max(.65,-.48+margin);
  const spherical = new Spherical().setFromVector3(offset);
  spherical.radius = MathUtils.clamp(spherical.radius,7,240);
  const maxFloorPolar = Math.acos(MathUtils.clamp((minEyeY-target.y)/spherical.radius,-1,1));
  spherical.phi = Math.min(spherical.phi,buildingTiltMaxPolar,maxFloorPolar);
  camera.position.copy(target).add(offset.setFromSpherical(spherical));

  // The raw bounding volume includes hidden/masked geometry, deliberately
  // conservative. A horizontal ray exits the padded footprint without
  // changing eye height or azimuth, so no floor violation when radius grows.
  const safe = bounds.clone().expandByScalar(margin);
  if (safe.containsPoint(camera.position)) {
    const horizontal = new Vector3(offset.x,0,offset.z);
    if (horizontal.lengthSq()<1e-8) horizontal.set(0,0,1);
    horizontal.normalize();
    const exit = new Ray(camera.position,horizontal).intersectBox(safe,new Vector3());
    if (exit) camera.position.copy(exit).addScaledVector(horizontal,.01);
  }
  camera.lookAt(target);
}
