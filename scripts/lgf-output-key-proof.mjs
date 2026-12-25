import * as T from 'three';
import {WebGLPrograms} from 'three/src/renderers/webgl/WebGLPrograms.js';
import {registerUnifiedOutputFixture} from 'virtual:bh-output-fixture-guard';
import assert from 'node:assert/strict';
let rt=null;
const renderer={isWebGLRenderer:true,getRenderTarget:()=>rt,outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,xr:{enabled:false},shadowMap:{enabled:true,type:T.PCFShadowMap},state:{buffers:{depth:{getReversed:()=>false}}}};
const extensions={has:n=>n==='KHR_parallel_shader_compile'},caps={precision:'highp',logarithmicDepthBuffer:false};
const cache=WebGLPrograms(renderer,{get:x=>x},extensions,caps,{}, {numPlanes:1,numIntersection:0});
const scene=new T.Scene();scene.fog=new T.FogExp2(0x18181b,.011);
const a=new T.Texture(),n=new T.Texture(),r=new T.Texture();
const materials=[new T.MeshStandardMaterial({map:a,normalMap:n,roughnessMap:r}),new T.MeshPhysicalMaterial({clearcoat:.9}),new T.MeshPhysicalMaterial({transparent:true,side:T.DoubleSide,clearcoat:.65}),new T.MeshBasicMaterial({toneMapped:false}),new T.MeshBasicMaterial({toneMapped:true}),new T.MeshBasicMaterial({transparent:true,toneMapped:false})];
const mirrorTarget=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:4}),other=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:4});
const mirrorMaterial=new T.ShaderMaterial({fragmentShader:'#include <tonemapping_fragment>\n#include <colorspace_fragment>'});
const mirror=new T.Mesh(new T.PlaneGeometry(),mirrorMaterial);mirror.isReflector=true;mirror.getRenderTarget=()=>mirrorTarget;
const objects=materials.map(m=>new T.Mesh(new T.BoxGeometry(),m)).concat(mirror);
const lights={sun:[],directional:[{},{}],point:[],spot:[],spotLightMap:[],rectArea:[],hemi:[{}],sunShadowMap:[],directionalShadowMap:[{}],pointShadowMap:[],spotShadowMap:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};
const shadows=[{}];
function get(o,t){rt=t;const p=cache.getParameters(o.material,lights,shadows,scene,o,[]);return {params:p,key:cache.getProgramCacheKey(p)}}
const stock=objects.map(o=>[get(o,null),get(o,mirrorTarget),get(o,other)]);
assert.ok(stock.every(([a,b,c])=>!a.params.bhRuntimeOutput&&!b.params.bhRuntimeOutput&&a.key!==b.key&&b.key===c.key));
const release=registerUnifiedOutputFixture(renderer,materials,[mirror]);
const unified=objects.map(o=>[get(o,null),get(o,mirrorTarget),get(o,other)]);
for(let i=0;i<objects.length;i++){
 const [a,b,c]=unified[i],s=stock[i];
 assert.equal(a.params.bhRuntimeOutput,true);assert.equal(b.params.bhRuntimeOutput,true);assert.equal(c.params.bhRuntimeOutput,false);
 assert.equal(a.key,b.key);assert.notEqual(a.key,s[0].key);assert.equal(c.key,s[2].key);
 assert.equal(a.params.outputColorSpace,T.SRGBColorSpace);assert.equal(b.params.outputColorSpace,T.LinearSRGBColorSpace);
 assert.equal(a.params.toneMapping,objects[i].material.toneMapped?T.ACESFilmicToneMapping:T.NoToneMapping);assert.equal(b.params.toneMapping,T.NoToneMapping);
 // Every source parameter except eligibility, output space and tone mapping
 // must still match corresponding stock class; no hidden feature changes.
 for(const [x,y] of [[a.params,s[0].params],[b.params,s[1].params]])for(const k of Object.keys(y))if(k!=='bhRuntimeOutput')assert.deepEqual(x[k],y[k],k);
}
release();assert.ok(objects.every((o,i)=>get(o,null).key===stock[i][0].key));
console.log(JSON.stringify({rows:objects.length,stockDistinct:true,unifiedExact:true,unknownTargetStock:true,allNonOutputParametersUnchanged:true,rollback:true}));
