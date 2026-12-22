import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const pub=path.join(root,'public'), addDir=path.join(pub,'review-speed','addons');
const v2=process.argv.includes('--geometry-v2'),v3=process.argv.includes('--geometry-v3');assert.ok(!(v2&&v3));
const srcManifest=JSON.parse(fs.readFileSync(path.join(root,v3?'src/three/externalGeometryV3Manifest.json':v2?'src/three/externalGeometryV2Manifest.json':'src/three/externalFirstManifest.json'),'utf8'));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const canonicalHash='bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4';
const layoutHash='a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415';
const canonical=fs.readFileSync(path.join(pub,'stage/plain.glb'));assert.equal(sha(canonical),canonicalHash);
assert.equal(sha(fs.readFileSync(path.join(pub,'stage/plain.ao.json'))),layoutHash);
assert.equal(sha(fs.readFileSync(path.join(pub,'stage/plain.ao.bin'))),'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde');
function parse(bytes){
 assert.equal(bytes.readUInt32LE(0),0x46546c67);assert.equal(bytes.readUInt32LE(4),2);assert.equal(bytes.readUInt32LE(8),bytes.length);
 const n=bytes.readUInt32LE(12);assert.equal(bytes.readUInt32LE(16),0x4e4f534a);assert.equal(bytes.readUInt32LE(24+n),0x004e4942);
 assert.equal(bytes.readUInt32LE(20+n),bytes.length-28-n);
 const j=JSON.parse(bytes.subarray(20,20+n).toString());assert.equal(j.buffers.length,1);return {j,b:bytes.subarray(28+n)};
}
function view({j,b},i){const v=j.bufferViews[i],o=v.byteOffset??0;assert.equal(v.buffer,0);assert.ok(o+v.byteLength<=b.length);return b.subarray(o,o+v.byteLength)}
const c=parse(canonical),canonicalImages=new Map();
for(const [imageIndex,im] of c.j.images.entries()){
 const v=c.j.bufferViews[im.bufferView],bytes=view(c,im.bufferView),hash=sha(bytes);
 canonicalImages.set(hash,{imageIndex,bufferView:im.bufferView,binOffset:v.byteOffset??0,length:bytes.length,mimeType:im.mimeType,sha256:hash});
}
function writeGlb(j,b){
 let jb=Buffer.from(JSON.stringify(j,(_key,value)=>Object.is(value,-0)?JSON.rawJSON('-0'):value));jb=Buffer.concat([jb,Buffer.alloc((4-jb.length%4)%4,32)]);b=Buffer.concat([b,Buffer.alloc((4-b.length%4)%4)]);
 const h=Buffer.alloc(20),bh=Buffer.alloc(8);
 [0x46546c67,2,28+jb.length+b.length,jb.length,0x4e4f534a].forEach((v,i)=>h.writeUInt32LE(v,i*4));bh.writeUInt32LE(b.length,0);bh.writeUInt32LE(0x004e4942,4);return Buffer.concat([h,jb,bh,b]);
}
const assets=[], shared={};fs.mkdirSync(addDir,{recursive:true});
for(const asset of srcManifest.add){
 const source=fs.readFileSync(path.join(pub,asset.url.slice(1)));assert.equal(source.length,asset.bytes);assert.equal(sha(source),asset.sha256);
 const old=parse(source),{j}=old;
 assert.ok(!j.extensionsUsed?.length&&!j.extensionsRequired?.length);assert.ok(j.accessors.every(a=>!a.sparse));
 const remove=new Map();
 for(const [ii,im] of (j.images??[]).entries()){
  if(im.bufferView===undefined) continue;
  const b=view(old,im.bufferView),h=sha(b),meta=canonicalImages.get(h);
  if(!meta)continue;
  assert.equal(im.mimeType,meta.mimeType);assert.ok(b.equals(view(c,meta.bufferView)));
  const ext=im.mimeType==='image/png'?'png':im.mimeType==='image/jpeg'?'jpg':null;assert.ok(ext);
  const uri='/review-speed/shared/'+h+'.'+ext; remove.set(ii,{uri,idx:im.bufferView});shared[uri]=meta;
 }
 if(!remove.size)continue;
 const skip=new Set([...remove.values()].map(x=>x.idx));
 assert.ok(j.accessors.every(a=>!skip.has(a.bufferView)));
 assert.ok(j.images.every((im,i)=>!skip.has(im.bufferView)||remove.has(i)));
 const next=structuredClone(j),chunks=[],remap=new Map(),nv=[];let off=0;
 for(const [i,v] of j.bufferViews.entries()){
  if(skip.has(i))continue;
  const pad=(4-off%4)%4;chunks.push(Buffer.alloc(pad));off+=pad;
  nv.push({...v,byteOffset:off});remap.set(i,nv.length-1);const b=view(old,i);chunks.push(b);off+=b.length;
 }
 chunks.push(Buffer.alloc((4-off%4)%4));const bin=Buffer.concat(chunks);
 next.bufferViews=nv;next.buffers[0].byteLength=bin.length;
 next.accessors.forEach(a=>{if(a.bufferView!==undefined)a.bufferView=remap.get(a.bufferView)});
 next.images.forEach((im,i)=>{if(remove.has(i)){delete im.bufferView;im.uri=remove.get(i).uri;}else im.bufferView=remap.get(im.bufferView);});
 const result=writeGlb(next,bin),check=parse(result);const omit=(obj,key)=>Object.fromEntries(Object.entries(obj).filter(([k])=>k!==key));
 for(const k of Object.keys(j))if(!['bufferViews','buffers','accessors','images'].includes(k))assert.deepEqual(check.j[k],j[k]);
 assert.equal(check.j.accessors.length,j.accessors.length);assert.equal(check.j.images.length,j.images.length);
 for(const [i,a] of j.accessors.entries()){const b=check.j.accessors[i];assert.deepEqual(omit(a,'bufferView'),omit(b,'bufferView'));if(a.bufferView!==undefined)assert.ok(view(old,a.bufferView).equals(view(check,b.bufferView)));}
 for(const [i,newi] of remap){assert.ok(view(old,i).equals(view(check,newi)));assert.deepEqual(omit(j.bufferViews[i],'byteOffset'),omit(check.j.bufferViews[newi],'byteOffset'));}
 for(const [i,im] of j.images.entries()){
  const ni=check.j.images[i];
  if(remove.has(i)){assert.equal(ni.uri,remove.get(i).uri);assert.deepEqual(omit(im,'bufferView'),omit(ni,'uri'));assert.ok(view(old,im.bufferView).equals(view(c,shared[ni.uri].bufferView)));}
  else assert.ok(view(old,im.bufferView).equals(view(check,ni.bufferView)));
 }
 const name=path.basename(asset.url);const target=path.join(addDir,name);if(fs.existsSync(target)){assert.ok(fs.readFileSync(target).equals(result),'refusing to overwrite different derivative '+target);}else fs.writeFileSync(target,result);
 assets.push({original:asset,derivative:{url:'/review-speed/addons/'+name,sha256:sha(result),bytes:result.length},sharedUris:[...new Set([...remove.values()].map(x=>x.uri))].sort()});
}
assert.equal(assets.length,(v2||v3)?4:3);assert.equal(Object.keys(shared).length,9);
const out={canonicalHash,layoutHash,assets,shared};const output=JSON.stringify(out,null,2)+'\n';fs.writeFileSync(path.join(root,v3?'src/three/reviewTextureSpeedV3Manifest.json':v2?'src/three/reviewTextureSpeedV2Manifest.json':'src/three/reviewTextureSpeedManifest.json'),output);
console.log('Verified and generated compact review-speed addon candidates:',assets.map(a=>[a.original.bytes,a.derivative.bytes,a.derivative.sha256]));

