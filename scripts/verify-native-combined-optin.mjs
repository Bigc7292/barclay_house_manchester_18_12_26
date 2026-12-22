import fs from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { locks } from './native-east-ab-lossless.mjs';
const candidate='hybrid/native-combined-review/east-ab-lossless.glb';
const hash='a0b3dda10cbd9c6175358a56c8f2d3679c261f40352efc955045a3253101e15c';
for(const [file,expected] of Object.entries({...locks,[candidate]:hash})){
 const data=fs.readFileSync(`public/${file}`);
 assert.equal(createHash('sha256').update(data).digest('hex'),expected,file);
 if(file===candidate)assert.equal(data.length,18154576);
 console.log(`PASS ${file} ${data.length}`);
}
