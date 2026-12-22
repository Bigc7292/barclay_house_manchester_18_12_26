import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {compact,decode,sourceHashes} from './native-lossless-repack.mjs';
const root=process.env.BH_NATIVE_QA_INPUT_DIR;
assert(root,'Set BH_NATIVE_QA_INPUT_DIR with exact two native sources');
const sources={
  v4:['project-side-rear-geometry-v4.glb',17917996,'2251909c80cdd12a722c593aa9edba34d26e95f98b716903a89f44ee9b4ef7ca',118858],
  'v4-entrance-v3':['project-side-rear-geometry-v4-entrance-v3.glb',19098620,'88176d5bef13afab481c900f06700f2eaa0b1cabcfda9f281156ac612d6606df',144290],
};
const sha=b=>createHash('sha256').update(b).digest('hex');
function view(s,i){const v=s.doc.bufferViews[i];return s.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);}
function access(s,i){const {bufferView,...a}=s.doc.accessors[i];return {a,data:sha(view(s,bufferView))};}
function tex(s,i){const t=s.doc.textures[i],{bufferView,...im}=s.doc.images[t.source];return {sampler:s.doc.samplers[t.sampler],im,sha:sha(view(s,bufferView))};}
function material(s,i){
  const m=structuredClone(s.doc.materials[i]),p=m.pbrMetallicRoughness;
  for(const t of [m.normalTexture,m.occlusionTexture,m.emissiveTexture,p.baseColorTexture,p.metallicRoughnessTexture])if(t){t.resolved=tex(s,t.index);delete t.index;}
  return m;
}
for(const [kind,[file,length,digest,triangles]] of Object.entries(sources)){
  const src=fs.readFileSync(path.join(root,file));
  test(kind+' exact lossless repack independently resolves indexed attributes and material bindings',()=>{
    const old=decode(src),{result,report}=compact(src,kind),now=decode(result);
    assert.equal(sha(src),sourceHashes[kind]);assert.equal(result.length,length);assert.equal(sha(result),digest);assert.equal(report.triangles,triangles);
    assert.deepEqual(now.doc.nodes,old.doc.nodes);assert.deepEqual(now.doc.scenes,old.doc.scenes);
    for(const [i,m] of old.doc.meshes.entries())for(const [j,p] of m.primitives.entries()){
      const q=now.doc.meshes[i].primitives[j];
      assert.equal(q.material,p.material);assert.equal(q.mode,p.mode);assert.deepEqual(Object.keys(q.attributes),Object.keys(p.attributes));
      assert.deepEqual(access(old,p.indices),access(now,q.indices));
      for(const attr of Object.keys(p.attributes))assert.deepEqual(access(old,p.attributes[attr]),access(now,q.attributes[attr]));
    }
    for(let i=0;i<old.doc.materials.length;i++)assert.deepEqual(material(old,i),material(now,i));
  });
  test(kind+' rejects wrong input hash and unknown kind',()=>{
    const changed=Buffer.from(src);changed[changed.length-1]^=1;assert.throws(()=>compact(changed,kind),/not exact/);assert.throws(()=>compact(src,'unapproved'),/not exact/);
  });
}
