export interface WalkCollisionBox {
  id: string;
  cx: number;
  cz: number;
  hx: number;
  hz: number;
  rotY?: number;
  minY?: number;
  maxY?: number;
}

export function segmentCollisionBox(
  id: string,
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  thickness = 0.16,
): WalkCollisionBox {
  return {
    id,
    cx: (x1 + x2) / 2,
    cz: (z1 + z2) / 2,
    hx: Math.hypot(x2 - x1, z2 - z1) / 2,
    hz: thickness / 2,
    // Local +X must map to the segment direction. THREE rotation.y maps
    // +X to (cos, -sin), hence the negated atan2.
    rotY: -Math.atan2(z2 - z1, x2 - x1),
  };
}

export function placementCollisionBox(
  id: string,
  position: readonly [number, number, number],
  dims: readonly [number, number, number],
  rotY: number,
  shrink = 0.94,
): WalkCollisionBox {
  return {
    id,
    cx: position[0],
    cz: position[2],
    hx: (dims[0] * shrink) / 2,
    hz: (dims[2] * shrink) / 2,
    rotY,
    minY: position[1],
    maxY: position[1] + dims[1],
  };
}

/** Positive when the circle penetrates the oriented box, otherwise <= 0. */
export function circleBoxPenetration(
  x: number,
  z: number,
  radius: number,
  box: WalkCollisionBox,
): number {
  const rot = box.rotY ?? 0;
  const dx = x - box.cx;
  const dz = z - box.cz;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  // Inverse of THREE rotation.y: local x = cos*dx - sin*dz,
  // local z = sin*dx + cos*dz.
  const lx = cos * dx - sin * dz;
  const lz = sin * dx + cos * dz;
  const qx = Math.max(-box.hx, Math.min(box.hx, lx));
  const qz = Math.max(-box.hz, Math.min(box.hz, lz));
  const ex = lx - qx;
  const ez = lz - qz;
  const outside = Math.hypot(ex, ez);
  if (outside > 0) return radius - outside;
  // Centre inside: penetration is radius plus distance to nearest face.
  return radius + Math.min(box.hx - Math.abs(lx), box.hz - Math.abs(lz));
}

/**
 * Swept circle-vs-OBB test in small substeps. If a spawn/preset starts
 * overlapped, movement that reduces penetration (or exits) is allowed so
 * the user can always escape instead of being trapped by the volume.
 */
export function walkMoveBlocked(
  x: number,
  z: number,
  dx: number,
  dz: number,
  boxes: ReadonlyArray<WalkCollisionBox>,
  radius = 0.34,
  floorY = 0,
): boolean {
  const len = Math.hypot(dx, dz);
  if (len < 1e-6) return false;
  const steps = Math.max(1, Math.ceil(len / 0.04));
  for (const box of boxes) {
    if (box.maxY !== undefined && box.maxY < floorY + 0.22) continue;
    if (box.minY !== undefined && box.minY > floorY + 1.72) continue;
    const startPen = circleBoxPenetration(x, z, radius, box);
    for (let i = 1; i <= steps; i++) {
      const pen = circleBoxPenetration(
        x + (dx * i) / steps,
        z + (dz * i) / steps,
        radius,
        box,
      );
      if (pen > 0 && !(startPen > 0 && pen < startPen - 1e-5)) return true;
    }
  }
  return false;
}
