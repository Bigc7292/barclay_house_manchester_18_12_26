import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {blueG13DonorSofa} from './g13BlueDonorSofa';
import {releasedInteriorFeature,releasedG13Room} from '../utils/releasedInterior';
test('release defaults and explicit rollback',()=>{
  assert.equal(releasedInteriorFeature('','g13FridgeReview'),true);
  assert.equal(releasedInteriorFeature('?interiorRelease=0','g13FridgeReview'),false);
  assert.equal(releasedInteriorFeature('?g13FridgeReview=0','g13FridgeReview'),false);
  assert.equal(releasedG13Room('','g13WardrobeReview','g12_bed1'),false);
  assert.equal(releasedG13Room('','g13WardrobeReview','g13_bed1'),true);
});
test('blue sofa clones only G13 donor material and preserves original geometry, maps and all other units',()=>{
  const mat=new THREE.MeshStandardMaterial({map:new THREE.Texture(),normalMap:new THREE.Texture(),roughnessMap:new THREE.Texture()});mat.name='Sofa_01';
  const geo=new THREE.BoxGeometry(),g13=new THREE.Group(),g12=new THREE.Group();
  g13.name='AssetSlot_g13_sofa';g12.name='AssetSlot_g12_sofa';
  const a=new THREE.Mesh(geo,mat),b=new THREE.Mesh(geo,mat);
  g13.add(a);g12.add(b);const tracked:THREE.Material[]=[];
  assert.equal(blueG13DonorSofa(g12,m=>tracked.push(m)),0);
  assert.equal(blueG13DonorSofa(g13,m=>tracked.push(m)),1);
  assert.equal(a.geometry,geo);assert.equal(b.material,mat);assert.notEqual(a.material,mat);
  assert.equal(a.material.map,mat.map);assert.equal(a.material.normalMap,mat.normalMap);assert.equal(a.material.roughnessMap,mat.roughnessMap);
  assert.equal(tracked.length,1);
  const shader={fragmentShader:'#include <map_fragment>'} as Parameters<THREE.Material['onBeforeCompile']>[0];
  a.material.onBeforeCompile(shader,{} as THREE.WebGLRenderer);
  assert.match(shader.fragmentShader,/bhCloth/);assert.equal(a.material.customProgramCacheKey(),'bh-g13-blue-textile-v1');
});
