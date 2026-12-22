import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import test from 'node:test';
// This test targets the locked side/rear baseline; entrance derivative has its own parity test.
const nativeProjectAsset = '/hybrid/project-side-rear-geometry-v4.glb';

const parse=(p:string)=>{
 const b=readFileSync(p),end=20+b.readUInt32LE(12);return {doc:JSON.parse(b.subarray(20,end).toString()),bin:b.subarray(end+8),hash:createHash('sha256').update(b).digest('hex')};
};
test('geometry gate appends independent side/rear details after the exact weathered source',()=>{
  const current=parse('public'+nativeProjectAsset),baseline=parse('public/hybrid/project-weathered-all-v3.glb'),overlay=parse('public/hybrid/side-rear-geometry-overlay.glb');
  assert.equal(current.hash,'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80');
  assert.equal(overlay.hash,'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806');
  assert.equal(baseline.hash,'3647dc3765715bdf90d41fe475f7e1233f2f9efebab3cdd2a4896479c1e0c0e1');
  assert.ok(current.bin.subarray(0,baseline.bin.length).equals(baseline.bin),'all weathered source bytes intact');
  for(const k of ['nodes','meshes','accessors','bufferViews','materials','images','textures','samplers']){
    assert.deepEqual(current.doc[k].slice(0,baseline.doc[k].length),baseline.doc[k],k);
  }
  assert.deepEqual(current.doc.scenes[0].nodes.slice(0,baseline.doc.scenes[0].nodes.length),baseline.doc.scenes[0].nodes);
  const names=overlay.doc.nodes.map((n:{name:string})=>n.name);
  assert.deepEqual(names,['Side/rear painted reveal','Side/rear industrial frame bars','Side/rear projecting sills','West dressed limestone return trim','BarclayWestFireEscape']);
  assert.deepEqual(current.doc.nodes.slice(baseline.doc.nodes.length).map((n:{name:string})=>n.name),names);
  assert.equal(current.doc.meshes.length,baseline.doc.meshes.length+5);
  assert.deepEqual(current.bin.subarray(baseline.bin.length),overlay.bin,'native appended geometry identical to standalone overlay');
});
