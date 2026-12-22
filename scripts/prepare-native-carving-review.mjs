import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createVariant} from './native-carving-variants.mjs';

// Limited approved baseline v4 AB only. No A, B, C, or V3 output.
const expected='e8afb5c64ce036c2329dc441376f836ac1d7a696f94a541e6389e16399e72372';
const source=fs.readFileSync('public/hybrid/project-side-rear-geometry-v4.glb');
const dir='public/hybrid/native-carving-review',file=path.join(dir,'v4-AB-alias-no-normal.glb');
const {result,report}=createVariant(source,'AB-alias-no-normal','v4');
assert.equal(report.sha256,expected);
if(fs.existsSync(dir)){
 assert(fs.readdirSync(dir).every(name=>name==='v4-AB-alias-no-normal.glb'),'Unexpected variant file in diagnostic output; preserve and use fresh build directory');
}
if(fs.existsSync(file))assert(fs.readFileSync(file).equals(result),'Existing diagnostic differs; preserve and use fresh build directory');
fs.mkdirSync(dir,{recursive:true});
if(!fs.existsSync(file))fs.writeFileSync(file,result,{flag:'wx'});
assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),expected);
console.log('Native four carving AB-only diagnostic',report.sha256,report.bytes);
