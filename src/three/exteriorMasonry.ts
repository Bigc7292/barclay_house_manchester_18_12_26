import { Mesh, MeshStandardMaterial, type Color, type Object3D } from 'three';
import type { TimeOfDayKey } from '../data/barclayGeo';

// Diffuse-only in linear colour space. Keep Night exactly as approved; daylight
// stays daytime with its existing sun, sky, shadows, reflections and doorway light.
type MasonryKind = 'limestone' | 'faience';
const baseColorScale: Record<TimeOfDayKey, Record<MasonryKind, number>> = {
  morning: { limestone: 0.37, faience: 0.41 },
  noon: { limestone: 0.31, faience: 0.35 },
  golden: { limestone: 0.35, faience: 0.39 },
  night: { limestone: 1, faience: 1 },
};
type MasonryColor = { original: Color; kind: MasonryKind };
type MasonryColors = ReadonlyMap<MeshStandardMaterial, MasonryColor>;

function facadeMasonry(name: string): MasonryKind | undefined {
  if (/^(Burmantofts[ _]|F04 carved faience$)/.test(name)) return 'faience';
  if (/^(MAT_Arch_Rustication$|MAT_Facade_Limestone$|Portland[ _]stone\b|Dressed stone courses\b)/.test(name)) return 'limestone';
}
export function captureExteriorMasonry(model: Object3D): MasonryColors {
  const materials = new Map<MeshStandardMaterial, MasonryColor>();
  model.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const faces = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of faces) {
      if (!(material instanceof MeshStandardMaterial) || materials.has(material)) continue;
      const kind = facadeMasonry(material.name);
      if (kind) materials.set(material, { original: material.color.clone(), kind });
    }
  });
  return materials;
}

export function setExteriorMasonryTime(materials: MasonryColors, time: TimeOfDayKey): void {
  const scale = baseColorScale[time];
  // Apply against the captured colour to avoid drift when switching presets.
  for (const [material, { original, kind }] of materials) material.color.copy(original).multiplyScalar(scale[kind]);
}
