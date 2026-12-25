import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {resolveLowerGfRendererRelease,isVerifiedLowerGfReleaseGpu,type LowerGfRendererCapabilities} from './lowerGfRendererReleasePolicy';
import {standaloneQueryHygiene} from '../utils/standaloneQueryHygiene';
const gpu='ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11)';
const cap:LowerGfRendererCapabilities={isMobile:false,isSoftwareGl:false,uniformVectors:1024,overview:true,buildAvailable:true,gpuName:gpu,parallelShaderCompile:true,revision:'187'};
const modes=(q:string,c=cap)=>{const r=resolveLowerGfRendererRelease(q,c);return [r.runtimePoints,r.unifiedOutput]};
test('ordinary initial public app link then Lower GF all preset enables verified hardware without query',()=>{
 assert.deepEqual(modes(''),[true,true]);
 assert.deepEqual(modes('?space=building&preset=front&tod=noon'),[true,true]);
 assert.deepEqual(modes('?space=lowergf&preset=lgf_all&unit=all&walk=0'),[true,true]);
 // Actual existing App navigation path sets all LGF preset and walk off;
 // initial raw query prop retained before replaceState normalizes params.
 const app=fs.readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
 assert.match(app,/viewMode: 'map3d'/);
 assert.match(app,/if \(next === 'lowergf'\) \{[\s\S]*?setLgfUnit\('all'\);[\s\S]*?setLgfPreset\('lgf_all'\);[\s\S]*?setLgfWalkMode\(false\)/);
 assert.match(app,/rendererReleaseSearch\] = useState\(\(\) => typeof window==='undefined'\?'':window.location.search\)/);
 assert.match(app,/rendererReleaseSearch=\{rendererReleaseSearch\}/);
 const q=standaloneQueryHygiene(new URLSearchParams('space=building&lgfRuntimePoints=0'),'building',false);
 q.set('space','lowergf');q.set('preset','lgf_all');q.set('unit','all');q.set('walk','0');
 assert.deepEqual(modes('?'+standaloneQueryHygiene(q,'lowergf',false).toString()),[false,false]);
});
test('explicit stock rollback, diagnostic one-feature path, malformed raw flags fail closed',()=>{
 for(const q of ['?lgfRuntimePoints=0','?lgfUnifiedOutput=0','?interiorRelease=0','?interiorRelease=0&lgfRuntimePoints=1&lgfUnifiedOutput=1','?lgfRuntimePoints=0&lgfUnifiedOutput=1','?lgfRuntimePoints=%31','?lgfUnifiedOutput=01','?lgfUnifiedOutput=1&lgfUnifiedOutput=1','?lgfRuntimePoints=1&lgfRuntimePoints=0','?lgfUnifiedOutput=','?%6cgfRuntimePoints=1','?interiorRelease=foo'])assert.deepEqual(modes(q),[false,false],q);
 assert.deepEqual(modes('?lgfRuntimePoints=1&lgfUnifiedOutput=0'),[true,false]);
 assert.deepEqual(modes('?lgfRuntimePoints=1&lgfUnifiedOutput=1'),[true,true]);
 assert.deepEqual(modes('?lgfUnifiedOutput=1'),[true,true]);
 // Actual URL serialization could normalize encoded text, so only captured
 // original raw query is authoritative, not the mutated search string.
 assert.equal(new URLSearchParams('lgfRuntimePoints=%31').toString(),'lgfRuntimePoints=1');
});
test('fail closed on mobile/software/unknown/unverified adapter or initial unit/walk, missing build/revision/KHR/uniforms',()=>{
 assert.equal(isVerifiedLowerGfReleaseGpu(gpu),true);
 for(const c of [{isMobile:true},{isSoftwareGl:true},{overview:false},{buildAvailable:false},{parallelShaderCompile:false},{revision:'188'},{uniformVectors:256},{uniformVectors:NaN},{gpuName:null},{gpuName:'WebKit WebGL'},{gpuName:'ANGLE (NVIDIA, GeForce)'},{gpuName:'ANGLE Intel Iris Xe SwiftShader Direct3D11'}]){
  assert.deepEqual(modes('',{...cap,...c}),[false,false]);
  assert.deepEqual(modes('?lgfRuntimePoints=1&lgfUnifiedOutput=1',{...cap,...c}),[false,false]);
 }
});
