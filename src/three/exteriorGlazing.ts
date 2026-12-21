import * as T from 'three';
import type { TimeOfDayKey } from '../data/barclayGeo';

export const glazingFinishes = [
  {roughness:0.17, night:0.055},
  {roughness:0.235, night:0.73},
  {roughness:0.28, night:1.65},
] as const;

export function finishExteriorPane(m: T.MeshStandardMaterial, variant: number) {
  const finish = glazingFinishes[variant] ?? glazingFinishes[1];
  // Exterior glazing is a dielectric approximation, not polished metal and
  // not transmission: there is no fabricated room geometry behind these panes.
  m.metalness = 0;
  m.roughness = finish.roughness;
  m.envMapIntensity = 1.42;
  m.userData.lightLevel = finish.night;
  m.emissiveMap = m.map;
  // A broad sky reflection over the existing baked glazing. Keep the normal
  // in world space so camera pitch cannot rotate the horizon with the viewer.
  const sky = {value: new T.Color(0xc1d7ee)};
  m.userData.paneSky = sky;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.paneSky = sky;
    shader.fragmentShader = 'uniform vec3 paneSky;\n' + shader.fragmentShader
      .replace('#include <opaque_fragment>', `
        vec3 paneEye = normalize(vViewPosition);
        vec3 reflected = inverseTransformDirection(reflect(-paneEye, normal), viewMatrix);
        float grazing = pow(1.0 - clamp(dot(paneEye, normal), 0.0, 1.0), 5.0);
        float openSky = smoothstep(-0.16, 0.24, reflected.y);
        float skyBand = 0.79 + 0.21 * smoothstep(-0.45,0.6,reflected.x + reflected.z*0.42);
        float sheen = skyBand * (0.045 + 0.36 * grazing) * mix(0.23, 1.0, openSky);
        outgoingLight = mix(outgoingLight, paneSky, sheen);
        #include <opaque_fragment>
      `)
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
  m.customProgramCacheKey = () => 'barclay-exterior-glass-v2';
}

export function lightExteriorPane(m: T.MeshStandardMaterial, t: TimeOfDayKey) {
  const night = t === 'night';
  m.userData.paneSky?.value.setHex({
    morning:0xffead6, noon:0xc1d7ee, golden:0xffbf88, night:0x24354f,
  }[t]);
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
