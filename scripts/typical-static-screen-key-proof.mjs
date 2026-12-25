import * as T from 'three';import {WebGLPrograms} from 'three/src/renderers/webgl/WebGLPrograms.js';import assert from 'node:assert/strict';import {staticCompileGroup} from '../src/three/typicalStaticScreenCompile.ts';
const renderer={getRenderTarget:()=>null,isWebGLRenderer:true,toneMapping:T.ACESFilmicToneMapping,outputColorSpace:T.SRGBColorSpace,xr:{enabled:false},shadowMap:{enabled:true,type:T.PCFShadowMap},state:{buffers:{depth:{getReversed:()=>false}}}};
const cache=WebGLPrograms(renderer,{get:x=>x},{has:n=>n==='KHR_parallel_shader_compile'},{precision:'highp',logarithmicDepthBuffer:false},{},{numPlanes:1,numIntersection:0});
const lights={sun:[],directional:[{}],point:Array.from({length:7},()=>({})),spot:[],spotLightMap:[],rectArea:[],hemi:[{}],sunShadowMap:[],directionalShadowMap:[{}],pointShadowMap:[],spotShadowMap:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};
const scene=new T.Scene();scene.fog=new T.FogExp2(0x18181b,.008);const env=new T.Texture({height:256});env.mapping=T.CubeUVReflectionMapping;scene.environment=env;
const rows=[
 ['Floor_bathroom_tile','Tile_grey_600x1200',['aoMap','map'],['uv','uv1'],true],
 ['Floor_continuous_oak','Floor_light_oak',['aoMap','map','normalMap','roughnessMap'],['uv','uv1'],true],
 ['Ceiling','PaletteMaterial002',['aoMap','map','metalnessMap','roughnessMap'],['uv','uv1'],false],
 ['Mirror_black_frame','PaletteMaterial001',['map','metalnessMap','roughnessMap'],['uv'],true],
 ['wooden_display_shelves_01001','wooden_display_shelves_01',['map','metalnessMap','normalMap','roughnessMap'],['uv'],true]];
const sources=rows.map(([name,mat,maps,attrs,receive])=>{const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,0,1,0],3));geometry.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));for(const k of attrs)geometry.setAttribute(k,new T.Float32BufferAttribute([0,0,1,0,.5,1],2));const m=new T.MeshStandardMaterial({name:mat,side:T.DoubleSide});for(const k of maps){m[k]=new T.Texture();if(k==='aoMap')m[k].channel=1;}const leaf=new T.Mesh(geometry,m);leaf.name=name;leaf.receiveShadow=receive;leaf.castShadow=true;scene.add(leaf);return leaf;});
const group=staticCompileGroup(sources);
const seen=new Set();
for(let i=0;i<sources.length;i++){const a=sources[i],b=group.children[i],pa=cache.getParameters(a.material,lights,[{}],scene,a,[]),pb=cache.getParameters(b.material,lights,[{}],scene,b,[]);assert.deepEqual(pb,pa);const k=cache.getProgramCacheKey(pa);assert.equal(cache.getProgramCacheKey(pb),k);seen.add(k);assert.equal(a.parent,scene);assert.equal(b.parent,group);}
assert.equal(seen.size,5);assert.equal(group.parent,null);console.log(JSON.stringify({rows:5,keys:seen.size,allParametersExact:true,sourceIdentityUnchanged:true,detachedGroup:true}));
