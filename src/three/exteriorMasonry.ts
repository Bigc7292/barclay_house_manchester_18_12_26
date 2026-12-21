import { Mesh, MeshStandardMaterial, type Color, type Object3D } from 'three';
import type { TimeOfDayKey } from '../data/barclayGeo';

// Diffuse-only in linear colour space. Keep Night exactly as approved; daylight
// stays daytime with its existing sun, sky, shadows, reflections and doorway light.
const baseColorScale: Record<TimeOfDayKey, number> = {
  morning: 0.66,
  noon: 0.58,
  golden: 0.64,
  night: 1,
};
type MasonryColors = ReadonlyMap<MeshStandardMaterial, Color>;

function isFacadeMasonry(name: string): boolean {
  return /^(MAT_Arch_Rustication$|MAT_Facade_Limestone$|Portland[ _]stone\b|Burmantofts\b|Burmantofts_|Dressed stone courses\b|F04 carved faience$)/.test(name);
}

export function captureExteriorMasonry(model: Object3D): MasonryColors {
  const materials = new Map<MeshStandardMaterial, Color>();
  model.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const faces = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of faces) {
      if (material instanceof MeshStandardMaterial && isFacadeMasonry(material.name) && !materials.has(material)) {
        materials.set(material, material.color.clone());
      }
    }
  });
  return materials;
}

export function setExteriorMasonryTime(materials: MasonryColors, time: TimeOfDayKey): void {
  const scale = baseColorScale[time];
  // Apply against the captured colour to avoid drift when switching presets.
  for (const [material, original] of materials) material.color.copy(original).multiplyScalar(scale);
}
