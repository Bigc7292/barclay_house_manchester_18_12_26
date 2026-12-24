import { installNewOwnerMarkReview, setNewOwnerNoon } from './latestOwnerMarkReview';
import { installRedIndexReview, type RedIndexGains } from './redCornerIndexReview';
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
// Fixture-only exact-name lower west course correction. Measured same-view world-y
// swatches, no global light changes; max combined Noon diffuse scalar < .68.
const westCourseUniforms = new WeakMap<MeshStandardMaterial, { value: number }>();
function installWestCourseNoon(material: MeshStandardMaterial) {
  if (material.name !== 'Portland stone west first-bay REVIEW' || westCourseUniforms.has(material)) return;
  const flag = { value: 0 };
  westCourseUniforms.set(material, flag);
  const prior = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    prior(shader, renderer);
    shader.uniforms.westCourseNoon = flag;
    // applyExteriorPatina has already provided model-space vPatinaPos on this exact stone family.
    shader.fragmentShader = `uniform float westCourseNoon;
      vec3 westCourseGain(float y) {
        vec3 a=vec3(1.169,1.199,1.212), b=vec3(1.153,1.166,1.195), c=vec3(1.106,1.120,1.147), d=vec3(1.060,1.058,1.086), e=vec3(1.044,1.044,1.071);
        if(y<1.7) return mix(a,b,clamp((y-0.9)/0.8,0.0,1.0));
        if(y<2.5) return mix(b,c,(y-1.7)/0.8);
        if(y<3.3) return mix(c,d,(y-2.5)/0.8);
        if(y<4.1) return mix(d,e,(y-3.3)/0.8);
        return mix(e,vec3(1.0),clamp((y-4.1)/0.9,0.0,1.0));
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= mix(vec3(1.0),westCourseGain(vPatinaPos.y),westCourseNoon);`);
  };
  material.customProgramCacheKey = () => key + '|west-lower-course-noon-v2';
  material.needsUpdate = true;
}

// Fixture-only blue main-front reference, not old darker corner. Upper flat side
// clone only; raised trim uses a separate material and is measured separately.
function installWestBlueUpperNoon(material: MeshStandardMaterial) {
  if (material.name !== 'Burmantofts white glazed faience west first-bay REVIEW' || westCourseUniforms.has(material)) return;
  const flag = { value: 0 };
  westCourseUniforms.set(material, flag);
  const prior = material.onBeforeCompile.bind(material), key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    prior(shader, renderer);
    shader.uniforms.westBlueUpperNoon = flag;
    shader.fragmentShader = `uniform float westBlueUpperNoon;
      vec3 westBlueGain(float y) {
        vec3 a=vec3(1.413,1.419,1.420), b=vec3(1.282,1.303,1.299), c=vec3(1.132,1.118,1.158), d=vec3(1.430,1.433,1.428);
        if(y<11.6) return mix(a,b,clamp((y-7.5)/4.1,0.0,1.0));
        if(y<14.9) return mix(b,c,(y-11.6)/3.3);
        return mix(c,d,clamp((y-14.9)/3.126,0.0,1.0));
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb *= mix(vec3(1.0),westBlueGain(vPatinaPos.y),westBlueUpperNoon);`);
  };
  material.customProgramCacheKey = () => key + '|west-upper-blue-noon-v1';
  material.needsUpdate = true;
}

const redIndexGains: RedIndexGains = new WeakMap();
export function captureExteriorMasonry(model: Object3D): MasonryColors {
  installRedIndexReview(model, redIndexGains);
  installNewOwnerMarkReview(model, redIndexGains);
  const materials = new Map<MeshStandardMaterial, MasonryColor>();
  model.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const faces = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of faces) {
      if (!(material instanceof MeshStandardMaterial) || materials.has(material)) continue;
      const kind = facadeMasonry(material.name);
      if (kind) {
        installWestCourseNoon(material);
        installWestBlueUpperNoon(material);
        materials.set(material, { original: material.color.clone(), kind });
      }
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
    setNewOwnerNoon(material,time==='noon');
    const red = redIndexGains.get(material);
    if(time === 'noon' && red) material.color.setRGB(material.color.r*red[0],material.color.g*red[1],material.color.b*red[2]);
    const westCourse = westCourseUniforms.get(material);
    if (westCourse) westCourse.value = time === 'noon' ? 1 : 0;
    // Local QA-only apparent daylit match, based on adjacent fixed Noon swatches.
    // Original AO/color attributes and all global lighting/other names untouched.
    // Night unchanged: target gain would exceed physically bounded diffuse factor.
    if (time === 'noon' && material.name === 'Portland stone west first-bay REVIEW') {
      material.color.setRGB(material.color.r*1.77, material.color.g*1.79, material.color.b*1.79);
    } else if (time === 'noon' && material.name === 'Burmantofts white glazed faience west first-bay REVIEW') {
      material.color.setRGB(material.color.r, material.color.g*1.014, material.color.b*1.03);
    }
  }
}
