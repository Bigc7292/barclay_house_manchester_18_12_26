import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const hashes={
 WebGLPrograms:'d57e49f969ebd4555395a74dc054b6c6bc44330be744d6ac9e1831c21fae998c',
 WebGLProgram:'9695b99f36f850499ee1f622da5a0e86e4920bef8bc20882bf8eea31430b8890',
 WebGLRenderer:'d0cee0351c6dab0d57e6de2ca2560378c69605ce3a85e6fb0f3912639e3c4c11',
};
const sha=s=>createHash('sha256').update(s).digest('hex');
function replaceOnce(s,old,next){if(s.split(old).length!==2)throw Error('r187 exact anchor mismatch: '+old.slice(0,170));return s.replace(old,next);}
export function transformR187Output(moduleName,original){
 if(sha(original)!==hashes[moduleName])throw Error('Unsupported exact r187 '+moduleName+' source hash');
 let s=original;
 const r=(old,next)=>{s=replaceOnce(s,old,next);};
 if(moduleName==='WebGLPrograms'){
  s="import { shouldUnifyFixtureOutput } from 'virtual:bh-output-fixture-guard';\n"+s;
  r('const parameters = {','const parameters = {\n\t\t\tbhRuntimeOutput: shouldUnifyFixtureOutput( renderer, material, object, currentRenderTarget ),');
  r('array.push( parameters.outputColorSpace );',"array.push( parameters.bhRuntimeOutput ? 'BH_screen_or_linear_mirror_v1' : parameters.outputColorSpace );");
  r('array.push( parameters.toneMapping );',"array.push( parameters.bhRuntimeOutput ? 'BH_runtime_ACES_or_none_v1' : parameters.toneMapping );");
  r('array.push( parameters.customProgramCacheKey );',"array.push( parameters.customProgramCacheKey );\n\t\tif ( parameters.bhRuntimeOutput ) array.push( 'BH-LGF-output-unified-fixture-v1' );");
 }else if(moduleName==='WebGLProgram'){
  s="import { SRGBColorSpace, LinearSRGBColorSpace } from '../../constants.js';\n"+s;
  r("( parameters.toneMapping !== NoToneMapping ) ? '#define TONE_MAPPING' : '',","( parameters.bhRuntimeOutput || parameters.toneMapping !== NoToneMapping ) ? '#define TONE_MAPPING' : '',");
  r("( parameters.toneMapping !== NoToneMapping ) ? ShaderChunk[ 'tonemapping_pars_fragment' ] : '',","( parameters.bhRuntimeOutput || parameters.toneMapping !== NoToneMapping ) ? ShaderChunk[ 'tonemapping_pars_fragment' ] : '',");
  r("( parameters.toneMapping !== NoToneMapping ) ? getToneMappingFunction( 'toneMapping', parameters.toneMapping ) : '',","parameters.bhRuntimeOutput ? 'uniform bool bhApplyToneMapping; vec3 toneMapping( vec3 color ) { if ( bhApplyToneMapping ) return ACESFilmicToneMapping( color ); return color; }' : ( parameters.toneMapping !== NoToneMapping ) ? getToneMappingFunction( 'toneMapping', parameters.toneMapping ) : '',");
  r("getTexelEncodingFunction( 'linearToOutputTexel', parameters.outputColorSpace ),","parameters.bhRuntimeOutput ? [ getTexelEncodingFunction( 'bhEncodeSRGB', SRGBColorSpace ), getTexelEncodingFunction( 'bhEncodeLinear', LinearSRGBColorSpace ), 'uniform bool bhOutputSRGB; vec4 linearToOutputTexel( vec4 value ) { if ( bhOutputSRGB ) return bhEncodeSRGB( value ); return bhEncodeLinear( value ); }' ].join( '\\n' ) : getTexelEncodingFunction( 'linearToOutputTexel', parameters.outputColorSpace ),");
  r('this.cacheKey = cacheKey;','this.cacheKey = cacheKey;\n\tthis.bhRuntimeOutput = parameters.bhRuntimeOutput === true;');
 }else if(moduleName==='WebGLRenderer'){
  s="import { shouldUnifyFixtureOutput } from 'virtual:bh-output-fixture-guard';\nimport { ACESFilmicToneMapping } from '../constants.js';\n"+s;
  r('function getProgramVariant( material, scene, object, colorSpace, toneMapping ) {','function getProgramVariant( material, scene, object, colorSpace, toneMapping, bhRuntimeOutput ) {');
  r("const programVariantKey = materialProperties.currentProgram.id + ',' + colorSpace + ',' + toneMapping;","const programVariantKey = materialProperties.currentProgram.id + ',' + colorSpace + ',' + toneMapping + ',' + bhRuntimeOutput;");
  r('materialProperties.toneMapping = toneMapping;','materialProperties.toneMapping = toneMapping;\n\t\t\t\tmaterialProperties.bhRuntimeOutput = bhRuntimeOutput;');
  r('materialProperties.toneMapping = parameters.toneMapping;','materialProperties.toneMapping = parameters.toneMapping;\n\t\t\tmaterialProperties.bhRuntimeOutput = parameters.bhRuntimeOutput;');
  r('let needsProgramChange = false;','const bhRuntimeOutput = shouldUnifyFixtureOutput( _this, material, object, _currentRenderTarget );\n\t\t\tlet needsProgramChange = false;');
  r('} else if ( materialProperties.outputColorSpace !== colorSpace || materialProperties.toneMapping !== toneMapping ) {','} else if ( materialProperties.bhRuntimeOutput !== bhRuntimeOutput ) {\n\t\t\t\t\tneedsProgramChange = true;\n\t\t\t\t} else if ( materialProperties.outputColorSpace !== colorSpace || materialProperties.toneMapping !== toneMapping ) {');
  r('getProgramVariant( material, scene, object, colorSpace, toneMapping ) : getProgram','getProgramVariant( material, scene, object, colorSpace, toneMapping, bhRuntimeOutput ) : getProgram');
  r('if ( material.id !== _currentMaterialId ) {','if ( program.bhRuntimeOutput !== bhRuntimeOutput ) throw new Error( "BH fixture output program eligibility mismatch" );\n\t\t\tif ( bhRuntimeOutput ) {\n\t\t\t\tp_uniforms.setValue( _gl, "bhApplyToneMapping", toneMapping === ACESFilmicToneMapping );\n\t\t\t\tp_uniforms.setValue( _gl, "bhOutputSRGB", colorSpace === SRGBColorSpace );\n\t\t\t\tp_uniforms.setValue( _gl, "toneMappingExposure", _this.toneMappingExposure );\n\t\t\t}\n\t\t\tif ( material.id !== _currentMaterialId ) {');
 }else throw Error('Unknown module '+moduleName);
 return s;
}
export function fixtureOutputPlugin(){
 const transformed=new Set();
 return {name:'isolated-r187-runtime-output-fixture',enforce:'pre',
  resolveId(id){if(id==='virtual:bh-output-fixture-guard')return require.resolve('../src/three/lgfOutputFixtureGuard.mjs').replaceAll('\\','/');},
  transform(code,id){
   const p=id.replaceAll('\\','/').split('?')[0];
   const match=p.match(/\/three\/src\/renderers\/(?:webgl\/)?(WebGLPrograms|WebGLProgram|WebGLRenderer)\.js$/);
   if(!match)return;
   const name=match[1];const source=readFileSync(id,'utf8');
   if(source!==code)throw Error('Source transformed unexpectedly before fixture');
   transformed.add(name);return {code:transformR187Output(name,source),map:null};
  },
  closeBundle(){if(transformed.size!==3)throw Error('Expected exact three vendor modules, got '+[...transformed]);},
 };
}

export function unifiedOutputReviewPlugin(enabled){
 if(enabled)return fixtureOutputPlugin();
 return {name:'unified-output-review-stock-stub',enforce:'pre',
  resolveId(id){if(id==='virtual:bh-output-fixture-guard')return '\0virtual:bh-output-fixture-guard-disabled';},
  load(id){if(id==='\0virtual:bh-output-fixture-guard-disabled')return 'export const unifiedOutputBuildAvailable=false; export function runUnifiedOutputScope(_r,_m,_f,draw){return draw();}';},
 };
}
export function unifiedOutputSourceAlias(){return {find:/^three$/,replacement:require.resolve('three/src/Three.js').replaceAll('\\','/')};}
