import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import manifest from './externalGeometryV3Manifest.json';
import seed from './reviewTextureSpeedV3Manifest.json';
import {compactReviewManifest,verifiedCanonicalSlices} from './reviewTextureSpeed';
import {canonicalNativeAssetForSearch,preflightNativeAsset} from '../utils/nativeReplacement';
import {projectSceneReady} from '../utils/nativeStartup';

const canonical=canonicalNativeAssetForSearch('?nativeCombinedReview=0');
const raw=readFileSync('public'+canonical.path);
const sha=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex');

test('canonical Building assembles exactly seven V3 add-ins, including four compact derivatives and nine original image slices', async()=>{
  const active=compactReviewManifest(manifest,seed);
  assert.equal(active.add.length,7);
  assert.equal(active.add.filter(a=>a.url.startsWith('/review-speed/')).length,4);
  assert.equal(active.add.filter(a=>a.url.includes('upper-registration-e1')).length,1);
  for(const a of [...manifest.add,...active.add]){
    const file=readFileSync('public'+a.url);
    assert.equal(file.length,a.bytes);
    assert.equal(sha(file),a.sha256);
  }
  assert.equal((await verifiedCanonicalSlices(Uint8Array.from(readFileSync('public/stage/plain.glb')).buffer,seed)).length,9);
});

test('prior native rollback is the exact V3 pack and approved material is limited to the four carvings',()=>{
  assert.equal(canonical.bytes,22517428);
  assert.equal(raw.length,canonical.bytes);
  assert.equal(sha(raw),'dd6e5eea3ccf3f5acaa354ce59d86c0e1b2254e7833e2be340797011ec7caea1');
  const doc=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString('utf8'));
  assert.equal(doc.materials[17].normalTexture,undefined);
  assert.equal(doc.materials[17].pbrMetallicRoughness.baseColorTexture.index,1);
  assert.equal(doc.materials[17].pbrMetallicRoughness.metallicRoughnessTexture.index,2);
  assert.deepEqual(doc.materials[17].pbrMetallicRoughness.baseColorFactor,[.945,.96,.98,1]);
  const owners:string[]=[];
  for(const [index,mesh] of doc.meshes.entries()) for(const p of mesh.primitives) if(p.material===17){
    const nodes=doc.nodes.filter((n:{mesh?:number})=>n.mesh===index);
    assert.equal(nodes.length,1);
    owners.push(nodes[0].name);
  }
  assert.deepEqual(owners.sort(),['EntranceLionMask_left','EntranceLionMask_right','HERO_end_RB_cartouche_left','HERO_end_RB_cartouche_right']);
  for(const q of ['?canonicalOriginal','?canonicalOriginal=0','?canonicalOriginal=1&canonicalOriginal=1'])
    assert.deepEqual(canonicalNativeAssetForSearch(q),{path:'/hybrid/project-side-rear-geometry-v4.glb',bytes:20245304,rangeBytes:131072});
});

test('prior native rollback 192 KiB probe is bounded, and only the full selected bytes plus later steady unmask',async t=>{
  const url='https://example.test'+canonical.path;
  const signal=new AbortController().signal;
  const response=new Response(Uint8Array.from(raw.subarray(0,196608)),{status:206,headers:{'Content-Range':'bytes 0-196607/'+raw.length}});
  const call=t.mock.method(globalThis,'fetch',async()=>response);
  assert.equal(await preflightNativeAsset(url,signal,canonical.rangeBytes),raw.length);
  assert.equal(call.mock.callCount(),1);
  assert.deepEqual(call.mock.calls[0].arguments,[url,{signal,headers:{Range:'bytes=0-196607'}}]);
  const full={name:url,initiatorType:'xmlhttprequest',responseEnd:3,decodedBodySize:raw.length,responseStatus:200};
  assert.ok(projectSceneReady(full,url,1,4,raw.length));
  assert.equal(projectSceneReady({...full,decodedBodySize:196608,responseStatus:206},url,1,4,raw.length),false);
  assert.equal(projectSceneReady({...full,decodedBodySize:raw.length-1},url,1,4,raw.length),false);
  assert.equal(projectSceneReady(full,url,1,2,raw.length),false);
  assert.equal(projectSceneReady(full,url,4,5,raw.length),false);
});
