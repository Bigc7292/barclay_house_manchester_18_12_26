import { Mesh, MeshStandardMaterial, type Color, type Object3D } from 'three';
import type { TimeOfDayKey } from '../data/barclayGeo';

// Diffuse-only in linear colour space. Keep Night exactly as approved; daylight
// stays daytime with its existing sun, sky, shadows, reflections and doorway light.
type MasonryKind = 'limestone' | 'faience' | 'render' | 'canal' | 'slab';
// Render (side/rear white walls): same material/texture, warm stone-grey
// tint only (Colin-approved 2026-12-24, photos show grey-beige near stone,
// model read bright white). Canal render is separate: darker/warmer again.
// Linear RGB scale; Night exact restoration for both.
const renderTint: [number, number, number] = [0.56, 0.53, 0.46];
const canalTint: [number, number, number] = [0.48, 0.45, 0.36];
const slabTint: [number, number, number] = [0.36, 0.34, 0.29];
const baseColorScale: Record<TimeOfDayKey, Record<MasonryKind, number | [number, number, number]>> = {
  morning: { limestone: 0.37, faience: 0.41, render: renderTint, canal: canalTint, slab: slabTint },
  noon: { limestone: 0.31, faience: 0.35, render: renderTint, canal: canalTint, slab: slabTint },
  golden: { limestone: 0.35, faience: 0.39, render: renderTint, canal: canalTint, slab: slabTint },
  night: { limestone: 1, faience: 1, render: renderTint, canal: canalTint, slab: slabTint },
};
type MasonryColor = { original: Color; kind: MasonryKind };
type MasonryColors = ReadonlyMap<MeshStandardMaterial, MasonryColor>;

function facadeMasonry(name: string): MasonryKind | undefined {
  if (/^(Burmantofts[ _]|F04 carved faience$)/.test(name)) return 'faience';
  if (/^(MAT_Arch_Rustication$|MAT_Facade_Limestone$|Portland[ _]stone\b|Dressed stone courses\b)/.test(name)) return 'limestone';
  if (/^MAT_Canal_Render$/.test(name)) return 'canal';
  if (/^Floor_slab(?:\.001)?$/.test(name)) return 'slab';
  if (/^(Inferred painted masonry reveal$|Concrete_block(?:\.001)?|West concrete$|Concrete_block\.001 - west$|Rear review E(?:9|10) wall$)/.test(name)) return 'render';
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
  for (const [material, { original, kind }] of materials) {
    const gain = scale[kind];
    if (Array.isArray(gain)) material.color.setRGB(original.r * gain[0], original.g * gain[1], original.b * gain[2]);
    else material.color.copy(original).multiplyScalar(gain);
  }
}
