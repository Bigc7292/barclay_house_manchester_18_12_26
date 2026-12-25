import * as T from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {WebGLPrograms} from 'three/src/renderers/webgl/WebGLPrograms.js';
import {runUnifiedOutputScope} from 'virtual:bh-output-fixture-guard';
import {createTypicalRuntimePointSession} from '../src/three/typicalRuntimePointSession.ts';
import assert from 'node:assert/strict';
let rt=null;
const renderer={isWebGLRenderer:true,getRenderTarget:()=>rt,outputColorSpace:T.SRGBColorSpace,toneMapping:T.ACESFilmicToneMapping,xr:{enabled:false},shadowMap:{enabled:true,type:T.PCFShadowMap},state:{buffers:{depth:{getReversed:()=>false}}},debug:{onShaderError:null},info:{programs:[]}};
const cache=WebGLPrograms(renderer,{get:x=>x},{has:n=>n==='KHR_parallel_shader_compile'},{precision:'highp',logarithmicDepthBuffer:false},{},{numPlanes:1,numIntersection:0});
const scene=new T.Scene(),camera=new T.PerspectiveCamera(),sun=new T.DirectionalLight(),hemi=new T.HemisphereLight();sun.castShadow=true;scene.add(sun,hemi);scene.fog=new T.FogExp2(0x18181b,.008);
const exteriorLights=Array.from({length:6},()=>new T.PointLight(0xffaa44,1,22,1.45));scene.add(...exteriorLights);
const source={pointLights:[],exteriorLights,lampHandles:[],tvHandles:[],directionalLights:[sun],hemisphereLights:[hemi]};
const materials=[new T.MeshStandardMaterial({map:new T.Texture(),normalMap:new T.Texture(),roughnessMap:new T.Texture()}),new T.MeshPhysicalMaterial({clearcoat:.9}),new T.MeshPhysicalMaterial({transparent:true,side:T.DoubleSide,clearcoat:.65}),new T.MeshBasicMaterial({toneMapped:false}),new T.MeshBasicMaterial({toneMapped:true}),new T.MeshPhysicalMaterial({transmission:1}),new T.MeshPhysicalMaterial({transmission:.7}),new T.MeshStandardMaterial()];
materials.at(-1).onBeforeCompile=()=>{};materials.at(-1).customProgramCacheKey=()=> 'custom-stock';
const slot=new T.Group();slot.userData.slotId='tb_bath_mirror';slot.name='AssetSlot_tb_bath_mirror';slot.userData.assetKey='wall_mirror_bath';const mirror=new Reflector(new T.PlaneGeometry(),{textureWidth:512,textureHeight:512});mirror.userData.isMirrorReflector=true;mirror.name='MirrorReflectorPane';slot.add(mirror);scene.add(slot);
const mirrorTarget=mirror.getRenderTarget(),other=new T.WebGLRenderTarget(512,512,{type:T.HalfFloatType,samples:4});
const objects=materials.map(m=>new T.Mesh(new T.BoxGeometry(),m));scene.add(...objects);objects.push(mirror);
const lights={sun:[],directional:[{}],point:[],spot:[],spotLightMap:[],rectArea:[],hemi:[{}],sunShadowMap:[],directionalShadowMap:[{}],pointShadowMap:[],spotShadowMap:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};
function get(o,t){rt=t;const p=cache.getParameters(o.material,lights,[{}],scene,o,[]);return {params:p,key:cache.getProgramCacheKey(p)}}
const session=createTypicalRuntimePointSession(()=>{});let stock,unified,rolledBack;
const rows=()=>objects.map(o=>[get(o,null),get(o,mirrorTarget),get(o,other)]);
session.scope(renderer,scene,camera,source,'render',()=>{stock=rows();});
session.scope(renderer,scene,camera,source,'render',()=>{unified=rows();},({materials,reflectors},draw)=>runUnifiedOutputScope(renderer,materials,reflectors,draw));
session.scope(renderer,scene,camera,source,'render',()=>{rolledBack=rows();});
for(let i=0;i<objects.length;i++){
 const [a,b,c]=unified[i],s=stock[i],eligible=i<=4||i===8;
 assert.equal(a.params.bhRuntimeOutput,eligible);assert.equal(b.params.bhRuntimeOutput,eligible);assert.equal(c.params.bhRuntimeOutput,false);
 assert.notEqual(s[0].key,s[1].key);assert.equal(c.key,s[2].key);if(eligible){assert.equal(a.key,b.key);assert.notEqual(a.key,s[0].key);}else {assert.equal(a.key,s[0].key);assert.equal(b.key,s[1].key);}
 for(const [x,y] of [[a.params,s[0].params],[b.params,s[1].params]])for(const k of Object.keys(y))if(k!=='bhRuntimeOutput')assert.deepEqual(x[k],y[k],k);
 assert.deepEqual(rolledBack[i].map(x=>x.key),stock[i].map(x=>x.key));
}
session.dispose();mirror.dispose();other.dispose();console.log(JSON.stringify({rows:objects.length,unified:6,stock:3,unknownTargetStock:true,nonOutputParametersUnchanged:true,rollback:true}));
