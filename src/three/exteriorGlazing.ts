import * as T from 'three';
import type { TimeOfDayKey } from '../data/barclayGeo';

export const glazingFinishes = [
  {roughness:0.17, night:0.055},
  {roughness:0.235, night:0.73},
  {roughness:0.28, night:1.65},
] as const;

// Only these two opt-in reconstructed rear materials are eligible for the
// separate color/emission treatment; existing Glass* panes retain their shader.
export const isRearReviewGlass = (name: string) => /^Rear review E(?:9|10) glass$/.test(name);
export const isExteriorGlazing = (name: string) => name.startsWith('Glass') || isRearReviewGlass(name);

// Keep the old name hash exactly for every existing material. Only the new
// review meshes are named sequentially by floor/bay; avalanche their hash
// before taking the same three-way variant to avoid a regular diagonal glow.
export function exteriorPaneVariant(materialName: string, meshName: string): number {
  let hash = Array.from(meshName).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
  if (isRearReviewGlass(materialName)) {
    hash = Math.imul(hash ^ (hash >>> 16), 0x7feb352d) >>> 0;
    hash = Math.imul(hash ^ (hash >>> 15), 0x846ca68b) >>> 0;
    hash = (hash ^ (hash >>> 16)) >>> 0;
  }
  return hash % glazingFinishes.length;
}


function finishRearReviewPane(m: T.MeshStandardMaterial, variant: number) {
  const finish = glazingFinishes[variant] ?? glazingFinishes[1];
  // The rebuilt glazing reuses the photographed albedo and projected UVs.
  // Soften the repeated baked contrast without changing the source texture,
  // UVs, normal/roughness/AO maps or surface-property factors.
  m.userData.lightLevel = finish.night;
  // Use the same per-opening deterministic light variant, but not the old
  // warm-pixel test: projected source imagery is mostly blue/grey and can
  // repeatedly emit the same artificial room texture on every rebuilt pane.
  m.emissiveMap = null;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float reviewRearLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        vec3 reviewRearNeutral = vec3(0.115, 0.145, 0.165);
        diffuseColor.rgb = mix(reviewRearNeutral, clamp(diffuseColor.rgb, 0.02, 0.35), 0.32);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance *= mix(0.16, 0.24, smoothstep(0.025, 0.30, reviewRearLuma));`);
  };
  m.customProgramCacheKey = () => 'barclay-exterior-rear-review-glass-v1';
  m.needsUpdate = true;
}

export function finishExteriorPane(m: T.MeshStandardMaterial, variant: number) {
  if (isRearReviewGlass(m.name)) { finishRearReviewPane(m, variant); return; }
  const finish = glazingFinishes[variant] ?? glazingFinishes[1];
  // Exterior glazing is a dielectric approximation, not polished metal and
  // not transmission: there is no fabricated room geometry behind these panes.
  m.metalness = 0;
  m.roughness = finish.roughness;
  m.envMapIntensity = 1.42;
  m.userData.lightLevel = finish.night;
  m.emissiveMap = m.map;
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float paneLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
        float paneGlare = smoothstep(0.14, 0.65, paneLuma);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(paneLuma), 0.10 + 0.43*paneGlare);
        diffuseColor.rgb = diffuseColor.rgb * (1.0 - 0.20*paneGlare) + vec3(0.004, 0.006, 0.008);`)
      .replace('#include <emissivemap_fragment>', `
        #ifdef USE_EMISSIVEMAP
          vec3 paneTexture = texture2D(emissiveMap, vEmissiveMapUv).rgb;
          float paneWarm = smoothstep(0.015, 0.19, paneTexture.r - paneTexture.b);
          float paneValue = dot(paneTexture, vec3(0.2126, 0.7152, 0.0722));
          totalEmissiveRadiance *= mix(0.075, 1.0, paneWarm) * sqrt(max(0.0, paneValue));
        #endif
      `);
  };
  m.customProgramCacheKey = () => 'barclay-exterior-glass-v1';
}

export function lightExteriorPane(m: T.MeshStandardMaterial, t: TimeOfDayKey) {
  const night = t === 'night';
  m.emissiveIntensity = night ? (m.userData.lightLevel ?? glazingFinishes[1].night) : 0;
  m.emissive.setHex(night ? 0xffbd78 : 0x000000);
}

export function finishWindowFrame(m: T.MeshStandardMaterial) {
  if (!m.name.startsWith('Window_frame_black_metal')) return;
  // Historic painted profiles should read as satin black, not exposed metal.
  m.color.setHex(0x242729);
  m.metalness = 0;
  m.roughness = 0.50;
}

// Scope only to the two projected oriel glazing derivatives (original shared
// Glass_dark material remains untouched). The warm diffuse component of the
// baked street-reflection/blinds atlas is stronger in the lower source UV crop.
export function isOrielReviewGlassMesh(name:string){return /^Front_twin_oriel_REVIEW_(?:11|14)$/.test(name);}
export function softenOrielReviewGlare(m:T.MeshStandardMaterial){
  const base=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
    base(shader,renderer);
    const existing='diffuseColor.rgb = diffuseColor.rgb * (1.0 - 0.20*paneGlare) + vec3(0.004, 0.006, 0.008);';
    shader.fragmentShader=shader.fragmentShader.replace(existing,existing+`
      float orielWarm = smoothstep(0.018, 0.14, diffuseColor.r-diffuseColor.b);
      float orielHigh = smoothstep(0.14, 0.52, paneLuma);
      float orielMask = orielWarm * orielHigh;
      vec3 orielNeutral = paneLuma * vec3(0.64, 0.76, 0.85);
      diffuseColor.rgb = mix(diffuseColor.rgb, orielNeutral, 0.72 * orielMask);
    `);
  };
  m.customProgramCacheKey=()=> 'barclay-exterior-oriel-review-glare-v1';
  m.needsUpdate=true;
}
