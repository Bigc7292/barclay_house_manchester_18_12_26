import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {appendLintelReview} from './generate-lintel-review.mjs';
const parse=file=>{
  const jend=20+file.readUInt32LE(12);
  return {doc:JSON.parse(file.toString('utf8',20,jend)),bin:file.subarray(jend+8)};
};
const source='public/hybrid/heritage-depth.glb';
const review='public/hybrid/heritage-lintel.glb';

test('the original BARCLAY HOUSE glyph mesh moves below the transom without changing any geometry or material bytes',()=>{
  const a=fs.readFileSync(source),b=fs.readFileSync(review);
  const original=parse(a), model=parse(b);
  assert.deepEqual(appendLintelReview(a),b);
  assert.equal(b.readUInt32LE(8),b.length);
  assert.ok(model.bin.equals(original.bin),'all original glyph/geometry/material texture bytes must match');
  const glyph=model.doc.nodes.find(n=>n.name==='HERO_entrance_lettering');
  const panel=model.doc.nodes.find(n=>n.name==='HERO_entrance_sign');
  const oldGlyph=original.doc.nodes.find(n=>n.name===glyph.name);
  const oldPanel=original.doc.nodes.find(n=>n.name===panel.name);
  assert.equal(glyph.mesh,oldGlyph.mesh);
  assert.equal(panel.mesh,oldPanel.mesh,'keep existing mesh traversal order');
  assert.ok(panel.scale.every(v=>v===.001));
  const aabb=model.doc.accessors[model.doc.meshes[glyph.mesh].primitives[0].attributes.POSITION];
  const bottom=glyph.translation[1]-glyph.scale[1]*aabb.max[2];
  const top=glyph.translation[1]-glyph.scale[1]*aabb.min[2];
  assert.ok(bottom>3.4&&top<3.7);
  Object.assign(glyph,oldGlyph);
  delete panel.scale;Object.assign(panel,oldPanel);
  assert.deepEqual(model.doc,original.doc,'only the two sign transforms may change');
});

test('the rebaked AO sidecar is exactly one exterior entry with no apartment rows',()=>{
  const index=JSON.parse(fs.readFileSync('src/three/visibility.json'));
  const path='/hybrid/heritage-depth.glb', row=index[path];
  const base=fs.readFileSync('public/finish/visibility.bin');
  const candidate=fs.readFileSync('public/hybrid/heritage-lintel-visibility.bin');
  assert.equal(candidate.length,row.counts.reduce((sum,n)=>sum+n,0));
  assert.ok(candidate.length<base.length);
  assert.ok(!candidate.equals(base.subarray(row.offset,row.offset+candidate.length)),
    'candidate should have freshly baked lighting instead of copied entrance AO');
});
