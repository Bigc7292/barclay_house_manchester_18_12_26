import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {combine,locks,EAST_SHA} from './native-east-ab-lossless.mjs';
import {compact,decode,sourceHashes} from './native-combined-lossless-core.mjs';
const root=process.env.BH_COMBINED_QA_PUBLIC_DIR;
assert(root,'BH_COMBINED_QA_PUBLIC_DIR must hold exact input public directory');
const base=fs.readFileSync(path.join(root,'hybrid/project-side-rear-geometry-v4.glb')), east=fs.readFileSync(path.join(root,'hybrid/native-east-windows-review.glb'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const parsed=decode(east);
function tamper(mutator){
 const d=structuredClone(parsed.doc);mutator(d);
 const j=Buffer.from(JSON.stringify(d,(_,v)=>Object.is(v,-0)?JSON.rawJSON('-0'):v)),meta=Buffer.concat([j,Buffer.alloc((4-j.length%4)%4,32)]),h=Buffer.from(east.subarray(0,20)),bh=Buffer.alloc(8);
 h.writeUInt32LE(20+meta.length+8+parsed.bin.length,8);h.writeUInt32LE(meta.length,12);bh.writeUInt32LE(parsed.bin.length,0);bh.writeUInt32LE(0x004e4942,4);
 return Buffer.concat([h,meta,bh,parsed.bin]);
}
let verified;
test('combined exact frozen source + signed-zero AB + packed candidate snapshot',()=>{
 verified=combine(base,east);const {stage,result,proof}=verified;
 assert.equal(sha(base),locks['hybrid/project-side-rear-geometry-v4.glb']);assert.equal(sha(east),EAST_SHA);
 assert.equal(sha(stage),sourceHashes['east-ab']);assert.equal(stage.length,20482332);
 assert.equal(sha(result),'a0b3dda10cbd9c6175358a56c8f2d3679c261f40352efc955045a3253101e15c');assert.equal(result.length,18154576);
 assert.equal(proof.exactResolvedAccessorRefs,338);assert.equal(proof.resolvedAccessorSnapshot.length,338);assert.equal(proof.exactResolvedMaterialSlots,44);
 assert.equal(proof.eastProof.registration.length,20);assert.equal(proof.eastProof.stats.total,121226);assert.equal(proof.eastProof.stats.newEast,2372);assert.equal(proof.eastProof.stats.eastCollapsed,0);
 assert.deepEqual(proof.eastProof.stats.degenerateFaces,Array.from({length:12},(_,ordinal)=>({mesh:6,primitive:0,name:'HERO_glazing_bar.011',ordinal})));
 assert.deepEqual(proof.eastProof.stats.degenerateFaces,proof.eastProof.original.degenerateFaces);
 const stageDoc=decode(stage),finalDoc=decode(result);
 assert(stageDoc.bin.equals(parsed.bin));
 const reverted=structuredClone(stageDoc.doc);reverted.materials[17]=parsed.doc.materials[17];assert.deepEqual(reverted,parsed.doc);
 for(const r of proof.resolvedAccessorSnapshot){
  const acc=finalDoc.doc.accessors[r.packedAccessor],v=finalDoc.doc.bufferViews[acc.bufferView],meta=structuredClone(acc);delete meta.bufferView;
  assert.deepEqual(meta,r.metadata);assert.equal(sha(finalDoc.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)),r.sha256);
 }
 assert(proof.resolvedAccessorSnapshot.some(x=>[...x.metadata.min??[],...x.metadata.max??[]].some(v=>Object.is(v,-0))),'signed-zero metadata must survive');
});
test('incorrect original V4 bytes rejected before output',()=>{const b=Buffer.from(base);b[b.length-1]^=1;assert.throws(()=>combine(b,east),/bad v4 source/);});
test('tampered east geometry index pointer rejected before output',()=>{assert.throws(()=>combine(base,tamper(d=>{d.meshes[25].primitives[0].indices=0})),/bad east candidate source/);});
test('tampered duplicate texture object alias rejected before output',()=>{assert.throws(()=>combine(base,tamper(d=>{d.textures[23].source=0})),/bad east candidate source/);});
test('wrong carving primitive receives material17 rejected before output',()=>{assert.throws(()=>combine(base,tamper(d=>{d.meshes[0].primitives[0].material=17})),/bad east candidate source/);});
test('repacker accepts only exact stage hash, rejects unpatched east or altered AB stage',()=>{
 assert.throws(()=>compact(east,'east-ab'),/not exact approved/);
 const wrong=Buffer.from(verified.stage);wrong[wrong.length-1]^=1;assert.throws(()=>compact(wrong,'east-ab'),/not exact approved/);
});
