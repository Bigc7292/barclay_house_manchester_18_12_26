import { seatObstacleSnapshot, seatSampledMinimum, seatSweepCandidates, type SeatObstacleSnapshot } from './g13SeatBroadphase';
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

/** Narrow intent only, never a direct contact pose. Called only for explicit
 * Sit on the visible modern G13 sofa. The entry still has to move inward
 * into the original strict guard by an ordinary reversible standing sweep. */
export function modernSeatLateralIntent(localCamera: SeatPoint, bounds: SeatContactBounds): SeatPoint | null {
  if (sofaSeatLocalPose(localCamera,bounds) || Math.abs(localCamera[1]-1.55)>.10) return null;
  const width=bounds.xMax-bounds.xMin;
  if(width<1.35 || width>2.35 || bounds.zMax-bounds.zMin<.55 || bounds.yMax>1.05) return null;
  const center=(bounds.xMin+bounds.xMax)/2;
  const seatX=center+(localCamera[0]>=center?1:-1)*width*.22;
  const lateral=Math.abs(localCamera[0]-seatX);
  const edgeOverrun=Math.max(0,bounds.xMin-localCamera[0],localCamera[0]-bounds.xMax);
  if(lateral<=.46 || lateral>.52 || edgeOverrun>.06 || localCamera[2]<bounds.zMax+.34 || localCamera[2]>bounds.zMax+.85) return null;
  return [seatX,Math.max(1.18,bounds.yMax+.15),bounds.zMin+(bounds.zMax-bounds.zMin)*.61];
}

/** Horizontal body sweep, excluding only the identified sofa being sat on. */
export function seatPathClear(from: SeatPoint, to: SeatPoint, obstacles: readonly WalkCollisionBox[], floorY: number, snapshot?:SeatObstacleSnapshot) {
  if (Math.abs(from[1] - (floorY + 1.55)) > .10 && Math.abs(to[1] - (floorY + 1.55)) > .10) return false;
  return seatHorizontalSweepClear(from, to, obstacles, floorY,snapshot);
}

// Same collision radius, endpoint checks and swept obstacle test used by the
// standing-to-seat path. Never used for ordinary camera walking.
function seatHorizontalSweepClear(from: SeatPoint, to: SeatPoint, obstacles: readonly WalkCollisionBox[], floorY: number, snapshot?:SeatObstacleSnapshot) {
  const near = seatSweepCandidates(from,to,obstacles,floorY,.34,snapshot);
  if (near.some(o => circleBoxPenetration(from[0], from[2], .34, o) > .005 || circleBoxPenetration(to[0], to[2], .34, o) > .005)) return false;
  return !walkMoveBlocked(from[0], from[2], to[0] - from[0], to[2] - from[2], near, .34, floorY);
}


/** Second contact-only leg, after a verified explicit seating approach: eye
 * stays at seated height and the full existing .34m non-sofa sweep applies. */
