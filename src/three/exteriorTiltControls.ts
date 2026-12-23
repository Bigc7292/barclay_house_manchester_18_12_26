import { Box3, MathUtils, Spherical, Vector3, type PerspectiveCamera } from 'three';
import { useCanonicalExterior } from '../utils/canonicalRoute';

export type VerticalLook = 'up' | 'down';
export function explicitTiltRequested(search: string) {
  const flags = new URLSearchParams(search).getAll('tiltControls');
  return useCanonicalExterior(search) && (flags.length===0 || (flags.length===1 && flags[0]==='1'));
}
export function shouldResetExteriorViewport(previousPortrait: boolean | null, portrait: boolean) {
  return previousPortrait===null || previousPortrait!==portrait;
}

/** One accessible action uses the current orbit radius/azimuth and existing
 * viewer safety constraints. No substitute pointer/gesture implementation. */
export function stepExteriorLook(
  camera: PerspectiveCamera, target: Vector3, direction: VerticalLook,
  minPolar: number, maxPolar: number, constrain: () => void, bounds?: Box3,
): 'moved' | 'limit' {
  const previous = camera.position.clone();
  const previousTarget = target.clone();
  const offset = new Vector3().subVectors(previous,target);
  if (offset.lengthSq()<1e-8 || ![...offset.toArray(),...target.toArray(),minPolar,maxPolar].every(Number.isFinite)) return 'limit';
  const spherical = new Spherical().setFromVector3(offset);
  spherical.phi = MathUtils.clamp(spherical.phi+(direction==='up'?1:-1)*MathUtils.degToRad(8),Math.max(.000001,minPolar),Math.min(Math.PI-.000001,maxPolar));
  camera.position.copy(target).add(offset.setFromSpherical(spherical));
  constrain();
  // Existing old above-target gesture behavior is unchanged. Explicit action
  // must additionally not introduce an above-target move into verified mesh.
  const halfY = camera.near*Math.tan(MathUtils.degToRad(camera.fov)/2);
  const margin = Math.hypot(camera.near,halfY,halfY*camera.aspect)+.15;
  if (![...camera.position.toArray()].every(Number.isFinite) ||
      (bounds && bounds.clone().expandByScalar(margin).containsPoint(camera.position)) ||
      camera.position.y<Math.max(.65,-.48+margin)-1e-7) {
    camera.position.copy(previous);
    target.copy(previousTarget);
    camera.lookAt(target);
    return 'limit';
  }
  camera.lookAt(target);
  return camera.position.distanceToSquared(previous)>1e-10?'moved':'limit';
}
