import * as THREE from 'three';

/** The review is off by default and duplicate/escaped/malformed values fail closed. */
export function g13GroundingReviewRequested(search: string): boolean {
  const values = new URLSearchParams(search).getAll('g13GroundingReview');
  return values.length === 1 && values[0] === '1' &&
    search.replace(/^\?/, '').split('&').includes('g13GroundingReview=1');
}

/** Move only a G13 furnishing's verified visible base onto its actual receiver.
 * An exact mesh name is required for the primary pot: its concealed pebbles
 * are lower than the visible ceramic pot. Unknown alternate donors stay put.
 * A non-flat or incomplete receiver is rejected, never extrapolated.
 */
export function groundG13VisibleBase(
  mounted: THREE.Group,
  receiver: THREE.Object3D,
  visibleBaseName?: string,
): number | null {
  const base = visibleBaseName ? mounted.getObjectByName(visibleBaseName) : mounted;
  if (!base || !mounted.parent) return null;
  mounted.updateWorldMatrix(true, true);
  receiver.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3().setFromObject(base, true);
  if (bounds.isEmpty()) return null;
  const { min, max } = bounds;
  const ray = new THREE.Raycaster();
  const heights: number[] = [];
  // Corners and centre conservatively require the complete loaded footprint to
  // be over the receiver, not merely the group's origin.
  for (const x of [min.x, (min.x + max.x) / 2, max.x]) {
    for (const z of [min.z, (min.z + max.z) / 2, max.z]) {
      ray.set(new THREE.Vector3(x, max.y + 1, z), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObject(receiver, true)[0];
      if (!hit || !Number.isFinite(hit.point.y)) return null;
      heights.push(hit.point.y);
    }
  }
  if (Math.max(...heights) - Math.min(...heights) > 0.001) return null;
  const delta = Math.max(...heights) - min.y;
  // Contact correction only; no relocating misregistered furniture.
  if (Math.abs(delta) > 0.035) return null;
  const origin = mounted.getWorldPosition(new THREE.Vector3());
  origin.y += delta;
  mounted.position.copy(mounted.parent.worldToLocal(origin));
  mounted.updateWorldMatrix(true, true);
  return delta;
}

/** Preserve audited X/Z donor width/depth and floor contact; fill only the
 * missing vertical catalogue height inside the existing undercounter bay.
 * Do not apply to an unknown asset, out-of-tolerance donor, or over-height target.
 */
export function fitG13UndercounterHeight(
  slot: THREE.Group,
  actualHeight: number,
  catalogueHeight: number,
  worktopUnderside: number,
): boolean {
  if (!Number.isFinite(actualHeight) || !Number.isFinite(catalogueHeight) ||
      actualHeight <= 0 || catalogueHeight <= actualHeight ||
      catalogueHeight > worktopUnderside || catalogueHeight / actualHeight > 1.15) return false;
  slot.scale.y *= catalogueHeight / actualHeight;
  return true;
}
