import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const root='public/models/barclay-house/lighting-art-decor/polyhaven/brass_candleholders';
const source=fs.readFileSync(path.join(root,'brass_candleholders_1k.gltf'));
const bin=fs.readFileSync(path.join(root,'brass_candleholders.bin'));
const sha=x=>createHash('sha256').update(x).digest('hex');
assert.equal(sha(source),'61356ab87d49a0faf74809d7af2cc03cb9fd876e2ffb2449d3a2deccaf9c3a0f');
assert.equal(sha(bin),'a2f406ea19e6e606ba6b618958cb496b2c18a41fa580409512afd6e644878d51');
const original=JSON.parse(source);
const count=a=>a.type==='VEC3'?3:a.type==='VEC2'?2:1;
const array=i=>{
 const a=original.accessors[i],v=original.bufferViews[a.bufferView],start=(v.byteOffset??0)+(a.byteOffset??0);
 const source=bin.subarray(start,start+a.count*count(a)*(a.componentType===5123?2:4));
 return a.componentType===5123?Uint16Array.from(new Uint16Array(source.buffer,source.byteOffset,a.count*count(a))):
 Float32Array.from(new Float32Array(source.buffer,source.byteOffset,a.count*count(a)));
};
const mode=process.argv[2];
assert(['lossless','lod'].includes(mode));
const out=path.resolve(process.argv[3]);
const doc=structuredClone(original);
const pieces=[], rawGroups=[];
let offset=0, decodedOffset=0,totalOld=0,totalNew=0;
for(const [mesh,m] of doc.meshes.entries()){
 for(const [prim,p] of m.primitives.entries()){
  const ai=original.meshes[mesh].primitives[prim];
  const pos=array(ai.attributes.POSITION),normal=array(ai.attributes.NORMAL),uv=array(ai.attributes.TEXCOORD_0),inds=Uint32Array.from(array(ai.indices));
  let selected=inds,err=0;
  if(mode==='lod'&&inds.length>6000){
   const packed=new Float32Array(pos.length/3*5);
   for(let i=0;i<pos.length/3;i++){packed.set(normal.subarray(i*3,i*3+3),i*5);packed.set(uv.subarray(i*2,i*2+2),i*5+3);}
   const [ix,error]=MeshoptSimplifier.simplifyWithAttributes(inds,pos,3,packed,5,[.24,.24,.24,.40,.40],null, Math.floor(inds.length/6)*3,.00065,['LockBorder','ErrorAbsolute']);
   selected=ix;err=error;
  }
  const used=mode==='lod'?[...new Set(selected)].sort((a,b)=>a-b):Array.from({length:pos.length/3},(_,i)=>i);
  const map=new Map(used.map((x,j)=>[x,j]));
  const index=Uint16Array.from(selected,x=>map.get(x));
  const groups={};
  for(const [name,i,src,stride] of [['pos',ai.attributes.POSITION,pos,3],['normal',ai.attributes.NORMAL,normal,3],['uv',ai.attributes.TEXCOORD_0,uv,2],['index',ai.indices,index,1]]){
   const a=doc.accessors[i],v=doc.bufferViews[a.bufferView];assert(!a.sparse&&!v.byteStride&&!(a.byteOffset??0));
   const values=name==='index'?src:Float32Array.from(used.flatMap(j=>Array.from(src.subarray(j*stride,j*stride+stride))));
   groups[name]=Array.from(values);
   const bytes=Buffer.from(values.buffer),elements=name==='index'?selected.length:used.length;
   const es=bytes.length/elements,m=name==='index'?'INDICES':'ATTRIBUTES';
   const enc=MeshoptEncoder.encodeGltfBuffer(bytes,elements,es,m);
   const dec=new Uint8Array(bytes.length);
   MeshoptDecoder.decodeGltfBuffer(dec,elements,es,enc,m,'NONE');
   assert(bytes.equals(Buffer.from(dec)));
   if(mode==='lossless'){
    const from=original.bufferViews[a.bufferView];
    assert(bytes.equals(bin.subarray(from.byteOffset??0,(from.byteOffset??0)+from.byteLength)));
   }
   a.count=elements;if(name==='pos'){
    a.min=[0,1,2].map(k=>used.reduce((s,j)=>Math.min(s,pos[j*3+k]),Infinity));
    a.max=[0,1,2].map(k=>used.reduce((s,j)=>Math.max(s,pos[j*3+k]),-Infinity));
   }
   v.buffer=1;v.byteOffset=decodedOffset;v.byteLength=bytes.length;decodedOffset=(decodedOffset+bytes.length+3)&~3;
   v.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:offset,byteLength:enc.length,byteStride:es,count:elements,mode:m}};
   const padded=Buffer.concat([enc,Buffer.alloc((4-enc.length%4)%4)]);
   pieces.push(padded);offset+=padded.length;
  }
  totalOld+=inds.length/3;totalNew+=selected.length/3;
  rawGroups.push({mesh,prim,material:p.material,oldTris:inds.length/3,newTris:selected.length/3,error:err,...groups});
 }
}
doc.extensionsUsed.push('EXT_meshopt_compression');doc.extensionsRequired=['EXT_meshopt_compression'];
doc.buffers=[{byteLength:offset},{byteLength:decodedOffset,extensions:{EXT_meshopt_compression:{fallback:true}}}];
const json=Buffer.from(JSON.stringify(doc)),meta=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const h=Buffer.alloc(20), bh=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+meta.length+offset,8);h.writeUInt32LE(meta.length,12);h.write('JSON',16);bh.writeUInt32LE(offset);bh.write('BIN\0',4);
const glb=Buffer.concat([h,meta,bh,...pieces]);
assert(!out.toLowerCase().startsWith(path.resolve('public').toLowerCase()+path.sep)&&out!==path.resolve('public'),'Use an offline proof directory, not public assets');
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,mode+'.glb'),glb,{flag:'wx'});
fs.writeFileSync(path.join(out,mode+'.geometry.json'),JSON.stringify({nodes:doc.nodes,groups:rawGroups}),{flag:'wx'});
const report={mode,sourceSha256:sha(source),bufferSha256:sha(bin),sha256:sha(glb),bytes:glb.length,sourceGeometryBytes:source.length+bin.length,totalOld,totalNew,textures:original.images.map(i=>({uri:i.uri,sha256:sha(fs.readFileSync(path.join(root,i.uri)))})),detail:rawGroups.map(({mesh,prim,oldTris,newTris,error})=>({mesh,prim,oldTris,newTris,error}))};
fs.writeFileSync(path.join(out,mode+'.report.json'),JSON.stringify(report,null,2),{flag:'wx'});
console.log(JSON.stringify(report));
