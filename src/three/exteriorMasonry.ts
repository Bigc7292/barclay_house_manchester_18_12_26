import { Mesh, MeshStandardMaterial, Vector2, Vector3, type Color, type Object3D } from 'three';
import { narrowPatinaBaseKey } from './exteriorPatina';
import type { TimeOfDayKey } from '../data/barclayGeo';

// Candidate whitewalls2 small-patch check (awaiting Colin visual
// confirmation per side before expanding; not live).
// Front stone/faience materials and scales are preserved exactly (delta 0).
// Full-strength non-front multipliers matching the front Noon albedo (upper
// faience linear (0.216,0.193,0.154), lower limestone (0.226,0.209,0.163))
// overshot on the left elevation (~2x the needed darkening), so the values
// below apply ~55% of that candidate change as rendered (measured patch
// luma; ~75% interpolation in linear multiplier space after gamma/ACES),
// with channel balance set for rendered R-B <= +8 and upper/lower kept
// within a small gap (west gap <= 8 luma). Height blend is
// smoothstep(5.5,6.1,y). Other times of day scale the multiplier by
// frontScale(tod)/frontScale(noon), lower walls following limestone and
// upper walls following faience.
type FrontKind = 'limestone' | 'faience';
export type MasonryKind = FrontKind | 'concrete' | 'westConcrete' | 'canal' | 'rear' | 'reveal'
  | 'sillTrim' | 'roof' | 'slab' | 'plant';
const frontScale: Record<TimeOfDayKey, Record<FrontKind, number>> = {
  morning: { limestone: 0.37, faience: 0.41 },
  noon: { limestone: 0.31, faience: 0.35 },
  golden: { limestone: 0.35, faience: 0.39 },
  night: { limestone: 1, faience: 1 },
};
type Rgb = readonly [number, number, number];
const concreteUpper: Rgb = [0.530, 0.462, 0.372];
export const wallMultipliers: Record<string, { upper: Rgb; lower: Rgb }> = {
  concrete: { upper: concreteUpper, lower: [0.537, 0.469, 0.380] },
  // Colin 2026-12-24: left (west) wall still white-ish, a little more
  // warm/darker matching front; right/back kept. The west wall is the
  // 'West concrete' / 'Concrete_block.001 - west' overlay material, which
  // was never classified, so it rendered unmultiplied (~160,155,150 noon
  // vs front ~155,149,138). Gentle relative gain only: full concrete
  // multiplier would crush it well below the front.
  westConcrete: { upper: [0.880, 0.855, 0.790], lower: [0.890, 0.865, 0.800] },
  canal: { upper: [0.555, 0.462, 0.390], lower: [0.567, 0.479, 0.402] },
  rear: { upper: [0.558, 0.464, 0.393], lower: [0.570, 0.481, 0.405] },
  // Reveal/sill/trim: same 55%-from-rollback interpolation against their
  // rollback colour factors (reveal 0.48/0.49/0.46; sill/trim compromise
  // between sill 0.43 and trim 0.61), blue raised to neutralise warmth.
  reveal: { upper: [0.348, 0.327, 0.308], lower: [0.348, 0.327, 0.308] },
  sillTrim: { upper: [0.390, 0.370, 0.350], lower: [0.390, 0.370, 0.350] },
};
// Roof/terrace/plant: warm mid-grey, darker than the walls, recessive plant.
// Roof and plant values multiply their existing maps; slab has no map, so its
// value is the diffuse colour itself. All scale with the upper (faience)
// front ratio so they stay darker than the walls at every time of day.
export const roofSlabPlantNoon: Record<'roof' | 'slab' | 'plant', Rgb> = {
  roof: [0.200, 0.185, 0.160],
  slab: [0.234, 0.226, 0.214], // 55% rendered change from rollback 0.5 grey
  plant: [0.065, 0.060, 0.054],
};
export type MasonryColor = { original: Color; kind: MasonryKind };
export type MasonryColors = ReadonlyMap<MeshStandardMaterial, MasonryColor>;

