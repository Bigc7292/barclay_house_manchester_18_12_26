import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createVariant,decode,modes } from './native-carving-variants.mjs';

const root=process.env.BH_CARVING_QA_INPUT_DIR;
assert(root,'Set BH_CARVING_QA_INPUT_DIR to a directory with exact V4/V3 source GLBs');
const inputs={
 v4:'project-side-rear-geometry-v4.glb',
 'v4-entrance-v3':'project-side-rear-geometry-v4-entrance-v3.glb',
};
const digests={
 v4:['a8d72bfbcf65f1a3e6426479f4d6362b729b8a970b75474c2b723c7ae1e9b202','328308a2785d8e0b4ca983c6b416f5842c31e9802e6c46e076030f352e6e0272','e8afb5c64ce036c2329dc441376f836ac1d7a696f94a541e6389e16399e72372','6f890551b71577f72637569beb133795290b47d15fc6754ec396f46794cdf07d'],
 'v4-entrance-v3':['86b1dfeba3324756f25ecc9582dc9730eda7e6d0fae3ac92462b64f437156e3f','1437688833b5a303df172014cca8c0e12da4ee43420b5b45b405aafe7feb3656','372484a6fb5f6a563d9bdf4421a6b82bdbe776a11dd4a11a19f002bfe6a8e840','2190c81c8464016946a31503b59b154262784e0e8127870bb7a569c099468504'],
};
const sha=b=>createHash('sha256').update(b).digest('hex');

for(const [kind,filename] of Object.entries(inputs)){
 const source=fs.readFileSync(path.join(root,filename));
 const before=decode(source);
 for(const [i,mode] of modes.entries())test(kind+' '+mode+' only material17 metadata; exact deterministic output',()=>{
   const {result,report}=createVariant(source,mode,kind),actual=decode(result);
   assert.equal(sha(result),digests[kind][i]);assert.equal(report.primitiveCount,4);
   assert(actual.bin.equals(before.bin));
   const target=actual.doc.materials[17],old=before.doc.materials[17];
   const expected=structuredClone(old),p=expected.pbrMetallicRoughness;
   if(mode.startsWith('A')){expected.normalTexture.index=0;p.baseColorTexture.index=1;p.metallicRoughnessTexture.index=2;}
   if(mode!=='A-alias')delete expected.normalTexture;
   if(mode==='C-untextured'){
      delete p.baseColorTexture; delete p.metallicRoughnessTexture;
      assert(target.pbrMetallicRoughness.baseColorFactor.slice(0,3).every(x=>x>.4&&x<.65));
      p.baseColorFactor=target.pbrMetallicRoughness.baseColorFactor;
      p.roughnessFactor=211/255;
   }
   assert.deepEqual(target,expected);
   actual.doc.materials[17]=old;
   assert.deepEqual(actual.doc,before.doc);
 });
 test(kind+' rejects a changed source or unknown mode',()=>{
   const changed=Buffer.from(source);changed[changed.length-1]^=1;
   assert.throws(()=>createVariant(changed,'A-alias',kind),/wrong source GLB/);
   assert.throws(()=>createVariant(source,'unknown',kind),/unknown variant/);
 });
}
