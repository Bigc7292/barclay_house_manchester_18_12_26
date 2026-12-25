import {REVISION,ACESFilmicToneMapping,SRGBColorSpace,LinearSRGBColorSpace,HalfFloatType,RGBAFormat,NoColorSpace} from 'three/src/constants.js';
import {ColorManagement} from 'three/src/math/ColorManagement.js';
// Private fixture-only registry; no browser query flag or app-wide behavior.
const registry=new WeakMap();
export function registerUnifiedOutputFixture(renderer,materials,reflectors){
 if(REVISION!=='187'||!renderer.isWebGLRenderer||renderer.toneMapping!==ACESFilmicToneMapping||renderer.outputColorSpace!==SRGBColorSpace||!ColorManagement.enabled||ColorManagement.workingColorSpace!==LinearSRGBColorSpace)throw Error('Unsupported exact fixture renderer');
 const allowed=new WeakSet(),targets=new WeakSet(),reflectorMaterials=new WeakMap();
 for(const m of materials){
  if(!m.isMeshStandardMaterial&&!m.isMeshBasicMaterial)throw Error('Unsupported fixture material '+m.type);
  if(m.isRawShaderMaterial||m.isNodeMaterial||m.transmission>0)throw Error('Unsupported fixture shader/target path');
  allowed.add(m);
 }
 for(const o of reflectors){
  if(!o.isReflector||!o.material?.isShaderMaterial||o.material.isRawShaderMaterial||!isExactReflectionTarget(o.getRenderTarget()))throw Error('Unsupported exact reflector');
  // Only this fixture's actual stock Reflector shader, not arbitrary user shaders.
  if(!o.material.fragmentShader.includes('#include <tonemapping_fragment>')||!o.material.fragmentShader.includes('#include <colorspace_fragment>')||/\bTONE_MAPPING\b/.test(o.material.fragmentShader))throw Error('Unsupported reflector shader source');
  targets.add(o.getRenderTarget());reflectorMaterials.set(o,o.material);
 }
 registry.set(renderer,{allowed,targets,reflectorMaterials});
 return ()=>registry.delete(renderer);
}
export function isExactReflectionTarget(t){
 return !!t&&t.isWebGLRenderTarget===true&&!t.isXRRenderTarget&&!t.isCubeRenderTarget&&t.width===512&&t.height===512&&t.samples===4&&t.depthBuffer===true&&t.stencilBuffer===false&&t.texture?.type===HalfFloatType&&t.texture?.format===RGBAFormat&&t.texture?.colorSpace===NoColorSpace&&t.texture?.generateMipmaps===false;
}
export function shouldUnifyFixtureOutput(renderer,material,object,target){
 const scope=registry.get(renderer);
 if(!scope||REVISION!=='187'||renderer.xr.enabled||renderer.toneMapping!==ACESFilmicToneMapping||renderer.outputColorSpace!==SRGBColorSpace||!ColorManagement.enabled||ColorManagement.workingColorSpace!==LinearSRGBColorSpace)return false;
 if(material.isRawShaderMaterial||material.isNodeMaterial||material.transmission>0)return false;
 if(!scope.allowed.has(material)&&scope.reflectorMaterials.get(object)!==material)return false;
 if(scope.approvedHooks){const h=scope.approvedHooks.get(material);if(!h||material.onBeforeCompile!==h.compile||material.customProgramCacheKey!==h.key||h.vertexShader!==material.vertexShader||h.fragmentShader!==material.fragmentShader)return false;}
 return target===null||(scope.targets.has(target)&&isExactReflectionTarget(target));
}

export const unifiedOutputBuildAvailable=true;
/** Exact existing scene identities supplied after original runtime-point
 * preflight/patch. Only active during that synchronous render/compile.
 * Unapproved late/custom/transmissive material or target stays stock.
 * No source mutation, visibility change or additional draw. */
export function runUnifiedOutputScope(renderer,materials,reflectors,draw,report=()=>{}){
 if(REVISION!=='187'||!renderer.isWebGLRenderer||renderer.xr.enabled||renderer.toneMapping!==ACESFilmicToneMapping||renderer.outputColorSpace!==SRGBColorSpace||!ColorManagement.enabled||ColorManagement.workingColorSpace!==LinearSRGBColorSpace){
  report({status:'stock',materials:0,reflectors:0,skipped:materials.length+reflectors.length,reason:'unsupported renderer state'});return draw();
 }
 if(registry.has(renderer))throw Error('Unexpected nested unified output scope');
 const allowed=new WeakSet(),targets=new WeakSet(),reflectorMaterials=new WeakMap(),approvedHooks=new WeakMap();
 let materialCount=0,reflectorCount=0,skipped=0;
 function approve(m){approvedHooks.set(m,{compile:m.onBeforeCompile,key:m.customProgramCacheKey,vertexShader:m.vertexShader,fragmentShader:m.fragmentShader});}
 for(const m of materials){
  if((!m.isMeshStandardMaterial&&!m.isMeshBasicMaterial)||m.isRawShaderMaterial||m.isNodeMaterial||m.transmission>0){skipped++;continue;}
  if(!allowed.has(m)){allowed.add(m);approve(m);materialCount++;}
 }
 for(const o of reflectors){
  const m=o.material,t=o.getRenderTarget?.();
  if(!o.isReflector||!m?.isShaderMaterial||m.isRawShaderMaterial||!isExactReflectionTarget(t)||!m.fragmentShader.includes('#include <tonemapping_fragment>')||!m.fragmentShader.includes('#include <colorspace_fragment>')||/\bTONE_MAPPING\b/.test(m.fragmentShader)){skipped++;continue;}
  targets.add(t);reflectorMaterials.set(o,m);approve(m);reflectorCount++;
 }
 registry.set(renderer,{allowed,targets,reflectorMaterials,approvedHooks});
 try{report({status:'active',materials:materialCount,reflectors:reflectorCount,skipped});return draw();}
 finally{registry.delete(renderer);}
}
