import assert from 'node:assert/strict';
import fs from 'node:fs';
import {transformSync} from 'esbuild';
import {rightsTransform,canFetch,HOLD} from './g13-rights-policy.mjs';
for(const p of ['src/three/barclayAssetLoader.ts','src/three/buildLowerGfScene.ts']) {
 const source=fs.readFileSync(p,'utf8');
 const transformed=rightsTransform(source,'/'+p);
 assert.ok(transformed!==source);
 transformSync(transformed,{loader:'ts'});
 assert.throws(()=>rightsTransform('', '/'+p),/Capture source changed/);
}
for(const p of ['models/a.glb','tex/oak_n.jpg','tex/teddy_d_m.jpg','assets/unknown.png','a.gltf','a.JPG','foo/tex/x','%74ex/x','x.hdr']) assert.equal(canFetch('http://127.0.0.1:5399/'+p,5399),false,p);
for(const p of ['http://localhost:5399/app.js','https://example.com/a.js','http://127.0.0.1:5400/app.js']) assert.equal(canFetch(p,5399),false,p);
for(const p of ['', 'src/components/ThreeLowerGfViewer.tsx','@vite/client','node_modules/.vite/deps/three.js']) assert.equal(canFetch('http://127.0.0.1:5399/'+p,5399),true,p);
assert.match(HOLD,/architect-derived/);
console.log('PASS: strict marker transforms parse; deny URL policy; rights gate');
