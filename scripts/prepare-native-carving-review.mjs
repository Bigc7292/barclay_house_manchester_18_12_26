import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createVariant,modes} from './native-carving-variants.mjs';

// Baseline v4 only: opt-in diagnostic; no V3 or held reconstruction assets.
const expected={
 'A-alias':'a8d72bfbcf65f1a3e6426479f4d6362b729b8a970b75474c2b723c7ae1e9b202',
 'B-no-normal':'328308a2785d8e0b4ca983c6b416f5842c31e9802e6c46e076030f352e6e0272',
 'AB-alias-no-normal':'e8afb5c64ce036c2329dc441376f836ac1d7a696f94a541e6389e16399e72372',
 'C-untextured':'6f890551b71577f72637569beb133795290b47d15fc6754ec396f46794cdf07d'
};
const source=fs.readFileSync('public/hybrid/project-side-rear-geometry-v4.glb');
const dir='public/hybrid/native-carving-review';
const all=modes.map(mode=>{
 const {result,report}=createVariant(source,mode,'v4');
 assert.equal(report.sha256,expected[mode]);
 const file=path.join(dir,'v4-'+mode+'.glb');
 if(fs.existsSync(file))assert(fs.readFileSync(file).equals(result),'Existing diagnostic differs; preserve file and review manually: '+file);
 return {result,file,report};
});
fs.mkdirSync(dir,{recursive:true});
for(const {result,file,report} of all){
 if(!fs.existsSync(file))fs.writeFileSync(file,result,{flag:'wx'});
 assert.equal(createHash('sha256').update(fs.readFileSync(file)).digest('hex'),report.sha256);
 console.log('Native four carving diagnostic',report.mode,report.sha256,report.bytes);
}
