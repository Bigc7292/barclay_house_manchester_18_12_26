import { circleBoxPenetration, walkMoveBlocked, type WalkCollisionBox } from './walkCollision';

export type SeatPhase = 'standing' | 'sitting' | 'seated' | 'rising';
export type SeatPoint = readonly [number, number, number];

export function g13SeatRequested(search: string) {
  const values = new URLSearchParams(search).getAll('g13Seat');
  return values.length === 1 && values[0] === '1';
}

export function canUseG13Seat(preset: string, fp: boolean, measuring: boolean, inspecting: boolean) {
  return preset === 'g13_lounge' && fp && !measuring && !inspecting;
}

/** Source-camera pose, not an architectural measurement. +Z is sofa front. */
export function sofaSeatLocalPose(localCamera: SeatPoint, bounds: { xMin: number; xMax: number; zMin: number; zMax: number; yMax: number }): SeatPoint | null {
  const width = bounds.xMax - bounds.xMin;
  if (width < 1.35 || width > 2.35 || bounds.zMax - bounds.zMin < .55 || bounds.yMax > 1.05) return null;
  const centerX = (bounds.xMin + bounds.xMax) / 2;
  const seatX = centerX + (localCamera[0] >= centerX ? 1 : -1) * width * .22;
  if (Math.abs(localCamera[0] - seatX) > .46 || localCamera[2] < bounds.zMax + .34 || localCamera[2] > bounds.zMax + .85) return null;
  const seatZ = bounds.zMin + (bounds.zMax - bounds.zMin) * .61;
  return [seatX, Math.max(1.18, bounds.yMax + .15), seatZ];
}

/** Horizontal body sweep, excluding only the identified sofa being sat on. */
export function seatPathClear(from: SeatPoint, to: SeatPoint, obstacles: readonly WalkCollisionBox[], floorY: number) {
  if (Math.abs(from[1] - (floorY + 1.55)) > .10 && Math.abs(to[1] - (floorY + 1.55)) > .10) return false;
  const near = obstacles.filter(o => (o.maxY === undefined || o.maxY >= floorY + .22) && (o.minY === undefined || o.minY <= floorY + 1.72));
  if (near.some(o => circleBoxPenetration(from[0], from[2], .34, o) > .005 || circleBoxPenetration(to[0], to[2], .34, o) > .005)) return false;
  return !walkMoveBlocked(from[0], from[2], to[0] - from[0], to[2] - from[2], near, .34, floorY);
}
