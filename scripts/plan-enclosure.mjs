import { ExtrudeGeometry, Shape, Vector2 } from 'three';

// Illustrative exterior outline transcribed from drawing 12982/2017 Rev A,
// calibrated to its dimensioned grid. Metres east/north of the drawing's
// street-side west roof corner. Not a survey or a fabrication model.
export const planOutline = [
  [11.55, 9.55], [17.90, 9.55], [17.90, 16.40],
  [15.55, 16.40], [15.55, 17.55], [11.55, 17.55],
];
const inside = (x, z, polygon) => {
  let contained = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, , zi] = polygon[i], [xj, , zj] = polygon[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) contained = !contained;
  }
  return contained;
};

export function buildPlanEnclosure(roof, roofToEnclosure, oldBounds) {
  const m=roofToEnclosure.elements;
  if (roof.length!==13 || [m[1],m[9],m[5]-1].some(v=>Math.abs(v)>1e-6)) {
    throw Error('Recheck the enclosure transform before registering the plan');
  }
  const [a, b] = roof; // base-model order: west and east ends of street edge
  const width = Math.hypot(b[0] - a[0], b[2] - a[2]);
  if (width < 37.3 || width > 37.8 || b[0] <= a[0]) throw Error('Unexpected street roof edge');
  const eastX = (b[0] - a[0]) / width, eastZ = (b[2] - a[2]) / width;
  const shape = new Shape(planOutline.map(([east, north]) => {
    const x = a[0] + east * eastX + north * eastZ;
    const z = a[2] + east * eastZ - north * eastX;
    if (!inside(x, z, roof)) throw Error('Proposed enclosure falls outside the original roof');
    return new Vector2(x, -z);
  }));
  const height = oldBounds.max[1] - oldBounds.min[1];
  if (Math.abs(oldBounds.min[1] - a[1] - m[13]) > 0.001 || !(height > 0)) {
    throw Error('Original enclosure and deck levels differ; review base mesh');
  }
  // Keep the previous display height. The plan does not verify an elevation.
  const geometry = new ExtrudeGeometry(shape, {depth:height, bevelEnabled:false, steps:1});
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, a[1], 0);
  // Write vertices in the enclosure's local frame. Its parent already
  // rotates and translates the front frame relative to the roof body.
  return geometry.applyMatrix4(roofToEnclosure);
}