export function seatContactSegmentClear(from: SeatPoint, to: SeatPoint, obstacles: readonly WalkCollisionBox[], floorY: number, snapshot?:SeatObstacleSnapshot) {
  if (Math.min(from[1], to[1]) < floorY + 1.12 || Math.max(from[1], to[1]) > floorY + 1.65) return false;
  return seatHorizontalSweepClear(from, to, obstacles, floorY,snapshot);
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
  edgeMargin = .037, forwardShift = .03,
): SeatPoint | null {
  // Preserve the original far/behind/size guard even for direct helper calls.
  const expected = sofaSeatLocalPose(stand, sofa);
  if (!expected || expected.some((v, i) => Math.abs(v - seat[i]) > .005)) return null;
  if (arms.length !== 2 || stand[1] < sofa.yMax + .15 || seat[1] < sofa.yMax + .15) return null;
  const right = seat[0] >= (sofa.xMin + sofa.xMax) / 2;
  if (edgeMargin < .025 || edgeMargin > .10 || forwardShift < -.06 || forwardShift > .18) return null;
  const edgeX = right ? cushion.xMax - edgeMargin : cushion.xMin + edgeMargin;
  const edgeZ = Math.min(cushion.zMax - .06, Math.max(cushion.zMin + .06, seat[2] + forwardShift));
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


/** Dense conservative lower bound of extra clearance beyond the existing
 * .34m body radius. The signed circle/box distance is 1-Lipschitz, so
 * subtract half the sample spacing instead of trusting a lucky sampled gap. */
export function seatSegmentExtraClearance(from: SeatPoint, to: SeatPoint, obstacles: readonly WalkCollisionBox[], floorY: number, snapshot?:SeatObstacleSnapshot) {
  const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
  const steps = Math.max(1, Math.ceil(length / .005));
  const clearance=seatSampledMinimum(from,to,obstacles,floorY,.34,steps,snapshot);
  return clearance - length / steps / 2;
}

export const SEAT_ARC_MIN_EXTRA_CLEARANCE_M = .02;

/** Deterministic maximum-minimum clearance search over authored contact
 * envelope. All old radius/endpoint/sweep checks stay mandatory both ways;
 * the additional threshold is stricter, not a collision relaxation. */
export function chooseModernSeatContactArc(
  stand:SeatPoint,seat:SeatPoint,sofa:SeatContactBounds,cushion:SeatContactBounds,arms:readonly SeatContactBounds[],
  toWorld:(pose:SeatPoint)=>SeatPoint,obstacles:readonly WalkCollisionBox[],floorY:number,
): {waypoint:SeatPoint;clearance:number}|null {
  return chooseModernSeatContactArcSnapshot(stand,seat,sofa,cushion,arms,toWorld,obstacles,floorY,seatObstacleSnapshot(obstacles,floorY),new Map());
}
function chooseModernSeatContactArcSnapshot(
  stand: SeatPoint, seat: SeatPoint, sofa: SeatContactBounds,
  cushion: SeatContactBounds, arms: readonly SeatContactBounds[],
  toWorld: (pose: SeatPoint) => SeatPoint, obstacles: readonly WalkCollisionBox[],
  floorY: number,snapshot:SeatObstacleSnapshot,
  slideMemo:Map<string,{clear:boolean;clearance?:number}>,
): { waypoint: SeatPoint; clearance: number } | null {
  const from = toWorld(stand), to = toWorld(seat);
  let best: { waypoint: SeatPoint; clearance: number; length: number } | null = null;
  for (const edge of [.025, .03, .037, .045, .055, .065, .08, .10]) {
    for (const shift of [-.06, -.03, 0, .03, .06, .09, .12, .15, .18]) {
      const waypoint = modernSeatContactWaypoint(stand, seat, sofa, cushion, arms, edge, shift);
      if (!waypoint) continue;
      const mid = toWorld(waypoint);
      if (!seatPathClear(from,mid,obstacles,floorY,snapshot)||!seatPathClear(mid,from,obstacles,floorY,snapshot))continue;
      // Repeated contact slide options use identical points and immutable
      // obstacle snapshots during this explicit synchronous search only.
      // Ordinary Walk and all later runtime revalidation remain fresh.
      const key=[...mid,...to].map(n=>Object.is(n,-0)?'-0':String(n)).join(',');
      let slide=slideMemo.get(key);
      if(!slide){slide={clear:seatContactSegmentClear(mid,to,obstacles,floorY,snapshot)&&seatContactSegmentClear(to,mid,obstacles,floorY,snapshot)};slideMemo.set(key,slide);}
      if(!slide.clear)continue;
      const entryClearance=seatSegmentExtraClearance(from,mid,obstacles,floorY,snapshot);
      if(slide.clearance===undefined)slide.clearance=seatSegmentExtraClearance(mid,to,obstacles,floorY,snapshot);
      const clearance=Math.min(entryClearance,slide.clearance);
      const length = Math.hypot(mid[0] - from[0], mid[2] - from[2]) + Math.hypot(to[0] - mid[0], to[2] - mid[2]);
      if (clearance < SEAT_ARC_MIN_EXTRA_CLEARANCE_M) continue;
      if (!best || clearance > best.clearance + 1e-6 || (Math.abs(clearance - best.clearance) <= 1e-6 && length < best.length)) best = { waypoint, clearance, length };
    }
  }
  return best && {waypoint:best.waypoint,clearance:best.clearance};
}
/** A contact-only Sit action may search at most 20cm for a better standing
 * entry. This does not move normal Walk or weaken any collision; caller must
 * supply the same ordinary Walk body/ray check from arbitrary world origins. */
export const SEAT_AUTO_APPROACH_MAX_M = .20;
export function modernSeatApproachLaneClear(
  from: SeatPoint, to: SeatPoint, standingObstacles: readonly WalkCollisionBox[],
  floorY: number, ordinaryWalkClear: (a: SeatPoint, b: SeatPoint) => boolean, snapshot?:SeatObstacleSnapshot,
) {
  const distance=Math.hypot(to[0]-from[0],to[2]-from[2]);
  return distance > 1e-5 && distance <= SEAT_AUTO_APPROACH_MAX_M + 1e-6 &&
    Math.abs(from[1]-to[1]) <= .005 &&
    Math.abs(from[1]-(floorY+1.55)) <= .10 && Math.abs(to[1]-(floorY+1.55)) <= .10 &&
    seatPathClear(from,to,standingObstacles,floorY,snapshot) && seatPathClear(to,from,standingObstacles,floorY,snapshot) &&
    ordinaryWalkClear(from,to) && ordinaryWalkClear(to,from);
}

export function chooseModernSeatAutoApproach(
  stand: SeatPoint, seat: SeatPoint, sofa: SeatContactBounds, cushion: SeatContactBounds,
  arms: readonly SeatContactBounds[], toWorld: (pose: SeatPoint) => SeatPoint,
  contactObstacles: readonly WalkCollisionBox[], standingObstacles: readonly WalkCollisionBox[],
  floorY: number, ordinaryWalkClear: (a: SeatPoint,b: SeatPoint)=>boolean,
  floorAt: (x:number,z:number)=>number, allowLateralIntent = false,
): {entry:SeatPoint;waypoint:SeatPoint;clearance:number} | null {
  const strict=sofaSeatLocalPose(stand,sofa);
  const initial=strict ?? (allowLateralIntent ? modernSeatLateralIntent(stand,sofa) : null);
  // A far/behind-camera click can never initiate an automatic approach.
  if(!initial || initial.some((v,i)=>Math.abs(v-seat[i])>.005))return null;
  const from=toWorld(stand),side=seat[0]>=(sofa.xMin+sofa.xMax)/2?1:-1;
  const standingSnapshot=seatObstacleSnapshot(standingObstacles,floorY),contactSnapshot=seatObstacleSnapshot(contactObstacles,floorY);
  const slideMemo=new Map<string,{clear:boolean;clearance?:number}>();
  let best:{entry:SeatPoint;waypoint:SeatPoint;clearance:number;distance:number}|null=null;
  // Lateral intent must move inward to a strict same-cushion entry. It
  // cannot initiate either contact leg directly. Strict initial poses retain
  // their existing outward search, including the prior camera behavior.
  const lateralOffsets = strict ? [0,.02,.04,.06,.08,.10,.14,.18] : [-.02,-.04,-.06,-.08,-.10,-.12];
  for(const outward of lateralOffsets)for(const dz of [0,.03,.06,.10,.14,-.03,-.06]){
    if(Math.hypot(outward,dz)<1e-5 || Math.hypot(outward,dz)>SEAT_AUTO_APPROACH_MAX_M)continue;
    const entryLocal:SeatPoint=[stand[0]+side*outward,stand[1],stand[2]+dz];
    const sameSeat=sofaSeatLocalPose(entryLocal,sofa);
    if(!sameSeat || sameSeat.some((v,i)=>Math.abs(v-seat[i])>.005))continue;
    const entry=toWorld(entryLocal);
    if(Math.abs(floorAt(entry[0],entry[2])-floorY)>.01 ||
       Math.hypot(entry[0]-from[0],entry[2]-from[2])>SEAT_AUTO_APPROACH_MAX_M+1e-6)continue;
    const standClearance=seatSegmentExtraClearance(entry,entry,standingObstacles,floorY,standingSnapshot);
    if(standClearance<SEAT_ARC_MIN_EXTRA_CLEARANCE_M || (best && standClearance<best.clearance-1e-6))continue;
    if(!modernSeatApproachLaneClear(from,entry,standingObstacles,floorY,ordinaryWalkClear,standingSnapshot))continue;
    const arc=chooseModernSeatContactArcSnapshot(entryLocal,seat,sofa,cushion,arms,toWorld,contactObstacles,floorY,contactSnapshot,slideMemo);
    if(!arc)continue;
    const waypoint=toWorld(arc.waypoint);
    if(Math.abs(floorAt(waypoint[0],waypoint[2])-floorY)>.01)continue;
    const clearance=Math.min(standClearance,arc.clearance),distance=Math.hypot(entry[0]-from[0],entry[2]-from[2]);
    if(!best || clearance>best.clearance+1e-6 || (Math.abs(clearance-best.clearance)<=1e-6 && distance<best.distance))
      best={entry:entryLocal,waypoint:arc.waypoint,clearance,distance};
  }
  return best && {entry:best.entry,waypoint:best.waypoint,clearance:best.clearance};
}
