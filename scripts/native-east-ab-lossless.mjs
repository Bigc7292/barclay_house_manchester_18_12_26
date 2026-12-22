import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {compact,decode,sourceHashes} from './native-combined-lossless-core.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
export const locks={
 'stage/plain.glb':'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4',
 'stage/plain.ao.bin':'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde',
 'stage/plain.ao.json':'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415',
 'hybrid/project-side-rear-geometry-v4.glb':'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80',
 'hybrid/side-rear-geometry-overlay.glb':'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806'
};
export const EAST_SHA='262b60fd6227b57cd65e40cfc3f31183d50869747852ca3e36ed2cd95507144f';
const AB_SHA=sourceHashes['east-ab'];
const names=['EntranceLionMask_left','EntranceLionMask_right','HERO_end_RB_cartouche_left','HERO_end_RB_cartouche_right'].sort();
const eastNames=['East access south replacement masonry (20 plan-photo supported apertures)','East access south window reveals','East access south narrow frames','East access south projecting sills','East access south glazing'];
const eastCounts=[212,176,1568,272,144];
function rawView(s,i){const v=s.doc.bufferViews[i];return s.bin.subarray(v.byteOffset,v.byteOffset+v.byteLength);}
function resolvedAccessor(s,i){
 const a=structuredClone(s.doc.accessors[i]);const b=rawView(s,a.bufferView);delete a.bufferView;
 return {metadata:a,sha256:sha(b)};
}
function resolvedMaterial(s,i){
 const m=structuredClone(s.doc.materials[i]),p=m.pbrMetallicRoughness;
 for(const t of [m.normalTexture,m.occlusionTexture,m.emissiveTexture,p.baseColorTexture,p.metallicRoughnessTexture])if(t){
  const tex=s.doc.textures[t.index],im=structuredClone(s.doc.images[tex.source]);const data=rawView(s,im.bufferView);delete im.bufferView;
  t.resolved={image:im,sha256:sha(data),sampler:s.doc.samplers[tex.sampler]};delete t.index;
 }
 return m;
}
function indexValues(s,i){
 const a=s.doc.accessors[i],v=s.doc.bufferViews[a.bufferView],b=rawView(s,a.bufferView);
 assert.equal(a.type,'SCALAR');
 const bytes={5121:1,5123:2,5125:4}[a.componentType];assert(bytes);
 return Array.from({length:a.count},(_,n)=>b.readUIntLE((a.byteOffset??0)+n*(v.byteStride??bytes),bytes));
}
function posValues(s,i){
 const a=s.doc.accessors[i],v=s.doc.bufferViews[a.bufferView],b=rawView(s,a.bufferView);assert.equal(a.type,'VEC3');assert.equal(a.componentType,5126);
 return Array.from({length:a.count},(_,n)=>Array.from({length:3},(_,k)=>b.readFloatLE((a.byteOffset??0)+n*(v.byteStride??12)+k*4)));
}
function triangleStats(s){
 let total=0,collapsed=0,newEast=0,eastCollapsed=0,eastTiny=0,minEast=Infinity;const degenerateFaces=[];
 for(const [i,m] of s.doc.meshes.entries())for(const [pi,p] of m.primitives.entries()){
  assert(p.mode===undefined||p.mode===4);
  const pos=posValues(s,p.attributes.POSITION),idx=indexValues(s,p.indices);assert.equal(idx.length%3,0);
  for(let j=0;j<idx.length;j+=3){
   total++;const [a,b,c]=idx.slice(j,j+3).map(k=>pos[k]);assert(a&&b&&c);
   const x=b.map((v,k)=>v-a[k]),y=c.map((v,k)=>v-a[k]);
   const area=.5*Math.hypot(x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]);
   assert(Number.isFinite(area));if(area===0){collapsed++;degenerateFaces.push({mesh:i,primitive:pi,name:m.name,ordinal:j/3});}
   if(i>=53){newEast++;minEast=Math.min(minEast,area);if(area===0)eastCollapsed++;if(area<=1e-9)eastTiny++;}
  }
 }
 return {total,collapsed,degenerateFaces,newEast,eastCollapsed,eastTiny,minEast:newEast?minEast:null};
}
function verifyEast(base,east){
 assert(east.bin.subarray(0,base.bin.length).equals(base.bin),'east source binary prefix mismatch');
 const a=base.doc,b=east.doc;
 for(const k of ['images','textures','samplers'])assert.deepEqual(b[k],a[k]);
 for(const k of ['nodes','materials','accessors','bufferViews'])assert.deepEqual(b[k].slice(0,a[k].length),a[k]);
 assert.equal(a.nodes.length,59);assert.equal(b.nodes.length,64);assert.equal(a.meshes.length,53);assert.equal(b.meshes.length,58);
 assert.equal(a.materials.length,41);assert.equal(b.materials.length,44);
 const expected=structuredClone(a.meshes[25]);expected.primitives[0].indices=b.meshes[25].primitives[0].indices;
 assert.deepEqual(expected,b.meshes[25]);assert.deepEqual(b.meshes.slice(0,25),a.meshes.slice(0,25));assert.deepEqual(b.meshes.slice(26,53),a.meshes.slice(26));
 const old=indexValues(base,a.meshes[25].primitives[0].indices),retained=indexValues(east,b.meshes[25].primitives[0].indices);
 assert.deepEqual(retained,old.filter((_,i)=>![29,30,31,32].includes(Math.floor(i/3))));
 assert.deepEqual(b.nodes.slice(59).map(n=>n.name),eastNames);
 for(const [i,n] of b.nodes.slice(59).entries()){
  const m=b.meshes[n.mesh];assert.equal(m.primitives.length,1);assert.equal(b.accessors[m.primitives[0].indices].count/3,eastCounts[i]);
 }
 const expectedScene=structuredClone(a.scenes);expectedScene[a.scene??0].nodes.push(59,60,61,62,63);assert.deepEqual(b.scenes,expectedScene);
 const stats=triangleStats(east),original=triangleStats(base);
 assert.equal(stats.total,121226);assert.equal(original.total,118858);assert.equal(stats.newEast,2372);assert.equal(stats.eastCollapsed,0);assert.equal(stats.eastTiny,0);assert.equal(stats.collapsed,original.collapsed);assert.deepEqual(stats.degenerateFaces,original.degenerateFaces);assert.deepEqual(stats.degenerateFaces,Array.from({length:12},(_,ordinal)=>({mesh:6,primitive:0,name:'HERO_glazing_bar.011',ordinal})));
 const audit=JSON.parse(fs.readFileSync(new URL('../docs/native-east-windows-audit.json',import.meta.url),'utf8'));
 assert.equal(audit.nativeDerivativeSha256,EAST_SHA);assert.equal(audit.registration.length,20);
 for(let floor=1;floor<=4;floor++)assert.equal(audit.registration.filter(x=>x.floor===floor).length,5);
 assert.equal(audit.newTriangles,2372);
 return {registration:audit.registration.map(x=>x.ref),original,stats};
}
function encodeStage(doc,bin){
 const json=Buffer.from(JSON.stringify(doc,(_,v)=>Object.is(v,-0)?JSON.rawJSON('-0'):v)),meta=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]),h=Buffer.alloc(20),bh=Buffer.alloc(8);
 h.writeUInt32LE(0x46546c67);h.writeUInt32LE(2,4);h.writeUInt32LE(20+meta.length+8+bin.length,8);h.writeUInt32LE(meta.length,12);h.writeUInt32LE(0x4e4f534a,16);bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);return Buffer.concat([h,meta,bh,bin]);
}
function stageAB(east){
 const d=structuredClone(east.doc),m=d.materials[17],adj=d.materials[0];
 assert.equal(m.name,'Portland_stone.002');assert.equal(adj.name,'Portland_stone.001');
 assert.deepEqual(m, {...structuredClone(adj),name:'Portland_stone.002',normalTexture:{...adj.normalTexture,index:22},pbrMetallicRoughness:{...adj.pbrMetallicRoughness,baseColorTexture:{...adj.pbrMetallicRoughness.baseColorTexture,index:23},metallicRoughnessTexture:{...adj.pbrMetallicRoughness.metallicRoughnessTexture,index:24}}});
 const found=[];
 for(const [i,mesh] of d.meshes.entries())for(const p of mesh.primitives)if(p.material===17){const nodes=d.nodes.filter(n=>n.mesh===i);assert.equal(nodes.length,1);found.push(nodes[0].name);}
 assert.deepEqual(found.sort(),names);
 for(const [x,y] of [[22,0],[23,1],[24,2]])assert.deepEqual(d.textures[x],d.textures[y]);
 m.pbrMetallicRoughness.baseColorTexture.index=1;m.pbrMetallicRoughness.metallicRoughnessTexture.index=2;delete m.normalTexture;
 const stage=encodeStage(d,east.bin),checked=decode(stage);assert.equal(sha(stage),AB_SHA);assert(checked.bin.equals(east.bin));
 const rev=structuredClone(checked.doc);rev.materials[17]=east.doc.materials[17];assert.deepEqual(rev,east.doc);
 return stage;
}
export function combine(baseBytes,eastBytes){
 assert.equal(sha(baseBytes),locks['hybrid/project-side-rear-geometry-v4.glb'],'bad v4 source');
 assert.equal(sha(eastBytes),EAST_SHA,'bad east candidate source');
 const base=decode(baseBytes),east=decode(eastBytes),eastProof=verifyEast(base,east);
 const stage=stageAB(east),ab=decode(stage),{result,report}=compact(stage,'east-ab'),out=decode(result);
 let refs=0;const resolvedAccessorSnapshot=[];
 assert.deepEqual(east.doc.nodes,out.doc.nodes);assert.deepEqual(east.doc.scenes,out.doc.scenes);
 for(const [i,m] of east.doc.meshes.entries())for(const [j,p] of m.primitives.entries()){
  const q=out.doc.meshes[i].primitives[j];assert.deepEqual(Object.keys(q.attributes),Object.keys(p.attributes));assert.equal(p.material,q.material);assert.equal(p.mode,q.mode);
  {const a=resolvedAccessor(east,p.indices);assert.deepEqual(a,resolvedAccessor(out,q.indices));resolvedAccessorSnapshot.push({mesh:i,primitive:j,semantic:'indices',sourceAccessor:p.indices,packedAccessor:q.indices,...a});refs++;}
  for(const k of Object.keys(p.attributes)){const a=resolvedAccessor(east,p.attributes[k]);assert.deepEqual(a,resolvedAccessor(out,q.attributes[k]));resolvedAccessorSnapshot.push({mesh:i,primitive:j,semantic:k,sourceAccessor:p.attributes[k],packedAccessor:q.attributes[k],...a});refs++;}
 }
 for(let i=0;i<east.doc.materials.length;i++){
  const a=resolvedMaterial(east,i),b=resolvedMaterial(out,i);
  if(i===17)delete a.normalTexture;
  assert.deepEqual(a,b,'resolved material difference '+i);
 }
 assert.deepEqual(triangleStats(out),eastProof.stats);
 const stageInfo={sha256:sha(stage),bytes:stage.length};
 const proof={...report,originalV4SHA256:sha(baseBytes),originalV4Bytes:baseBytes.length,eastSHA256:sha(eastBytes),eastBytes:eastBytes.length,abStage:stageInfo,
   exactResolvedAccessorRefs:refs,resolvedAccessorSnapshot,exactResolvedMaterialSlots:east.doc.materials.length,changedMaterialSlot:17,targetMeshes:names,oldGeometryMaskOnly:true,eastProof,noNewCollapsedTriangles:true};
 return {result,stage,proof};
}
function main(){
 const [publicDir,eastFile,outDir]=process.argv.slice(2);assert(publicDir&&eastFile&&outDir,'usage: node native-east-ab-lossless.mjs <pinned-public-dir> <exact-east.glb> <new-output-dir>');assert(!fs.existsSync(outDir),'refusing overwrite');
 const checkLocks=()=>Object.fromEntries(Object.entries(locks).map(([k,v])=>{const x=sha(fs.readFileSync(path.join(publicDir,k)));assert.equal(x,v,'locked source changed '+k);return [k,x];}));
 const before=checkLocks(),base=fs.readFileSync(path.join(publicDir,'hybrid/project-side-rear-geometry-v4.glb')),east=fs.readFileSync(eastFile);
 const {result,stage,proof}=combine(base,east);assert.deepEqual(checkLocks(),before);proof.lockedSources=before;
 proof.localGzip6={v4:gzipSync(base,{level:6}).length,east:gzipSync(east,{level:6}).length,abStage:gzipSync(stage,{level:6}).length,combined:gzipSync(result,{level:6}).length};
 proof.note='Raw/estimated gzip bytes only; no actual native Maps load timing or routing tested.';
 fs.mkdirSync(outDir,{recursive:true});fs.writeFileSync(path.join(outDir,'east-ab-stage.glb'),stage,{flag:'wx'});fs.writeFileSync(path.join(outDir,'east-ab-lossless.glb'),result,{flag:'wx'});fs.writeFileSync(path.join(outDir,'combined-proof.json'),JSON.stringify(proof,(_,v)=>Object.is(v,-0)?JSON.rawJSON('-0'):v,2)+'\n',{flag:'wx'});
 const {oldToNew,resolvedAccessorSnapshot,...short}=proof;console.log(JSON.stringify(short,null,2));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)main();
