import * as THREE from 'three';

/** Recolour existing Poly Haven Sofa_01 upholstery, not its dark wooden frame.
 * The donor's material, geometry, UV, normal and roughness are retained.
 * The loaded slot shares source materials with other units; clone before styling. */
const outputSafeBlueHooks = new WeakMap<THREE.Material,{compile:THREE.Material['onBeforeCompile'];key:THREE.Material['customProgramCacheKey']}>();
/** Exact original donor hook identity; no trust in arbitrary cache-key strings. */
export function isOutputSafeG13BlueDonorHook(material:THREE.Material,compile:THREE.Material['onBeforeCompile'],key:THREE.Material['customProgramCacheKey']){
  const approved=outputSafeBlueHooks.get(material);
  return !!approved&&approved.compile===compile&&approved.key===key;
}
export function blueG13DonorSofa(group: THREE.Group, track: (mat:THREE.Material)=>void) {
  if (group.name !== 'AssetSlot_g13_sofa') return 0;
  const clones = new Map<THREE.Material,THREE.Material>();
  group.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    const tint = (original:THREE.Material) => {
      if (!(original instanceof THREE.MeshStandardMaterial) || original.name !== 'Sofa_01' || !original.map) return original;
      if (clones.has(original)) return clones.get(original)!;
      const material = original.clone();
      material.name = 'G13_Sofa_01_BlueTextile';
      material.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
          float bhMax = max(max(diffuseColor.r,diffuseColor.g),diffuseColor.b);
          float bhMin = min(min(diffuseColor.r,diffuseColor.g),diffuseColor.b);
          float bhSat = (bhMax-bhMin)/max(bhMax,0.0001);
          float bhCloth = smoothstep(0.035,0.10,bhMin)*(1.0-smoothstep(0.35,0.67,bhSat));
          float bhLuma = dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
          diffuseColor.rgb = mix(diffuseColor.rgb,bhLuma*vec3(0.20,0.46,1.04),bhCloth);
        `);
      };
      material.customProgramCacheKey = () => 'bh-g13-blue-textile-v1';
      outputSafeBlueHooks.set(material,{compile:material.onBeforeCompile,key:material.customProgramCacheKey});
      clones.set(original,material); track(material);
      return material;
    };
    object.material = Array.isArray(object.material) ? object.material.map(tint) : tint(object.material);
  });
  return clones.size;
}
