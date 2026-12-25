'use strict';
const fs=require('node:fs'), crypto=require('node:crypto'), assert=require('node:assert/strict'), zlib=require('node:zlib');
const {performance}=require('node:perf_hooks');
const {MeshoptEncoder,MeshoptDecoder}=require('./package/index.js');
const expected='bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const clone=x=>JSON.parse(JSON.stringify(x));
const ext='EXT_meshopt_compression';
function parseGlb(b) {
  assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
  const n=b.readUInt32LE(12);assert.equal(b.readUInt32LE(16),0x4e4f534a);
  const j=JSON.parse(b.subarray(20,20+n).toString()); const k=b.readUInt32LE(20+n);
  assert.equal(b.readUInt32LE(24+n),0x004e4942);assert.equal(28+n+k,b.length);
  return {j,bin:b.subarray(28+n)};
}
function makeGlb(j,bin) {
  let json=Buffer.from(JSON.stringify(j));if(json.length%4)json=Buffer.concat([json,Buffer.alloc(4-json.length%4,32)]);
  if(bin.length%4)bin=Buffer.concat([bin,Buffer.alloc(4-bin.length%4)]);
  const h=Buffer.alloc(20), t=Buffer.alloc(8);h.writeUInt32LE(0x46546c67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+json.length+bin.length,8);
  h.writeUInt32LE(json.length,12);h.writeUInt32LE(0x4e4f534a,16);t.writeUInt32LE(bin.length,0);t.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([h,json,t,bin]);
}
const original=fs.readFileSync(process.argv[2]||'plain.glb');assert.equal(sha(original),expected);
(async()=>{
 await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);assert(MeshoptDecoder.supported);
 const {j,bin}=parseGlb(original), out=clone(j);assert.equal(j.buffers.length,1);assert.equal(j.extensionsUsed,undefined);
 let pieces=[],len=0,fallback=0;const stats=[];
 function append(b){let pad=(4-len%4)%4;if(pad){pieces.push(Buffer.alloc(pad));len+=pad};const start=len;pieces.push(Buffer.from(b));len+=b.length;return start}
 for(let i=0;i<j.bufferViews.length;i++){
  const v=j.bufferViews[i],o=out.bufferViews[i];assert.equal(v.buffer,0);assert.equal(v.extensions,undefined);
  const raw=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);assert.equal(raw.length,v.byteLength);
  const a=j.accessors.filter(a=>a.bufferView===i);let encoded,mode,stride,count;
  if(v.target===34962||v.target===34963){
   assert.equal(a.length,1);assert.equal(a[0].byteOffset||0,0);assert.equal(a[0].sparse,undefined);
   count=a[0].count;stride=v.byteLength/count;assert(Number.isSafeInteger(stride));
   mode=v.target===34963?'INDICES':'ATTRIBUTES';
   assert((mode==='INDICES'&&(stride===2||stride===4))||(mode==='ATTRIBUTES'&&stride%4===0&&stride<=256));
   encoded=MeshoptEncoder.encodeGltfBuffer(raw,count,stride,mode);
   const decoded=Buffer.alloc(raw.length);MeshoptDecoder.decodeGltfBuffer(decoded,count,stride,encoded,mode,'NONE');
   assert(raw.equals(decoded),'codec roundtrip mismatch view '+i);
  }
  if(encoded&&encoded.length+140<raw.length){
   const byteOffset=append(encoded);fallback+=((4-fallback%4)%4);
   o.buffer=1;o.byteOffset=fallback;fallback+=raw.length;
   o.extensions={[ext]:{buffer:0,byteOffset,byteLength:encoded.length,byteStride:stride,count,mode,filter:'NONE'}};
  }else{o.buffer=0;o.byteOffset=append(raw)}
  stats.push({view:i,kind:v.target===34962?'attribute':v.target===34963?'index':'image or other',raw:raw.length,stored:o.extensions?encoded.length:raw.length,compressed:!!o.extensions,sha256:sha(raw)});
 }
 out.buffers=[{byteLength:len},{byteLength:fallback,extensions:{[ext]:{fallback:true}}}];
 out.extensionsUsed=[ext];out.extensionsRequired=[ext];
 const result=makeGlb(out,Buffer.concat(pieces));
 const parsed=parseGlb(result);
 // Validate final serialized candidate independent of temporary compressed buffers.
 const normalized=clone(parsed.j);normalized.buffers=j.buffers;delete normalized.extensionsUsed;delete normalized.extensionsRequired;
 for(let i=0;i<j.bufferViews.length;i++){
  const ov=j.bufferViews[i],nv=parsed.j.bufferViews[i],e=nv.extensions?.[ext]; const raw=bin.subarray(ov.byteOffset||0,(ov.byteOffset||0)+ov.byteLength);
  let decoded;
  if(e){assert.equal(nv.buffer,1);assert.equal(e.filter,'NONE');assert.equal(e.byteStride*e.count,nv.byteLength);assert.equal(e.buffer,0);decoded=Buffer.alloc(nv.byteLength);
   MeshoptDecoder.decodeGltfBuffer(decoded,e.count,e.byteStride,parsed.bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter);
  } else {assert.equal(nv.buffer,0);decoded=parsed.bin.subarray(nv.byteOffset,nv.byteOffset+nv.byteLength)}
  assert(decoded.equals(raw),'serialized view mismatch '+i);
  normalized.bufferViews[i].buffer=ov.buffer;if(ov.byteOffset===undefined)delete normalized.bufferViews[i].byteOffset;else normalized.bufferViews[i].byteOffset=ov.byteOffset;
  delete normalized.bufferViews[i].extensions;
 }
 assert.deepEqual(normalized,j,'metadata mismatch after normalizing exclusively container/storage fields');
 const times=[];
 for(let run=0;run<21;run++){const start=performance.now();for(const v of parsed.j.bufferViews){const e=v.extensions?.[ext];if(!e)continue;const target=Buffer.alloc(v.byteLength);MeshoptDecoder.decodeGltfBuffer(target,e.count,e.byteStride,parsed.bin.subarray(e.byteOffset,e.byteOffset+e.byteLength),e.mode,e.filter)} times.push(performance.now()-start)}
 const sorted=times.slice(1).sort((a,b)=>a-b);
 const cornices=j.meshes.flatMap((m,i)=>/cornice/i.test(m.name||'')?[{index:i,name:m.name,primitives:m.primitives.map(p=>({attributes:p.attributes,indices:p.indices}))}]:[]);
 const summary={inputSha256:expected,outputSha256:sha(result),inputBytes:original.length,outputBytes:result.length,rawReductionPercent:(1-result.length/original.length)*100,
   gzipBaseline:zlib.gzipSync(original,{level:6}).length,gzipCandidate:zlib.gzipSync(result,{level:6}).length,views:j.bufferViews.length,accessors:j.accessors.length,meshes:j.meshes.length,nodes:j.nodes.length,images:j.images.length,
   compressedViews:stats.filter(v=>v.compressed).length,exactViews:stats.length,exactMetadata:true,corniceMeshes:cornices,geometryInputBytes:stats.filter(v=>v.kind!=='image or other').reduce((s,v)=>s+v.raw,0),
   geometryStoredBytes:stats.filter(v=>v.kind!=='image or other').reduce((s,v)=>s+v.stored,0),decodeFirstMs:times[0],decodeWarmMedianMs:sorted[10],decodeWarmP95Ms:sorted[18],decodeWarmMaxMs:sorted.at(-1),
   node:process.version,platform:process.platform,arch:process.arch,meshoptimizer:'0.25.0',filter:'NONE',indexMode:'INDICES',reference:'https://github.com/zeux/meshoptimizer/tree/v0.25',allViews:stats};
 fs.writeFileSync('plain.lossless-meshopt.glb',result);fs.writeFileSync('meshopt-report.json',JSON.stringify(summary,null,2)+'\n');
 delete summary.allViews;console.log(JSON.stringify(summary,null,2));
})().catch(error=>{console.error(error);process.exitCode=1});
