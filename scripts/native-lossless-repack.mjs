// Lossless core-glTF repack of exact approved native source; no renderer or source edits.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
const sha=b=>createHash('sha256').update(b).digest('hex');
export const sourceHashes={v4:'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80','v4-entrance-v3':'bd1a04a380cb536d9ea13b59387790adb15e200e7a6f58c9524e403051d71e65'};
const expectedKeys=['asset','scene','scenes','nodes','materials','meshes','textures','images','accessors','bufferViews','samplers','buffers'].sort();
function strictKeys(o,keys){for(const k of Object.keys(o))assert(keys.includes(k),'unsupported key: '+k);}
export function decode(b){
  assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
  const end=20+b.readUInt32LE(12);assert.equal(b.readUInt32LE(16),0x4e4f534a);
  assert.equal(b.readUInt32LE(end+4),0x004e4942);assert.equal(b.readUInt32LE(end),b.length-end-8);
  const doc=JSON.parse(b.subarray(20,end));const bin=b.subarray(end+8);
  assert.deepEqual(Object.keys(doc).sort(),expectedKeys);
  assert.equal(doc.buffers.length,1);assert.equal(doc.buffers[0].byteLength,bin.length);assert(!doc.buffers[0].uri);
  return {doc,bin,jsonBytes:end-20};
}
function encode(doc,bin){
  const raw=Buffer.from(JSON.stringify(doc)), meta=Buffer.concat([raw,Buffer.alloc((4-raw.length%4)%4,32)]),h=Buffer.alloc(20),bh=Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67);h.writeUInt32LE(2,4);h.writeUInt32LE(20+meta.length+8+bin.length,8);h.writeUInt32LE(meta.length,12);h.writeUInt32LE(0x4e4f534a,16);
  bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([h,meta,bh,bin]);
}
function select(arr,indices){return [...indices].sort((a,b)=>a-b).map(i=>{assert(Number.isInteger(i)&&i>=0&&i<arr.length,'bad reference');return i;});}
function indexMap(indices){return new Map(indices.map((old,i)=>[old,i]));}
function textureRefs(doc,visit){
  for(const m of doc.materials){
    strictKeys(m,['name','pbrMetallicRoughness','doubleSided','emissiveFactor','normalTexture','extras','emissiveTexture','occlusionTexture','alphaMode','alphaCutoff']);
    const p=m.pbrMetallicRoughness??{};
    strictKeys(p,['baseColorFactor','metallicFactor','roughnessFactor','baseColorTexture','metallicRoughnessTexture']);
    for(const t of [m.normalTexture,m.occlusionTexture,m.emissiveTexture,p.baseColorTexture,p.metallicRoughnessTexture])if(t){
      strictKeys(t,['index','texCoord','scale','strength']); visit(t);
    }
  }
}
function accessorRefs(doc,visit){
  for(const mesh of doc.meshes){
    strictKeys(mesh,['name','primitives']);
    for(const p of mesh.primitives){
      strictKeys(p,['attributes','indices','material','mode']);
      assert(Number.isInteger(p.indices)&&Number.isInteger(p.material));
      visit(p,'indices');for(const name of Object.keys(p.attributes))visit(p.attributes,name);
    }
  }
}
function slice(view,bin){
  strictKeys(view,['buffer','byteLength','byteOffset','target','byteStride','name']);
  assert.equal(view.buffer,0);assert(Number.isInteger(view.byteOffset)&&view.byteOffset>=0&&Number.isInteger(view.byteLength)&&view.byteLength>0);
  assert(view.byteOffset+view.byteLength<=bin.length);
  return bin.subarray(view.byteOffset,view.byteOffset+view.byteLength);
}
const stripOffset=v=>{const r={...v};delete r.byteOffset;return r;};
export function compact(source,kind){
  assert.equal(sha(source),sourceHashes[kind],'not exact approved native source');
  const start=performance.now(),before=decode(source),base=before.doc,doc=structuredClone(base);
  // Preserve all materials unchanged apart from mechanical index remaps; in particular,
  // no carving fix or texture-alias consolidation is included in this task.
  const usedT=new Set(),usedA=new Set();textureRefs(base,t=>usedT.add(t.index));accessorRefs(base,(o,k)=>usedA.add(o[k]));
  const ts=select(base.textures,usedT),as=select(base.accessors,usedA),usedI=new Set(),usedV=new Set();
  for(const t of ts){const tex=base.textures[t];strictKeys(tex,['source','sampler','name']);assert(Number.isInteger(tex.sampler)&&tex.sampler<base.samplers.length);usedI.add(tex.source);}
  const is=select(base.images,usedI);
  for(const i of is){const im=base.images[i];strictKeys(im,['bufferView','mimeType','name']);assert(['image/png','image/jpeg'].includes(im.mimeType));usedV.add(im.bufferView);}
  for(const i of as){const a=base.accessors[i];strictKeys(a,['bufferView','byteOffset','componentType','count','type','max','min','normalized','name']);usedV.add(a.bufferView);}
  const vs=select(base.bufferViews,usedV),tm=indexMap(ts),am=indexMap(as),im=indexMap(is),vm=indexMap(vs);
  textureRefs(doc,t=>t.index=tm.get(t.index));accessorRefs(doc,(o,k)=>o[k]=am.get(o[k]));
  doc.textures=ts.map(i=>({...base.textures[i],source:im.get(base.textures[i].source)}));
  doc.images=is.map(i=>({...base.images[i],bufferView:vm.get(base.images[i].bufferView)}));
  doc.accessors=as.map(i=>({...base.accessors[i],bufferView:vm.get(base.accessors[i].bufferView)}));
  let offset=0;const blocks=[];
  doc.bufferViews=vs.map(i=>{
    const v=base.bufferViews[i],raw=slice(v,before.bin),padding=Buffer.alloc((4-raw.length%4)%4);
    assert.equal(offset%4,0);const result={...v,byteOffset:offset};
    blocks.push(raw,padding);offset+=raw.length+padding.length;return result;
  });
  const bin=Buffer.concat(blocks);doc.buffers[0].byteLength=bin.length;
  const result=encode(doc,bin),after=decode(result);
  assert.deepEqual(after.doc,doc);
  // Exact data and full descriptor parity of every retained view independently.
  for(const [i,old] of vs.entries()){
    const a=base.bufferViews[old],b=after.doc.bufferViews[i];assert.deepEqual(stripOffset(b),stripOffset(a));
    assert(slice(a,before.bin).equals(slice(b,after.bin)),'used accessor/image bytes changed '+old);
  }
  // Invert every remapped link and compare all retained descriptors, then rebuild
  // pruned tables from the original and verify other top-level structure unchanged.
  const rev=structuredClone(after.doc);
  textureRefs(rev,t=>t.index=ts[t.index]);accessorRefs(rev,(o,k)=>o[k]=as[o[k]]);
  for(const [i,t] of rev.textures.entries())assert.deepEqual({...t,source:is[t.source]},base.textures[ts[i]]);
  for(const [i,x] of rev.images.entries())assert.deepEqual({...x,bufferView:vs[x.bufferView]},base.images[is[i]]);
  for(const [i,x] of rev.accessors.entries())assert.deepEqual({...x,bufferView:vs[x.bufferView]},base.accessors[as[i]]);
  for(const k of ['textures','images','accessors','bufferViews','buffers'])rev[k]=base[k];
  assert.deepEqual(rev,base,'non-remapped metadata changed');
  const countTris=d=>d.meshes.reduce((n,m)=>n+m.primitives.reduce((s,p)=>s+(p.mode===undefined||p.mode===4?d.accessors[p.indices].count/3:0),0),0);
  assert.equal(countTris(base),countTris(doc));
  const report={sourceKind:kind,sourceSHA256:sha(source),sha256:sha(result),sourceBytes:source.length,bytes:result.length,savedBytes:source.length-result.length,
    sourceJsonBytes:before.jsonBytes,jsonBytes:after.jsonBytes,sourceBinBytes:before.bin.length,binBytes:after.bin.length,triangles:countTris(base),
    nodes:base.nodes.length,meshes:base.meshes.length,materials:base.materials.length,sourceTextures:base.textures.length,textures:ts.length,sourceImages:base.images.length,images:is.length,
    sourceAccessors:base.accessors.length,accessors:as.length,sourceBufferViews:base.bufferViews.length,bufferViews:vs.length,
    keptViewBytesExact:true,remapReversible:true,allMaterialsPreserved:true,noCompressionExtensions:true,computeMs:performance.now()-start,
    removedImageNames:base.images.filter((_,i)=>!usedI.has(i)).map(x=>x.name),oldToNew:{textures:ts,images:is,accessors:as,bufferViews:vs}};
  return {result,report};
}
function main(){
  const [kind,file,out]=process.argv.slice(2);assert(sourceHashes[kind]&&file&&out,'usage: node native-lossless-repack.mjs <v4|v4-entrance-v3> <source.glb> <new-output.glb>');
  assert(!fs.existsSync(out)&&!fs.existsSync(out+'.json'),'refusing overwrite');
  const source=fs.readFileSync(file),{result,report}=compact(source,kind);
  report.localGzip1SourceBytes=gzipSync(source,{level:1}).length;
  report.localGzip1Bytes=gzipSync(result,{level:1}).length;
  report.localGzip6SourceBytes=gzipSync(source,{level:6}).length;
  report.localGzip6Bytes=gzipSync(result,{level:6}).length;
  report.note='Local gzip sizes are illustrative only; actual served transfer depends on headers/network.';
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,result,{flag:'wx'});fs.writeFileSync(out+'.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
  const {oldToNew,...short}=report;console.log(JSON.stringify(short,null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main();
