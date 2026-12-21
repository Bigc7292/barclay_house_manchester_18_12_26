import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {appendEscape,buildEscape,escapeName,sillBands} from './west-escape.mjs';

function parse(file) {
  const end=20+file.readUInt32LE(12);
  return {doc:JSON.parse(file.subarray(20,end)),bin:file.subarray(end+8)};
}
test('west escape appends core glTF only and preserves all original geometry, nodes and materials',()=>{
  const source=readFileSync('public/barclay-heritage.glb');
  const out=appendEscape(source), old=parse(source), next=parse(out);
  assert.deepEqual(appendEscape(source),out,'deterministic');
  assert.equal(out.readUInt32LE(8),out.length);
  assert.ok(next.bin.subarray(0,old.bin.length).equals(old.bin));
  const n=next.doc.nodes.at(-1), mesh=next.doc.meshes[n.mesh];
  assert.equal(n.name,escapeName);
  assert.equal(n.extras.barclayVisibility,'authored');
  assert.ok(mesh.primitives[0].attributes.COLOR_0!==undefined);
  assert.deepEqual(next.doc.extensionsUsed,old.doc.extensionsUsed);
  const bounds=next.doc.accessors[mesh.primitives[0].attributes.POSITION];
  assert.ok(bounds.max[0]<-23 && bounds.min[0]>-26);
  assert.ok(bounds.min[2]>-9 && bounds.max[2]<-4);
  assert.ok(bounds.min[1]>5.8 && bounds.max[1]<18.1);
  for(const key of ['meshes','nodes','materials','accessors','bufferViews']){
    assert.deepEqual(next.doc[key].slice(0,old.doc[key].length),old.doc[key]);
  }
  assert.deepEqual(next.doc.scenes[0].nodes.slice(0,-1), old.doc.scenes[0].nodes);
  assert.throws(()=>appendEscape(out),/Already has/);
});

test('the visual stair stays between existing west sill bands and mesh has valid core indices',()=>{
  const g=buildEscape();
  assert.deepEqual(sillBands,[6.56,10.49,13.78,17.10]);
  assert.equal(g.positions.length,g.normals.length);
  assert.equal(g.positions.length,g.colors.length);
  assert.equal(g.positions.length%3,0);
  assert.equal(g.indices.length%3,0);
  assert.ok(g.positions.every(Number.isFinite));
  assert.ok(g.normals.every(Number.isFinite));
  assert.ok(g.indices.every(i=>Number.isInteger(i)&&i>=0&&i<g.positions.length/3));
  assert.ok(g.colors.every(v=>v>=0&&v<=1));
});
