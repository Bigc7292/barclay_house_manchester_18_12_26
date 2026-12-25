import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/src/Three.js';
import {runUnifiedOutputScope,shouldUnifyFixtureOutput} from './lgfOutputFixtureGuard.mjs';
function setup(){
 const renderer={isWebGLRenderer:true,toneMapping:T.ACESFilmicToneMapping,outputColorSpace:T.SRGBColorSpace,xr:{enabled:false}};
 const approved=new T.MeshPhysicalMaterial({clearcoat:.9}),transmission=new T.MeshPhysicalMaterial({transmission:.7}),other=new T.MeshBasicMaterial();
 const target=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:4}),unknownTarget=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:4});
 const material=new T.ShaderMaterial({fragmentShader:'#include <tonemapping_fragment>\n#include <colorspace_fragment>'});
 const reflector={isReflector:true,material,getRenderTarget:()=>target};
 return {renderer,approved,transmission,other,target,unknownTarget,material,reflector};
}
test('actual scoped registry skips transmissive and unknown identities, exact actual target only, callback mutation fallback',()=>{
 const x=setup(),mesh=new T.Mesh(),reports=[];
 runUnifiedOutputScope(x.renderer,[x.approved,x.transmission],[x.reflector],()=>{
  assert.equal(shouldUnifyFixtureOutput(x.renderer,x.approved,mesh,null),true);
  assert.equal(shouldUnifyFixtureOutput(x.renderer,x.approved,mesh,x.target),true);
  assert.equal(shouldUnifyFixtureOutput(x.renderer,x.approved,mesh,x.unknownTarget),false);
  assert.equal(shouldUnifyFixtureOutput(x.renderer,x.transmission,mesh,null),false);
  assert.equal(shouldUnifyFixtureOutput(x.renderer,x.other,mesh,null),false);
  assert.equal(shouldUnifyFixtureOutput(x.renderer,x.material,x.reflector,null),true);
  x.approved.onBeforeCompile=()=>{};
  assert.equal(shouldUnifyFixtureOutput(x.renderer,x.approved,mesh,null),false);
  x.material.fragmentShader+='\n// changed';
  assert.equal(shouldUnifyFixtureOutput(x.renderer,x.material,x.reflector,null),false);
 },r=>reports.push(r));
 assert.equal(reports[0].skipped,1);assert.equal(reports[0].materials,1);assert.equal(reports[0].reflectors,1);
 assert.equal(shouldUnifyFixtureOutput(x.renderer,x.approved,mesh,null),false);
});
test('actual scope restores registry on failure and late assets explicitly re-register',()=>{
 const x=setup(),mesh=new T.Mesh();
 assert.throws(()=>runUnifiedOutputScope(x.renderer,[x.approved],[],()=>{throw Error('draw failure');}),/draw failure/);
 assert.equal(shouldUnifyFixtureOutput(x.renderer,x.approved,mesh,null),false);
 runUnifiedOutputScope(x.renderer,[x.approved,x.other],[],()=>assert.equal(shouldUnifyFixtureOutput(x.renderer,x.other,mesh,null),true));
 assert.equal(shouldUnifyFixtureOutput(x.renderer,x.other,mesh,null),false);
});