export function exteriorMasonryKind(name: string): MasonryKind | undefined {
  if (/^(Burmantofts[ _]|F04 carved faience$)/.test(name)) return 'faience';
  if (/^(MAT_Arch_Rustication$|MAT_Facade_Limestone$|Portland[ _]stone\b|Dressed stone courses\b)/.test(name)) return 'limestone';
  if (/^Concrete_block(?:\.001)?$/.test(name)) return 'concrete';
  if (/^(West concrete|Concrete_block\.001 - west)$/.test(name)) return 'westConcrete';
  if (/^MAT_Canal_Render$/.test(name)) return 'canal';
  if (/^Rear review E(?:9|10) wall$/.test(name)) return 'rear';
  if (/^(Inferred painted masonry reveal|Side\/rear painted reveal)$/.test(name)) return 'reveal';
  if (/^(Inferred aged sill stone|Inferred limestone return trim|Rear review E(?:9|10) sill|Side\/rear projecting sills|West dressed limestone return trim)$/.test(name)) return 'sillTrim';
  if (/^Roof(?:\.001)?$/.test(name)) return 'roof';
  if (/^Floor_slab(?:\.001)?$/.test(name)) return 'slab';
  if (/^Enclosure - dark ribbed finish$/.test(name)) return 'plant';
}

