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
  return seatHorizontalSweepClear(from, to, obstacles, floorY);
}

// Same collision radius, endpoint checks and swept obstacle test used by the
// standing-to-seat path. Never used for ordinary camera walking.
function seatHorizontalSweepClear(from: SeatPoint, to: SeatPoint, obstacles: readonly WalkCollisionBox[], floorY: number) {
  const near = obstacles.filter(o => (o.maxY === undefined || o.maxY >= floorY + .22) && (o.minY === undefined || o.minY <= floorY + 1.72));
  if (near.some(o => circleBoxPenetration(from[0], from[2], .34, o) > .005 || circleBoxPenetration(to[0], to[2], .34, o) > .005)) return false;
  return !walkMoveBlocked(from[0], from[2], to[0] - from[0], to[2] - from[2], near, .34, floorY);
}


/** Second contact-only leg, after a verified explicit seating approach: eye
 * stays at seated height and the full existing .34m non-sofa sweep applies. */
export function seatContactSegmentClear(from: SeatPoint, to: SeatPoint, obstacles: readonly WalkCollisionBox[], floorY: number) {
  if (Math.min(from[1], to[1]) < floorY + 1.12 || Math.max(from[1], to[1]) > floorY + 1.65) return false;
  return seatHorizontalSweepClear(from, to, obstacles, floorY);
}

export interface SeatContactBounds {
  xMin: number; xMax: number; zMin: number; zMax: number; yMax: number;
}

/**
 * Optional modern-sofa-only contact arc. Both legs are sampled in the actual
 * named cushion/arm local bounds. It enters from the front, avoids projecting
 * across either arm, and slides inward above the same cushion. The caller
 * separately verifies the full .34m world obstacle sweep for both directions.
 * These are camera interaction poses, not surveyed seating dimensions.
 */
export function modernSeatContactWaypoint(
  stand: SeatPoint, seat: SeatPoint, sofa: SeatContactBounds,
  cushion: SeatContactBounds, arms: readonly SeatContactBounds[],
): SeatPoint | null {
  // Preserve the original far/behind/size guard even for direct helper calls.
  const expected = sofaSeatLocalPose(stand, sofa);
  if (!expected || expected.some((v, i) => Math.abs(v - seat[i]) > .005)) return null;
  if (arms.length !== 2 || stand[1] < sofa.yMax + .15 || seat[1] < sofa.yMax + .15) return null;
  const right = seat[0] >= (sofa.xMin + sofa.xMax) / 2;
  const edgeMargin = .037;
  const edgeX = right ? cushion.xMax - edgeMargin : cushion.xMin + edgeMargin;
  const edgeZ = Math.min(cushion.zMax - .06, Math.max(cushion.zMin + .06, seat[2] + .03));
  const waypoint: SeatPoint = [edgeX, seat[1], edgeZ];
  const inset = .012;
  const onCushion = (x: number, z: number) =>
    x >= cushion.xMin + inset && x <= cushion.xMax - inset &&
    z >= cushion.zMin + inset && z <= cushion.zMax;
  if (!onCushion(waypoint[0], waypoint[2]) || !onCushion(seat[0], seat[2])) return null;
  if (stand[2] <= cushion.zMax || waypoint[2] >= stand[2]) return null;
  // The camera projection never enters arm bounds, even though the eye is
  // above them. The intentional sofa contact begins only from the seat front.
  const leg = (a: SeatPoint, b: SeatPoint) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / .005));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
      if (y < sofa.yMax + .15) return false;
      if (arms.some(arm => x >= arm.xMin - inset && x <= arm.xMax + inset && z >= arm.zMin - inset && z <= arm.zMax + inset)) return false;
      if (z <= cushion.zMax && !onCushion(x, z)) return false;
    }
    return true;
  };
  return leg(stand, waypoint) && leg(waypoint, seat) ? waypoint : null;
}
