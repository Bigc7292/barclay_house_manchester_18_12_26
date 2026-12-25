import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three/src/Three.js';
import {registerUnifiedOutputFixture,isExactReflectionTarget,shouldUnifyFixtureOutput} from './lgfOutputFixtureGuard.mjs';
import {transformR187Output} from '../../scripts/lgf-output-fixture-transform.mjs';
function setup(){
 const renderer={isWebGLRenderer:true,toneMapping:T.ACESFilmicToneMapping,outputColorSpace:T.SRGBColorSpace,xr:{enabled:false}};
 const opaque=new T.MeshPhysicalMaterial({clearcoat:.9}),noTone=new T.MeshBasicMaterial({toneMapped:false}),other=new T.MeshBasicMaterial();
 const target=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:4});
 const material=new T.ShaderMaterial({fragmentShader:'#include <tonemapping_fragment>\n#include <colorspace_fragment>'});
 const reflector={isReflector:true,material,getRenderTarget:()=>target};
 return {renderer,opaque,noTone,other,target,material,reflector};
}
test('explicit renderer/material/target registration only, toneMapped false eligible, rollback intact',()=>{
 const x=setup(),o=new T.Mesh(new T.BoxGeometry(),x.opaque);
 assert.equal(shouldUnifyFixtureOutput(x.renderer,x.opaque,o,null),false);
 const unregister=registerUnifiedOutputFixture(x.renderer,[x.opaque,x.noTone],[x.reflector]);
 for(const m of [x.opaque,x.noTone]){
  assert.equal(shouldUnifyFixtureOutput(x.renderer,m,o,null),true);
  assert.equal(shouldUnifyFixtureOutput(x.renderer,m,o,x.target),true);
 }
 assert.equal(shouldUnifyFixtureOutput(x.renderer,x.material,x.reflector,null),true);
 assert.equal(shouldUnifyFixtureOutput(x.renderer,x.material,o,null),false);
 assert.equal(shouldUnifyFixtureOutput(x.renderer,x.other,o,null),false);
 assert.equal(shouldUnifyFixtureOutput(x.renderer,x.opaque,o,new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:4})),false);
 x.renderer.xr.enabled=true;assert.equal(shouldUnifyFixtureOutput(x.renderer,x.opaque,o,null),false);
 x.renderer.xr.enabled=false;x.target.samples=0;assert.equal(shouldUnifyFixtureOutput(x.renderer,x.opaque,o,x.target),false);
 x.target.samples=4;x.renderer.toneMapping=T.NoToneMapping;assert.equal(shouldUnifyFixtureOutput(x.renderer,x.opaque,o,null),false);
 x.renderer.toneMapping=T.ACESFilmicToneMapping;unregister();assert.equal(shouldUnifyFixtureOutput(x.renderer,x.noTone,o,null),false);
});
test('format and unknown material/reflector shader reject',()=>{
 const x=setup();assert.equal(isExactReflectionTarget(x.target),true);
 x.target.texture.type=T.UnsignedByteType;assert.equal(isExactReflectionTarget(x.target),false);
 assert.throws(()=>registerUnifiedOutputFixture(x.renderer,[x.opaque],[x.reflector]),/Unsupported exact reflector/);
 x.target.texture.type=T.HalfFloatType;
 assert.throws(()=>registerUnifiedOutputFixture(x.renderer,[new T.MeshPhysicalMaterial({transmission:.5})],[x.reflector]),/Unsupported fixture shader/);
 x.material.fragmentShader='#ifdef TONE_MAPPING\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#endif';
 assert.throws(()=>registerUnifiedOutputFixture(x.renderer,[x.opaque],[x.reflector]),/Unsupported reflector shader/);
});
test('exact r187 vendor hash and anchors, unique key discriminator, original diagnostics retained',()=>{
 const load=n=>fs.readFileSync('node_modules/three/src/renderers/'+(n==='WebGLRenderer'?'':'webgl/')+n+'.js','utf8');
 for(const n of ['WebGLPrograms','WebGLProgram','WebGLRenderer']){
  const s=load(n),patched=transformR187Output(n,s);assert.notEqual(patched,s);assert.throws(()=>transformR187Output(n,s+' '),/source hash/);
  if(n==='WebGLPrograms')assert.match(patched,/BH-LGF-output-unified-fixture-v1/);
  if(n==='WebGLProgram'){assert.match(patched,/bhApplyToneMapping/);assert.match(patched,/bhOutputSRGB/);assert.ok(patched.includes("const programInfoLog = gl.getProgramInfoLog( program ) || '';"));}
  if(n==='WebGLRenderer'){assert.match(patched,/program\.bhRuntimeOutput !== bhRuntimeOutput/);assert.match(patched,/state.useProgram\( program.program \)[\s\S]+bhApplyToneMapping/);}
 }
});
