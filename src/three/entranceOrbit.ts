import { MathUtils, MOUSE, TOUCH, Spherical, Vector3, type PerspectiveCamera } from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { BuildingView } from '../data/buildingViews';
import { useCanonicalExterior } from '../utils/canonicalRoute';

export function entranceOrbitRequested(search: string): boolean {
  const flags = new URLSearchParams(search).getAll('entranceOrbit');
  return useCanonicalExterior(search) && (flags.length === 0 || (flags.length === 1 && flags[0] === '1'));
}

// Existing doorway frame bounds x[-1.927,1.371], y[0,5.323];
// all canonical and selected overlay raw vertices z<=17.3345 after origin shift.
export const entranceOrbit = {
  minRadius: 5, maxRadius: 240, minPolar: Math.PI/3,
  maxPolar: 2*Math.PI/3, maxAzimuth: Math.PI/6,
  minEyeY: .65, minEyeZ: 18, targetZ: 15,
} as const;

export function configureEntranceOrbit(controls: OrbitControls, view: BuildingView, enabled: boolean) {
  const active = enabled && view === 'entrance';
  controls.minPolarAngle = active ? entranceOrbit.minPolar : 0;
  controls.maxPolarAngle = active ? entranceOrbit.maxPolar : Math.PI/2;
  controls.minAzimuthAngle = active ? -entranceOrbit.maxAzimuth : -Infinity;
  controls.maxAzimuthAngle = active ? entranceOrbit.maxAzimuth : Infinity;
  controls.minDistance = active ? entranceOrbit.minRadius : 7;
  controls.maxDistance = 240;
  controls.enablePan = active;
  controls.mouseButtons = { LEFT: MOUSE.ROTATE, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN };
  controls.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
  return active;
}

/** Apply after OrbitControls updates but before a scheduled renderer draw.
 * Preserve the requested orbit offset while clamping pan to the portal.
 * No nested controls.update(): OrbitControls caches final change pose itself.
 */
export function constrainEntrancePose(camera: PerspectiveCamera, target: Vector3) {
  const limits = entranceOrbit;
  const offset = new Vector3().subVectors(camera.position, target);
  if (![...offset.toArray(),...target.toArray()].every(Number.isFinite) || offset.lengthSq() < 1e-8) {
    target.set(-.3,2.9,15); camera.position.set(1.5,3,29); camera.lookAt(target); return;
  }
  target.set(MathUtils.clamp(target.x,-1.5,.9),MathUtils.clamp(target.y,1.2,5.2),limits.targetZ);
  const spherical = new Spherical().setFromVector3(offset);
  spherical.radius = MathUtils.clamp(spherical.radius,limits.minRadius,limits.maxRadius);
  spherical.theta = MathUtils.clamp(spherical.theta,-limits.maxAzimuth,limits.maxAzimuth);
  const floorPolar = Math.acos(MathUtils.clamp((limits.minEyeY-target.y)/spherical.radius,-1,1));
  spherical.phi = MathUtils.clamp(spherical.phi,limits.minPolar,Math.min(limits.maxPolar,floorPolar));
  camera.position.copy(target).add(offset.setFromSpherical(spherical));
  if (camera.position.z < limits.minEyeZ || camera.position.y < limits.minEyeY-1e-8) {
    target.set(-.3,2.9,15); camera.position.set(1.5,3,29);
  }
  camera.lookAt(target);
}
