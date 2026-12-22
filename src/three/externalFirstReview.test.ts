import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {filteredIndices, prepareMasks, reviewRequested, type ReviewMask} from './externalFirstReview';
import type {GLTF} from 'three/addons/loaders/GLTFLoader.js';
test('review is explicitly opt-in',()=>{
  assert.equal(reviewRequested('?space=building&externalReview=1'),true);
  assert.equal(reviewRequested('?space=building'),false);
  assert.equal(reviewRequested('?externalReview=0'),false);
});
test('triangle filter preserves order and source bytes; fully masked primitive valid',()=>{
  const source = new Uint16Array([0,1,2,1,2,3,3,4,5]);
  const before = source.slice();
  const mask:ReviewMask={mesh:1,primitive:0,expectedTriangles:3,triangles:[1]};
  assert.deepEqual([...filteredIndices(source,mask)],[0,1,2,3,4,5]);
  assert.deepEqual(source,before);
  assert.equal(filteredIndices(source,{...mask,triangles:[0,1,2]}).length,0);
  for (const triangles of [[1,1],[-1],[3],[0.4]]) assert.throws(()=>filteredIndices(source,{...mask,triangles}));
  assert.throws(()=>filteredIndices(source,{...mask,expectedTriangles:2}));
});
test('mask preparation clones indices without touching protected vertex channels',()=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([0,0,0,1,0,0,1,1,0,0,1,0],3));
  g.setAttribute('normal',new T.Float32BufferAttribute([0,0,1,0,0,1,0,0,1,0,0,1],3));
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
  g.setAttribute('color',new T.Uint8BufferAttribute([255,255,255,250,250,250,240,240,240,230,230,230],3,true));
  g.setIndex([0,1,2,0,2,3]);const mesh=new T.Mesh(g,new T.MeshStandardMaterial());
  const scene=new T.Group();scene.add(mesh);
  const gltf={scene,parser:{associations:new Map([[mesh,{meshes:1,primitives:0}]])}} as unknown as GLTF;
  const mask:ReviewMask={mesh:1,primitive:0,expectedTriangles:2,triangles:[0]};
  const result=prepareMasks(gltf,[mask]);
  assert.equal(mesh.geometry,g);assert.deepEqual([...g.index!.array],[0,1,2,0,2,3]);
  assert.deepEqual([...result[0].geometry.index!.array],[0,2,3]);
  for (const channel of ['position','normal','uv','color'])assert.deepEqual([...result[0].geometry.getAttribute(channel).array],[...g.getAttribute(channel).array]);
  assert.throws(()=>prepareMasks(gltf,[mask,mask]));
  assert.throws(()=>prepareMasks(gltf,[{...mask,mesh:0}]));
});
