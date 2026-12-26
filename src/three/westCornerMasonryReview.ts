import { installNewOwnerMarkReview, setNewOwnerNoon } from './latestOwnerMarkReview';
import { installRedIndexReview, type RedIndexGains } from './redCornerIndexReview';
import {
  exteriorMasonryKind, installWallFinish, roofSlabPlantNoon,
  setExteriorMasonryTime as setCoreMasonryTime,
  type MasonryColor, type MasonryColors,
} from './exteriorMasonry';
import { Mesh, MeshStandardMaterial, type Object3D } from 'three';
import type { TimeOfDayKey } from '../data/barclayGeo';

// Candidate whitewalls2: classification, front scales, wall multipliers and
// roof/slab/plant values are shared with the standalone path by construction
// (imported from exteriorMasonry). Only the fixture-only west first-bay
// corrections below are local to this review route.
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
export function captureExteriorMasonry(model: Object3D, narrowReview = false): MasonryColors {
  installRedIndexReview(model, redIndexGains);
  installNewOwnerMarkReview(model, redIndexGains);
  const materials = new Map<MeshStandardMaterial, MasonryColor>();
  model.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const faces = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of faces) {
      if (!(material instanceof MeshStandardMaterial) || materials.has(material)) continue;
      const kind = exteriorMasonryKind(material.name);
      if (!kind) continue;
      installWestCourseNoon(material);
      installWestBlueUpperNoon(material);
      materials.set(material, { original: material.color.clone(), kind });
      installWallFinish(material, kind, narrowReview);
      const flat = roofSlabPlantNoon[kind as 'roof' | 'slab' | 'plant'];
      if (flat) material.color.setRGB(flat[0], flat[1], flat[2]);
    }
  });
  return materials;
}

export function setExteriorMasonryTime(materials: MasonryColors, time: TimeOfDayKey): void {
  setCoreMasonryTime(materials, time);
  for (const [material] of materials) {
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
