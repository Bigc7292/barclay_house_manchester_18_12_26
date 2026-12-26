import test from 'node:test';import assert from 'node:assert/strict';import {sha256,validatePartManifest,fetchExactAsset} from './asset-parts.mjs';
let raw=Uint8Array.from({length:51},(_,i)=>i).buffer;const p1=raw.slice(0,24),p2=raw.slice(24);const m={bytes:51,sha256:await sha256(raw),parts:[{file:'scene.part01.bin',bytes:24,sha256:await sha256(p1)},{file:'scene.part02.bin',bytes:27,sha256:await sha256(p2)}]};const fetcher=async u=>new Response(u.endsWith('01.bin')?p1:p2);
test('exact ordinary parts reconstruct untouched source',async()=>assert.deepEqual(await fetchExactAsset(m,fetcher),raw));
test('whole legacy source unchanged',async()=>assert.deepEqual(await fetchExactAsset({bytes:51,sha256:m.sha256},async()=>new Response(raw)),raw));
test('incorrect part checksum rejected',async()=>assert.rejects(fetchExactAsset(m,async()=>new Response(p1)),/identity mismatch/));
test('whole checksum cannot be replaced by valid parts',async()=>assert.rejects(fetchExactAsset({...m,sha256:'0'.repeat(64)},fetcher),/Whole asset identity mismatch/));
test('path traversal, duplicate, order, wrong total, excessive size rejected',()=>{for(const bad of [{...m,parts:[{...m.parts[0],file:'../private.bin'},m.parts[1]]},{...m,parts:[m.parts[0],m.parts[0]]},{...m,parts:m.parts.toReversed()},{...m,bytes:52},{...m,parts:[{...m.parts[0],bytes:8000001},m.parts[1]]}])assert.throws(()=>validatePartManifest(bad))});
test('HTTP failed part stops',async()=>assert.rejects(fetchExactAsset(m,async()=>new Response(null,{status:404})),/unavailable/));
