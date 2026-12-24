import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {refurbish} from './refurbishment';
import {rearRenderPixels} from './rearRenderFinish';

test('the canal render detail is deterministic, packed and well bounded',()=>{
  const a=rearRenderPixels(),b=rearRenderPixels();
  assert.deepEqual(a,b);
  assert.equal(a.length,128*128*4);
  for(let i=0;i<a.length;i+=4){
    assert.ok(a[i]>=72 && a[i]<=184);
    assert.ok(a[i+1]>=192 && a[i+1]<=238);
    assert.equal(a[i+3],255);
  }
  assert.ok(new Set(a.filter((_,i)=>i%4===0)).size>30);
});

test('the rear treatment shares one map and leaves front stone and roof finish separate',()=>{
  const model=new T.Group();
  const mesh=(name:string)=>new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({name}));
  const a=mesh('Concrete_block'),b=mesh('Concrete_block.001'),stone=mesh('Portland_stone.001'),tower=mesh('Enclosure - dark ribbed finish');
  const body=new T.Group();
  body.name='HERO_body';
  a.name='HERO_body_1';
  body.add(a);
  tower.name='HERO_roof_tower';
  model.add(body,b,stone,tower);
  refurbish(model);
  assert.ok(a.material.bumpMap);
  assert.equal(a.material.bumpMap,b.material.roughnessMap);
  assert.equal(stone.material.bumpMap,null);
  assert.equal(tower.material.bumpMap,null);
  assert.equal(a.material.customProgramCacheKey(),'barclay-rear-render-v5-canal');
  const shader={
    uniforms:{}, vertexShader:'#include <project_vertex>',
    fragmentShader:'#define STANDARD\n#include <color_fragment>',
  };
  a.material.onBeforeCompile(shader as Parameters<T.MeshStandardMaterial["onBeforeCompile"]>[0], {} as T.WebGLRenderer);
  assert.match(shader.fragmentShader,/}\s*\n\s*#define STANDARD/);
  assert.match(shader.fragmentShader,/diffuseColor.rgb \*= 1\.0 - weather/);
  assert.match(shader.fragmentShader,/max\(smoothstep\(0\.56, 0\.88, abs\(vRearNormal\.z\)\), smoothstep\(0\.56, 0\.88, abs\(vRearNormal\.x\)\)\)/);
  // Canal casing only: gentler de-warming, warm stone-grey multiplier.
  assert.match(shader.fragmentShader,/mix\(render, vec3\(renderLuma\), 0\.50\) \* vec3\(0\.60, 0\.57, 0\.50\)/);
  // Plinth weathering term preserved exactly.
  assert.match(shader.fragmentShader,/float plinth = 1\.0 - smoothstep\(0\.05, 3\.35, vRearPos\.y/);
  assert.equal(b.material.customProgramCacheKey(),'barclay-rear-render-v5');
  const sideShader={uniforms:{}, vertexShader:'#include <project_vertex>', fragmentShader:'#include <color_fragment>'};
  b.material.onBeforeCompile(sideShader as Parameters<T.MeshStandardMaterial["onBeforeCompile"]>[0], {} as T.WebGLRenderer);
  assert.doesNotMatch(sideShader.fragmentShader,/facingCanal/);
  assert.doesNotMatch(sideShader.fragmentShader,/grayRender/);
});
