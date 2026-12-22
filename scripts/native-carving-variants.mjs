import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const sha = b => createHash('sha256').update(b).digest('hex');
export const sources = {
  v4: 'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80',
  'v4-entrance-v3': 'bd1a04a380cb536d9ea13b59387790adb15e200e7a6f58c9524e403051d71e65',
};
const names = ['EntranceLionMask_left','EntranceLionMask_right','HERO_end_RB_cartouche_left','HERO_end_RB_cartouche_right'].sort();
const expectedTriangles = [5584,5584,6864,6864].sort((a,b)=>a-b);
const mat=17;
export const modes = ['A-alias','B-no-normal','AB-alias-no-normal','C-untextured'];

export function decode(b) {
  assert.equal(b.readUInt32LE(0),0x46546c67);
  assert.equal(b.readUInt32LE(4),2);
  assert.equal(b.readUInt32LE(8),b.length);
  const end = 20+b.readUInt32LE(12);
  assert.equal(b.readUInt32LE(16),0x4e4f534a);
  assert.equal(b.readUInt32LE(end+4),0x004e4942);
  assert.equal(b.readUInt32LE(end),b.length-end-8);
  const doc=JSON.parse(b.subarray(20,end));
  const bin=b.subarray(end+8);
  assert.equal(doc.buffers.length,1);
  assert.equal(doc.buffers[0].byteLength,bin.length);
  assert(!doc.extensionsUsed?.length && !doc.extensionsRequired?.length);
  return {doc,bin};
}

function encode(doc,bin) {
  const raw=Buffer.from(JSON.stringify(doc)), meta=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]);
  const h=Buffer.alloc(20),bh=Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67);h.writeUInt32LE(2,4);h.writeUInt32LE(20+meta.length+8+bin.length,8);
  h.writeUInt32LE(meta.length,12);h.writeUInt32LE(0x4e4f534a,16);
  bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([h,meta,bh,bin]);
}
function identify(doc){
  const nodes=[]; const triangles=[]; let primitiveCount=0;
  for (const [mi,mesh] of doc.meshes.entries()) for(const p of mesh.primitives) if(p.material===mat){
    primitiveCount++;
    const attached=doc.nodes.filter(n=>n.mesh===mi);
    assert.equal(attached.length,1,'target primitive must be owned by exactly one named node');
    nodes.push(attached[0].name); triangles.push(doc.accessors[p.indices].count/3);
    assert.deepEqual(Object.keys(p.attributes).sort(),['NORMAL','POSITION','TANGENT','TEXCOORD_0']);
  }
  assert.equal(primitiveCount,4);
  assert.deepEqual(nodes.sort(),names);assert.deepEqual(triangles.sort((a,b)=>a-b),expectedTriangles);
  assert.equal(doc.materials[mat].name,'Portland_stone.002');
  const x=doc.materials[mat], y=doc.materials[0];
  assert.equal(y.name,'Portland_stone.001');
  assert.equal(x.pbrMetallicRoughness.metallicFactor,0);
  assert.deepEqual(x.pbrMetallicRoughness.baseColorFactor,[.945,.96,.98,1]);
  for (const [a,b] of [[x.normalTexture,y.normalTexture],[x.pbrMetallicRoughness.baseColorTexture,y.pbrMetallicRoughness.baseColorTexture],[x.pbrMetallicRoughness.metallicRoughnessTexture,y.pbrMetallicRoughness.metallicRoughnessTexture]]){
    assert.notEqual(a.index,b.index,'expected duplicate object IDs');
    assert.deepEqual(doc.textures[a.index],doc.textures[b.index],'alias must be byte-source identical');
    const ac={...a,index:b.index};assert.deepEqual(ac,b,'identical texture binding options');
  }
  return {nodes,triangles,primitiveCount};
}
const linear = x => x/255 <= .04045 ? x/255/12.92 : Math.pow((x/255+.055)/1.055,2.4);
const calibrated = [207,198,179].map((x,i)=>Number((linear(x)*[.945,.96,.98][i]).toFixed(6)));
// C is diagnostic only: representative median source texel in linear light,
// not a researched paint code; retains original image bytes unreferenced.
export function createVariant(source, mode, sourceKind){
  assert(modes.includes(mode),'unknown variant');
  assert.equal(sha(source),sources[sourceKind],'wrong source GLB');
  const {doc:before,bin}=decode(source);
  const coverage=identify(before);
  const doc=structuredClone(before), target=doc.materials[mat], adjacent=doc.materials[0];
  const p=target.pbrMetallicRoughness, q=adjacent.pbrMetallicRoughness;
  if(mode==='A-alias'||mode==='AB-alias-no-normal'){
    target.normalTexture.index=adjacent.normalTexture.index;
    p.baseColorTexture.index=q.baseColorTexture.index;
    p.metallicRoughnessTexture.index=q.metallicRoughnessTexture.index;
  }
  if(mode==='B-no-normal'||mode==='AB-alias-no-normal'||mode==='C-untextured')delete target.normalTexture;
  if(mode==='C-untextured'){
    delete p.baseColorTexture;delete p.metallicRoughnessTexture;
    p.baseColorFactor=[...calibrated,1];
    p.roughnessFactor=211/255; // median roughness G, preserve source map bytes.
  }
  const result=encode(doc,bin), checked=decode(result);
  assert(checked.bin.equals(bin),'full binary source chunk must be byte-identical');
  assert.deepEqual(checked.doc,doc);
  const unchanged=structuredClone(checked.doc);unchanged.materials[mat]=before.materials[mat];
  assert.deepEqual(unchanged,before,'only material17 JSON may change');
  assert.deepEqual(checked.doc.meshes,before.meshes);
  return {result, report:{sourceKind,mode,sourceSHA256:sha(source),sha256:sha(result),bytes:result.length,binSHA256:sha(bin),binaryExact:true,otherJSONExact:true,...coverage,before:before.materials[mat],after:checked.doc.materials[mat]}};
}
function main() {
  const [kind,src,outDir]=process.argv.slice(2);
  assert(sources[kind]&&src&&outDir,'usage: node native-carving-variants.mjs <v4|v4-entrance-v3> <source.glb> <NEW-output-dir>');
  assert(!fs.existsSync(outDir),'refusing to overwrite output directory');
  const source=fs.readFileSync(src);
  const all=modes.map(mode=>createVariant(source,mode,kind));
  fs.mkdirSync(outDir,{recursive:true});
  const report=all.map(({result,report})=>{
    const file=kind+'-'+report.mode+'.glb';
    fs.writeFileSync(path.join(outDir,file),result,{flag:'wx'});
    return {...report,file};
  });
  fs.writeFileSync(path.join(outDir,'structural-qa.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify(report.map(({mode,sha256,bytes,binaryExact,otherJSONExact})=>({mode,sha256,bytes,binaryExact,otherJSONExact})),null,2));
}
if(process.argv[1] && import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main();
