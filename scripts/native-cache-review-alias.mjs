import fs from 'node:fs';
import crypto from 'node:crypto';

// Exactly one additional generated URL, identical bytes, not a second model
// composition. No binary committed, no source or original output modification.
const source='public/hybrid/canonical-review/native-scene-v3-approved-side-rear-de38ef62b3d2.glb';
const alias='public/hybrid/canonical-review/native-scene-v3-approved-side-rear-cache-review-de38ef62b3d2.glb';
const expected='de38ef62b3d23a52389722be90d3f02f4a9fd341e74a8d01a5f3fd56906c4f26',expectedRange='c667d62930f2dfbf01fecc3288845a816b9f5edf18eb2143714587f272c677e7';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
const b=fs.readFileSync(source);
if(b.length!==34290216||digest(b)!==expected||digest(b.subarray(0,425984))!==expectedRange)throw Error('Immutable native cache alias source changed');
fs.writeFileSync(alias,b);
console.log(alias,b.length,expected,'exact same bytes; range',expectedRange);
