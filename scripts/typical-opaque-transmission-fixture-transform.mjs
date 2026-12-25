import {readFileSync} from 'node:fs';
import {extendNestedRenderer,extendNestedRegistry,unifiedOutputSourceAlias} from './typical-nested-output-fixture-transform.mjs';
import {transformR187Output} from './lgf-output-fixture-transform.mjs';
function once(s,a,b){if(s.split(a).length!==2)throw Error('Exact opaque transmission fixture anchor mismatch: '+a.slice(0,140));return s.replace(a,b);}
/** Extra proof-only extension: exact lexical native opaque pass, no producer
 * changes, no target guessing, no glass/backface/transparent/custom variants. */
export function extendOpaqueTransmissionRenderer(original){let s=extendNestedRenderer(original);
 s=once(s,'shouldUnifyFixtureOutput,beginNestedTransmission,endNestedTransmission }','shouldUnifyFixtureOutput,beginNestedTransmission,endNestedTransmission,beginNativeOpaquePass,endNativeOpaquePass }');
 s=once(s,'\t\t\trenderObjects( opaqueObjects, scene, camera );\n\n\t\t\ttextures.updateMultisampleRenderTarget( transmissionRenderTarget );','\t\t\tbeginNativeOpaquePass( _this, bhTransmissionToken, transmissionRenderTarget );\n\t\t\ttry { renderObjects( opaqueObjects, scene, camera ); } finally { endNativeOpaquePass( _this, bhTransmissionToken ); }\n\n\t\t\ttextures.updateMultisampleRenderTarget( transmissionRenderTarget );');return s;
}
export function extendOpaqueTransmissionRegistry(original){let s=extendNestedRegistry(original);
 s=once(s,'HalfFloatType,RGBAFormat,NoColorSpace','HalfFloatType,RGBAFormat,NoColorSpace,LinearMipmapLinearFilter');
 s=once(s,'export function nestedTransmissionState(renderer,target){',`function isNativeOpaqueTarget(t){return !!t&&t.isWebGLRenderTarget===true&&!t.isXRRenderTarget&&!t.isCubeRenderTarget&&t.width>0&&t.height>0&&Number.isInteger(t.samples)&&t.samples>=4&&t.depthBuffer===true&&t.stencilBuffer===false&&t.resolveDepthBuffer===false&&t.resolveStencilBuffer===false&&t.texture?.type===HalfFloatType&&t.texture?.format===RGBAFormat&&t.texture?.colorSpace===LinearSRGBColorSpace&&t.texture?.generateMipmaps===true&&t.texture?.minFilter===LinearMipmapLinearFilter;}
 export function beginNativeOpaquePass(renderer,token,target){if(!token)return;const top=transmissionStacks.get(renderer)?.at(-1);if(top!==token)throw Error('Opaque token ownership mismatch');token.opaqueActive=token.authorized===true&&token.target===target&&renderer.getRenderTarget()===target&&renderer.toneMapping===NoToneMapping&&isNativeOpaqueTarget(target);}
 export function endNativeOpaquePass(renderer,token){if(!token)return;const top=transmissionStacks.get(renderer)?.at(-1);if(top!==token)throw Error('Opaque token ownership mismatch');token.opaqueActive=false;}
 function allowsNativeOpaque(renderer,scope,target,material){const top=transmissionStacks.get(renderer)?.at(-1);return scope.opaqueEnabled===true&&renderer.toneMapping===NoToneMapping&&top?.scope===scope&&top.authorized===true&&top.opaqueActive===true&&top.target===target&&renderer.getRenderTarget()===target&&isNativeOpaqueTarget(target)&&scope.allowed.has(material)&&(material.isMeshStandardMaterial||material.isMeshBasicMaterial)&&material.transparent===false&&!(material.transmission>0);}
 export function opaqueTransmissionState(renderer,target){const top=transmissionStacks.get(renderer)?.at(-1);return {...nestedTransmissionState(renderer,target),exactNativeOpaque:top?.target===target&&top?.opaqueActive===true};}
 export function nestedTransmissionState(renderer,target){`);
 s=once(s,'renderer.toneMapping!==ACESFilmicToneMapping&&!allowsNestedMirror(renderer,scope,target)','renderer.toneMapping!==ACESFilmicToneMapping&&!allowsNestedMirror(renderer,scope,target)&&!allowsNativeOpaque(renderer,scope,target,material)');
 // Only scoped approved regular materials reach this output decision. True
 // transmission, any nonstandard shader, unknown target and raw/Node stay stock.
 s=once(s,'return target===null||(scope.targets.has(target)&&isExactReflectionTarget(target));','return target===null||(scope.targets.has(target)&&isExactReflectionTarget(target))||allowsNativeOpaque(renderer,scope,target,material);');
 s=once(s,'report=()=>{},nestedEnabled=false)','report=()=>{},nestedEnabled=false,opaqueEnabled=false)');
 s=once(s,'nestedEnabled:nestedEnabled===true});','nestedEnabled:nestedEnabled===true,opaqueEnabled:opaqueEnabled===true});');return s;
}
export function opaqueTransmissionFixturePlugin(){const transformed=new Set();const guard=readFileSync(new URL('../src/three/lgfOutputFixtureGuard.mjs',import.meta.url),'utf8');return {name:'private-exact-opaque-transmission-fixture-only',enforce:'pre',resolveId(id){if(id==='virtual:bh-output-fixture-guard')return '\0virtual:bh-output-opaque-guard';},load(id){if(id==='\0virtual:bh-output-opaque-guard')return extendOpaqueTransmissionRegistry(guard);},transform(code,id){const p=id.replaceAll('\\','/').split('?')[0],m=p.match(/\/three\/src\/renderers\/(?:webgl\/)?(WebGLPrograms|WebGLProgram|WebGLRenderer)\.js$/);if(!m)return;const original=readFileSync(id,'utf8');if(original!==code)throw Error('Unexpected source transform');transformed.add(m[1]);return {code:m[1]==='WebGLRenderer'?extendOpaqueTransmissionRenderer(original):transformR187Output(m[1],original),map:null};},closeBundle(){if(transformed.size!==3)throw Error('Expected three exact vendor modules');}};}
export {unifiedOutputSourceAlias};