const wallTodUniforms = new WeakMap<MeshStandardMaterial, { value: Vector2 }>();
const vec3 = (c: Rgb) => `vec3(${c[0].toFixed(6)},${c[1].toFixed(6)},${c[2].toFixed(6)})`;
// Private, default-off, exact standalone review. Maps/legacy/unverified and
// non-loopback hosts cannot activate it, even using malformed/duplicate flags.
export function masonryUniformReviewRequested(search: string, hostname: string, verifiedWestGf: boolean): boolean {
  const flags = new URLSearchParams(search).getAll('masonryUniformReview');
  return verifiedWestGf && ['localhost','127.0.0.1','[::1]'].includes(hostname) &&
    flags.length === 1 && flags[0] === '1';
}
const exactNarrowGain: Readonly<Record<string, Rgb>> = {
  reveal:[0.348, 0.327, 0.308], sillTrim:[0.390, 0.370, 0.350],
};
// Values must still match the original published literals; changing the
// table is not part of this candidate. Keep both independent uniform vectors
// and original mix operation, not a different algebraic simplification.
function narrowMasonryGain(material: MeshStandardMaterial, kind: MasonryKind, mult: {lower:Rgb;upper:Rgb}) {
  const baseKey = narrowPatinaBaseKey(material, kind), expected = exactNarrowGain[kind];
  if (baseKey === undefined || !expected ||
      mult.lower.length !== 3 || mult.upper.length !== 3 ||
      expected.some((v,i)=>mult.lower[i]!==v || mult.upper[i]!==v)) return;
  const uniform = (rgb: Rgb) => ({value:new Vector3(...rgb.map(v=>Number(v.toFixed(6))) as [number,number,number])});
  return {baseKey, lower:uniform(mult.lower), upper:uniform(mult.upper)};
}
// Height-blended diffuse multiplier. Back (-z) faces gain x1.30 to offset the
// shaded rear elevation; the final multiplier is capped at 1.0 per channel.
export function installWallFinish(material: MeshStandardMaterial, kind: MasonryKind, narrowReview = false): void {
  const mult = wallMultipliers[kind];
  if (!mult || wallTodUniforms.has(material)) return;
  const tod = { value: new Vector2(1, 1) }; // x = lower ratio, y = upper ratio
  wallTodUniforms.set(material, tod);
  const prior = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey();
  const narrow = narrowReview ? narrowMasonryGain(material, kind, mult) : undefined;
  material.onBeforeCompile = (shader, renderer) => {
    prior(shader, renderer);
    shader.uniforms.wallTodRatio = tod;
    if (narrow) {
      shader.uniforms.wallMasonryReviewLower = narrow.lower;
      shader.uniforms.wallMasonryReviewUpper = narrow.upper;
    }
    shader.vertexShader = 'varying vec3 vWallPos;\nvarying vec3 vWallNormal;\n' +
      shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vWallPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
      vWallNormal = normalize(mat3(modelMatrix) * normal);`);
    shader.fragmentShader = (narrow ? 'uniform vec3 wallMasonryReviewLower;\nuniform vec3 wallMasonryReviewUpper;\n' : '') + `uniform vec2 wallTodRatio;
      varying vec3 vWallPos;
      varying vec3 vWallNormal;
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float wallBlend = smoothstep(5.5, 6.1, vWallPos.y);
      vec3 wallMult = mix(${narrow ? 'wallMasonryReviewLower' : vec3(mult.lower)}, ${narrow ? 'wallMasonryReviewUpper' : vec3(mult.upper)}, wallBlend)
        * mix(wallTodRatio.x, wallTodRatio.y, wallBlend);
      float wallBack = smoothstep(0.56, 0.88, -normalize(vWallNormal).z);
      wallMult *= mix(1.0, 1.30, wallBack);
      ${(kind === 'rear' || kind === 'canal') ? `// Colin 2026-12-24: left/west wall still white-ish, a little
      // more warm/darker matching front; right/back kept exact. Debug
      // colour pass: left wall = rear material, lower blank = canal.
      float wallWest = smoothstep(0.5, 0.88, -normalize(vWallNormal).z); // world west face normal is -z (normal-debug pass)
      wallMult *= mix(vec3(1.0), vec3(0.880, 0.855, 0.790), wallWest);` : ''}
      diffuseColor.rgb *= min(wallMult, vec3(1.0));`);
  };
  material.customProgramCacheKey = () => narrow
    ? narrow.baseKey + '|barclay-patina-v3-nonroof|whitewalls2-masonry-uniform-review-v1'
    : key + '|whitewalls2-' + kind;
  material.color.setRGB(1, 1, 1); // multiplier replaces the colour factor
  material.needsUpdate = true;
}

export function captureExteriorMasonry(model: Object3D): MasonryColors {
  const materials = new Map<MeshStandardMaterial, MasonryColor>();
  model.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const faces = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of faces) {
      if (!(material instanceof MeshStandardMaterial) || materials.has(material)) continue;
      const kind = exteriorMasonryKind(material.name);
      if (!kind) continue;
      materials.set(material, { original: material.color.clone(), kind });
      installWallFinish(material, kind);
      const flat = roofSlabPlantNoon[kind as 'roof' | 'slab' | 'plant'];
      if (flat) material.color.setRGB(flat[0], flat[1], flat[2]);
    }
  });
  return materials;
}

export function setExteriorMasonryTime(materials: MasonryColors, time: TimeOfDayKey): void {
  const scale = frontScale[time];
  const lowerRatio = scale.limestone / frontScale.noon.limestone;
  const upperRatio = scale.faience / frontScale.noon.faience;
  // Apply against the captured colour to avoid drift when switching presets.
  for (const [material, { original, kind }] of materials) {
    if (kind === 'limestone' || kind === 'faience') {
      material.color.copy(original).multiplyScalar(scale[kind]);
    } else if (kind === 'roof' || kind === 'slab' || kind === 'plant') {
      const noon = roofSlabPlantNoon[kind];
      material.color.setRGB(
        Math.min(1, noon[0] * upperRatio),
        Math.min(1, noon[1] * upperRatio),
        Math.min(1, noon[2] * upperRatio));
    } else {
      const tod = wallTodUniforms.get(material);
      if (tod) tod.value.set(lowerRatio, upperRatio);
    }
  }
}
