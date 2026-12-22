import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as T from 'three';
import { applyExteriorReleaseAO, exteriorReleaseFiles, prefetchExteriorRelease } from './exteriorRelease';

const read = (key: keyof typeof exteriorReleaseFiles) =>
  readFileSync('public' + exteriorReleaseFiles[key][0]);
const layout = JSON.parse(read('layout').toString());
const bytes = new Uint8Array(read('ao'));

test('standalone arch release uses the exact verified, uncompressed asset trio', () => {
  for (const key of ['model', 'ao', 'layout'] as const) {
    assert.equal(createHash('sha256').update(read(key)).digest('hex'), exteriorReleaseFiles[key][1]);
  }
  assert.equal(layout.assetHash, exteriorReleaseFiles.model[1]);
  assert.equal(layout.byteLength, 138206);
  const glb = read('model');
  const json = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString());
  assert.ok(!JSON.stringify(json).includes('KHR_draco_mesh_compression'));
  assert.equal(layout.triangles, 101494);
});

function sample() {
  const scene = new T.Scene();
  const names = [
    'MAT_Arch_Rustication', 'MAT_Facade_Limestone', 'MAT_Mullions_DarkSteel',
    'MAT_Canal_Render', 'glass', 'already baked',
  ];
  const mesh = layout.counts.map((n: number, i: number) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(n * 3), 3));
    for (const [key, width] of [['normal', 3], ['uv', 2], ['tangent', 4]] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(new Float32Array(n * width), width));
    if (i === 5) g.setAttribute('color', new T.Uint8BufferAttribute(new Uint8Array(n * 3), 3, true));
    const m = new T.MeshStandardMaterial({
      name: names[i] ?? 'stone', map: new T.Texture(), normalMap: new T.Texture(), roughnessMap: new T.Texture(),
    });
    const o = new T.Mesh(g, m);
    scene.add(o);
    return o;
  });
  return { scene, mesh };
}

test('release AO is indexed and does not touch glazing or precolored geometry', () => {
  const { scene, mesh } = sample();
  applyExteriorReleaseAO(scene, layout, bytes);
  assert.equal(mesh[0].geometry.getAttribute('color').normalized, true);
  assert.equal(mesh[0].geometry.getAttribute('color').array[0], Math.round(255 - (255 - bytes[0]) * 0.26));
  assert.equal(mesh[0].material.vertexColors, true);
  assert.equal(mesh[1].geometry.getAttribute('color').array[0],
    Math.round(255 - (255 - bytes[layout.counts[0]]) * 0.26));
  assert.equal(mesh[4].geometry.getAttribute('color'), undefined);
  assert.equal(mesh[5].geometry.getAttribute('color').array[0], 0);
});

test('release AO rejects the wrong hash, layout, or target textures without partial edits', () => {
  const { scene, mesh } = sample();
  assert.throws(() => applyExteriorReleaseAO(scene, { ...layout, assetHash: 'wrong' }, bytes), /match/);
  assert.throws(() => applyExteriorReleaseAO(scene, layout, bytes.slice(1)), /match/);
  mesh[1].material.normalMap = null;
  assert.throws(() => applyExteriorReleaseAO(scene, layout, bytes), /PBR attributes/);
  assert.equal(mesh[0].geometry.getAttribute('color'), undefined);
});


test('prefetch starts the exact three verified files together without changing pairing',async t=>{
  const requests:string[]=[];const resolvers:Array<()=>void>=[];
  const lookup=new Map<string,keyof typeof exteriorReleaseFiles>(Object.entries(exteriorReleaseFiles).map(([key,[url]])=>[url,key as keyof typeof exteriorReleaseFiles]));
  const signal=new AbortController().signal;
  t.mock.method(globalThis,'fetch',(url:string,options:{signal:AbortSignal})=>{
    assert.equal(options.signal,signal);requests.push(url);
    return new Promise<Response>(resolve=>resolvers.push(()=>resolve(new Response(new Uint8Array(read(lookup.get(url)!))))));
  });
  const pending=prefetchExteriorRelease(signal);
  assert.deepEqual(requests,[exteriorReleaseFiles.model[0],exteriorReleaseFiles.ao[0],exteriorReleaseFiles.layout[0]]);
  for(const resolve of resolvers.reverse())resolve();
  const result=await pending;
  for(const [i,key] of ['model','ao','layout'].entries())assert.equal(createHash('sha256').update(new Uint8Array(result[i])).digest('hex'),exteriorReleaseFiles[key as keyof typeof exteriorReleaseFiles][1]);
});
