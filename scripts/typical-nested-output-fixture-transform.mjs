import {createHash} from 'node:crypto';import {readFileSync} from 'node:fs';
import {transformR187Output,unifiedOutputSourceAlias} from './lgf-output-fixture-transform.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
function once(s,a,b){if(s.split(a).length!==2)throw Error('Exact nested fixture anchor mismatch: '+a.slice(0,140));return s.replace(a,b);}
// This extension is private fixture-only; existing vendor transform is called unchanged and must hash-match.
export function extendNestedRenderer(stock){let s=transformR187Output('WebGLRenderer',stock);
 s=once(s,"import { shouldUnifyFixtureOutput } from 'virtual:bh-output-fixture-guard';","import { shouldUnifyFixtureOutput,beginNestedTransmission,endNestedTransmission } from 'virtual:bh-output-fixture-guard';");
 s=once(s,'const currentToneMapping = _this.toneMapping;\n\t\t\t_this.toneMapping = NoToneMapping;','const currentToneMapping = _this.toneMapping;\n\t\t\tconst bhTransmissionToken = beginNestedTransmission( _this, transmissionRenderTarget, currentToneMapping );\n\t\t\ttry {\n\t\t\t_this.toneMapping = NoToneMapping;');
 s=once(s,'_this.toneMapping = currentToneMapping;\n\n\t\t}', '_this.toneMapping = currentToneMapping;\n\t\t\t} finally { endNestedTransmission( _this, bhTransmissionToken ); }\n\n\t\t}');return s;
}
export function extendNestedRegistry(original){if(sha(original.replace(/\r\n/g,'\n'))!=='55968c3493e8635c9043f4914993907b5656e8be08e9f3d429d0000698680092')throw Error('Unknown exact shared registry source');let s=original;
 s=once(s,'ACESFilmicToneMapping,SRGBColorSpace','ACESFilmicToneMapping,NoToneMapping,SRGBColorSpace');
 s=once(s,'const registry=new WeakMap();',`const registry=new WeakMap(), transmissionStacks=new WeakMap();
 // Private lexical vendor token. The actual bound target is provided by the exact
 // renderTransmissionPass source (not inferred by target dimensions or query flags).
 export function beginNestedTransmission(renderer,target,entryTone){
  const scope=registry.get(renderer);if(!scope)return null;
  const prior=transmissionStacks.get(renderer)??[];
  const authorized=entryTone===ACESFilmicToneMapping||entryTone===NoToneMapping&&prior.at(-1)?.authorized===true;
  const exact=authorized&&renderer.toneMapping===entryTone&&renderer.getRenderTarget()===target&&!scope.targets.has(target)&&target?.isWebGLRenderTarget&&!target.isXRRenderTarget&&!target.isCubeRenderTarget&&target.texture?.colorSpace===LinearSRGBColorSpace&&target.texture?.generateMipmaps===true;
  const token={scope,target,entryTone,authorized:exact===true};prior.push(token);transmissionStacks.set(renderer,prior);return token;
 }
 export function endNestedTransmission(renderer,token){if(!token)return;const stack=transmissionStacks.get(renderer);if(stack?.at(-1)!==token){transmissionStacks.delete(renderer);throw Error('Nested transmission token ownership mismatch');}stack.pop();if(!stack.length)transmissionStacks.delete(renderer);}
 export function nestedTransmissionState(renderer,target){const stack=transmissionStacks.get(renderer)??[],top=stack.at(-1);return {depth:stack.length,entryTone:top?.entryTone??null,exactTransmissionTarget:top?.target===target,knownReflectorTarget:!!target&&registry.get(renderer)?.targets.has(target)===true};}
 function allowsNestedMirror(renderer,scope,target){const top=transmissionStacks.get(renderer)?.at(-1);return scope.nestedEnabled===true&&renderer.toneMapping===NoToneMapping&&top?.scope===scope&&top.authorized===true&&target!==null&&scope.targets.has(target)&&isExactReflectionTarget(target);}
`);
 s=once(s,"if(!scope||REVISION!=='187'||renderer.xr.enabled||renderer.toneMapping!==ACESFilmicToneMapping||renderer.outputColorSpace", "if(!scope||REVISION!=='187'||renderer.xr.enabled||(renderer.toneMapping!==ACESFilmicToneMapping&&!allowsNestedMirror(renderer,scope,target))||renderer.outputColorSpace");
 s=once(s,'runUnifiedOutputScope(renderer,materials,reflectors,draw,report=()=>{})','runUnifiedOutputScope(renderer,materials,reflectors,draw,report=()=>{},nestedEnabled=false)');
 s=once(s,'registry.set(renderer,{allowed,targets,reflectorMaterials,approvedHooks});','registry.set(renderer,{allowed,targets,reflectorMaterials,approvedHooks,nestedEnabled:nestedEnabled===true});');
 s=once(s,'finally{registry.delete(renderer);}', 'finally{transmissionStacks.delete(renderer);registry.delete(renderer);}');return s;
}
export function nestedFixturePlugin(){const transformed=new Set();const sharedGuard=readFileSync(new URL('../src/three/lgfOutputFixtureGuard.mjs',import.meta.url),'utf8');
 return {name:'private-nested-transmission-fixture-only',enforce:'pre',resolveId(id){if(id==='virtual:bh-output-fixture-guard')return '\0virtual:bh-output-nested-guard';},load(id){if(id==='\0virtual:bh-output-nested-guard')return extendNestedRegistry(sharedGuard);},transform(code,id){const p=id.replaceAll('\\','/').split('?')[0],m=p.match(/\/three\/src\/renderers\/(?:webgl\/)?(WebGLPrograms|WebGLProgram|WebGLRenderer)\.js$/);if(!m)return;const original=readFileSync(id,'utf8');if(original!==code)throw Error('Unexpected source transform');transformed.add(m[1]);return {code:m[1]==='WebGLRenderer'?extendNestedRenderer(original):transformR187Output(m[1],original),map:null};},closeBundle(){if(transformed.size!==3)throw Error('Expected three exact vendor modules');}};
}
export {unifiedOutputSourceAlias};
