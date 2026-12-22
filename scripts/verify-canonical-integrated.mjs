import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
// JSON source identity survives Git LF/CRLF conversion only; no semantic reserialization.
const docs={
 'src/three/externalFirstManifest.json':'3148863772f46da489629aa4074091efd8a13308f8a069befae6f9ad4387bf56',
 'docs/canonical-scene-manifest.json':'b4e936558ebaf16390d3b3b5d3af8e03cc4c1a7007af8c818f646845ad735131',
 'docs/canonical-scene-parity-snapshot.json':'fc336d8c28f66b59eec9b6391fd2f473aff7078d3ee82738515c5b0fbecd1006',
 'docs/canonical-scene-lossless-pack-manifest.json':'57a238e069812964c38cffc585bde81578b8fca68d46ab1f092279b6a4626304',
 'src/three/reviewTextureSpeedManifest.json':'0958f6fd0a23c1b8fed140c4af279bbe6190b580ad0eb4675651749b2ba01c42'
};
for(const [file,expected] of Object.entries(docs)){const data=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');assert.equal(hash(data),expected,file);console.log('PASS manifest',file);}
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const canonical=read('docs/canonical-scene-manifest.json'),review=read('src/three/externalFirstManifest.json'),seed=read('src/three/reviewTextureSpeedManifest.json'),pack=read('docs/canonical-scene-lossless-pack-manifest.json');
const native='hybrid/canonical-review/native-scene-packed.glb',nativeSha='ee7dd4eac0f87da8281a371f3a41f087b022b646e499971b9e3d14960dec393f';
assert.equal(pack.native.sha256,nativeSha);assert.equal(pack.native.bytes,22072228);assert.equal(pack.geometrySnapshotExact,true);
assert.equal(pack.canonical.sha256,'56aee66a7e8bf4ced035b88e3e6e819a24117f760ce941f8b72a1e85768a0da7');assert.equal(Object.keys(canonical.protected).length,5);
const base=process.argv[2]||'public';
function verify(name,expected,length){const file=name.replace(/^\//,'');const b=fs.readFileSync(`${base}/${file}`);assert.equal(hash(b),expected,file);if(length!==undefined)assert.equal(b.length,length,file);console.log('PASS',file,b.length);return b;}
for(const [file,expected] of Object.entries(canonical.protected))verify(file,expected);
assert.equal(review.add.length,6);for(const item of [...(review.retainedOverlay?[review.retainedOverlay]:[]),...review.add])verify(item.url,item.sha256,item.bytes);
assert.equal(seed.assets.length,3);for(const item of seed.assets){assert.deepEqual(review.add.find(a=>a.url===item.original.url),item.original);verify(item.derivative.url,item.derivative.sha256,item.derivative.bytes);}
const b=verify(native,nativeSha,22072228);assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);assert.ok(b.readUInt32LE(12)+28<=196608);const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());assert.ok(!doc.extensionsUsed?.length&&!doc.extensionsRequired?.length);assert.ok(![...doc.buffers,...doc.images].some(x=>x.uri));
verify('startup/barclay-canonical-front.webp','9e6ff9c905d2a454f5144677b3d5cd202b2efd2d1f4691947096c8a5acba6711');
verify('startup/barclay-v4-front.webp','5a302f4e20a75ba91008e006bf340b18d586f345d7c179aafe665ddb8573dcb5');
