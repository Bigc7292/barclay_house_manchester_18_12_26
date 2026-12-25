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
 return target===null||(scope.targets.has(target)&&isExactReflectionTarget(target));
}
