import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {finishExteriorPane, finishWindowFrame, glazingFinishes, lightExteriorPane} from './exteriorGlazing';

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
