import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {finishExteriorPane, isOrielReviewGlassMesh, softenOrielReviewGlare, finishWindowFrame, glazingFinishes, lightExteriorPane} from './exteriorGlazing';

test('exterior glazing retains its opaque baked map and has controlled dielectric finishes',()=>{
 const map=new T.Texture();
 const m=new T.MeshStandardMaterial({map,metalness:0.11});
 finishExteriorPane(m,2);
 assert.equal(m.map,map);
 assert.equal(m.emissiveMap,map);
 assert.equal(m.transparent,false);
 assert.equal(m.metalness,0);
 assert.equal(m.roughness,glazingFinishes[2].roughness);
 const shader={
   uniforms:{},vertexShader:'',
   fragmentShader:'#include <color_fragment>\n#include <emissivemap_fragment>',
 };
 m.onBeforeCompile(shader as Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0],{} as T.WebGLRenderer);
 assert.match(shader.fragmentShader,/paneGlare/);
 assert.match(shader.fragmentShader,/paneTexture.r - paneTexture.b/);
 lightExteriorPane(m,'golden');
 assert.equal(m.emissiveIntensity,0);
 lightExteriorPane(m,'night');
 assert.equal(m.emissiveIntensity,glazingFinishes[2].night);
 lightExteriorPane(m,'noon');
 assert.equal(m.emissiveIntensity,0);
});

test('painted frame finish does not modify the adjacent masonry',()=>{
 const stone=new T.MeshStandardMaterial({name:'Portland_stone.001',roughness:0.9});
 const frame=new T.MeshStandardMaterial({name:'Window_frame_black_metal',roughness:0.9});
 finishWindowFrame(stone);
 finishWindowFrame(frame);
 assert.equal(stone.roughness,0.9);
 assert.equal(frame.metalness,0);
 assert.equal(frame.roughness,0.5);
 assert.equal(frame.color.getHex(),0x242729);
});

test('oriel review shader only changes isolated projected glass diffuse; same map, finish and night shader',()=>{
 for(const n of ['Front_twin_oriel_REVIEW_11','Front_twin_oriel_REVIEW_14'])assert.equal(isOrielReviewGlassMesh(n),true);
 for(const n of ['Window_02_glass','Front_twin_oriel_REVIEW_10','Front_twin_oriel_REVIEW_9','Front_twin_oriel_REVIEW_110','Front_twin_oriel_REVIEW_14_extra'])assert.equal(isOrielReviewGlassMesh(n),false);
 const base=new T.MeshStandardMaterial({name:'Glass_dark',map:new T.Texture()});
 finishExteriorPane(base,2);const clone=base.clone();finishExteriorPane(clone,2);softenOrielReviewGlare(clone);
 const shader=()=>({uniforms:{},vertexShader:'',fragmentShader:'#include <color_fragment>\n#include <emissivemap_fragment>'});
 const orig=shader(),candidate=shader();base.onBeforeCompile(orig as Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0],{} as T.WebGLRenderer);clone.onBeforeCompile(candidate as Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0],{} as T.WebGLRenderer);
 assert.doesNotMatch(orig.fragmentShader,/orielWarm/);assert.match(candidate.fragmentShader,/orielWarm/);assert.equal(candidate.fragmentShader.split('#ifdef USE_EMISSIVEMAP')[1],orig.fragmentShader.split('#ifdef USE_EMISSIVEMAP')[1]);
 assert.equal(clone.map,base.map);assert.equal(clone.emissiveMap,base.emissiveMap);assert.equal(clone.roughness,base.roughness);assert.equal(clone.envMapIntensity,base.envMapIntensity);assert.notEqual(clone.customProgramCacheKey(),base.customProgramCacheKey());lightExteriorPane(base,'night');lightExteriorPane(clone,'night');assert.equal(clone.emissiveIntensity,base.emissiveIntensity);assert.equal(clone.emissive.getHex(),base.emissive.getHex());
});
