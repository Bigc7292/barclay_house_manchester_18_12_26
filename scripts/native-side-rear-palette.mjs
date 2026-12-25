import fs from 'node:fs';
import crypto from 'node:crypto';
import {pathToFileURL} from 'node:url';

// Static native review derived solely from the accepted Building wall owners.
// Original texture/normal/UV/vertex colours, geometry, and native finishes are
// unchanged. Google Model3DElement cannot run the Three.js per-fragment shader;
// approximate its linear diffuse operation on existing core-PBR factors only.
export const sourcePath='public/hybrid/canonical-review/native-scene-v3-geometry-front-protected-2e782e6ce0cb.glb';
export const scope=JSON.parse(fs.readFileSync('scripts/assets/native-side-rear-scope.json','utf8'));
const masks=JSON.parse(fs.readFileSync('src/three/westCornerReviewManifest.json','utf8')).canonicalMasks;
const files=['public/stage/plain.glb','public/review-external-first/east-return-overlay.glb','public/review-geometry-v3/upper-registration-e1-v3.glb','public/review-west-upper-gf/west-three-upper-gf-wall-v2.glb'];
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
export function unpack(path){
 const raw=fs.readFileSync(path),n=raw.readUInt32LE(12),end=28+n;
 if(raw.readUInt32LE(0)!==0x46546c67||raw.readUInt32LE(4)!==2||raw.readUInt32LE(8)!==raw.length||raw.readUInt32LE(16)!==0x4e4f534a||raw.readUInt32LE(end-4)!==0x004e4942||raw.readUInt32LE(end-8)!==raw.length-end)throw Error('Unexpected GLB '+path);
 return {raw,j:JSON.parse(raw.subarray(20,end-8)),bin:raw.subarray(end),end};
}
export function accessor(x,k){
 const a=x.j.accessors[k],v=x.j.bufferViews[a.bufferView],components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type], [size,read]=({5121:[1,'readUInt8'],5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']})[a.componentType];
 if(a.sparse||a.normalized||!components||v.buffer!==0)throw Error('Unsupported owner access');
 const off=(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??size*components;
 return Array.from({length:a.count},(_,i)=>Array.from({length:components},(_,c)=>x.bin[read](off+i*stride+c*size)));
}
export function triangleIndices(x,p){return accessor(x,p.indices).flat();}
// Use ordered source POSITION triples; no epsilon, no geometric interpolation.
// Native index/vertex remapping does not affect coordinate identity.
function keys(x,p,indices){const pos=accessor(x,p.attributes.POSITION);return Array.from({length:indices.length/3},(_,i)=>JSON.stringify(indices.slice(i*3,i*3+3).map(k=>pos[k])));}
function chain(j,id){const steps=[];for(let i=id;i!==-1;i=j.nodes.findIndex(n=>n.children?.includes(i))){const n=j.nodes[i];steps.unshift([n.translation??[0,0,0],n.rotation??[0,0,0,1],n.scale??[1,1,1],n.matrix??null]);}return JSON.stringify(steps);}
function counted(keys){const m=new Map();for(const k of keys)m.set(k,(m.get(k)??0)+1);return m;}
function sameCounts(a,b){return a.size===b.size&&[...a].every(([k,n])=>b.get(k)===n);}
export function evaluateScope(native){
 const refs=files.map(unpack),plan=[];
 for(const s of scope){
  const ref=refs[s.referenceFile],candidates=[];
  for(const [i,node] of ref.j.nodes.entries())if(node.name===s.node&&node.mesh!==undefined){
   for(const [pi,p] of ref.j.meshes[node.mesh].primitives.entries())if(ref.j.materials[p.material]?.name===s.material&&ref.j.accessors[p.attributes.POSITION]?.count===s.vertices){
    const skip=new Set(s.referenceFile===0?masks.find(m=>m.mesh===node.mesh&&m.primitive===pi)?.triangles??[]:[]);
    const ix=triangleIndices(ref,p).filter((_,k)=>!skip.has(Math.floor(k/3)));
    if(ix.length===s.triangles*3)candidates.push({i,p,ix});
   }
  }
  if(candidates.length!==1)throw Error('Source identity mismatch '+s.node+' '+s.vertices+' '+candidates.length);
  const r=candidates[0],sourceKeys=keys(ref,r.p,r.ix),all=counted(sourceKeys);
  const ordinal=s.ordinals??Array.from({length:s.triangles},(_,i)=>i);
  if(new Set(ordinal).size!==ordinal.length||ordinal.some(i=>!Number.isInteger(i)||i<0||i>=sourceKeys.length))throw Error('Invalid source ordinal');
  const selected=counted(ordinal.map(i=>sourceKeys[i]));
  // Ambiguous duplicate triangle positions may never be partially retinted.
  if([...selected].some(([k,n])=>all.get(k)!==n))throw Error('Mixed ownership at identical source triangle '+s.node);
  const nn=native.j.nodes[s.nativeNode];
  if(nn.name!==s.node||nn.mesh===undefined||chain(native.j,s.nativeNode)!==chain(ref.j,r.i))throw Error('Native node transform mismatch '+s.node);
  if(native.j.nodes.filter(n=>n.mesh===nn.mesh).length!==1)throw Error('Native mesh is instanced');
  const primitives=[],nativeKeys=[];
  for(const [pi,p] of native.j.meshes[nn.mesh].primitives.entries()){
   const name=native.j.materials[p.material]?.name;
   if(name!==s.material&&name!==s.material+' / west 71484c1')continue;
   const ix=triangleIndices(native,p),k=keys(native,p,ix),picked=[],retained=[];
   k.forEach((x,i)=>(selected.has(x)?picked:retained).push(...ix.slice(i*3,i*3+3)));
   nativeKeys.push(...k);primitives.push({mi:nn.mesh,pi,p,picked,retained});
  }
  if(!sameCounts(all,counted(nativeKeys)))throw Error('Native/source exact triangle-position mismatch '+s.node+' '+s.vertices+' ref '+sourceKeys.length+' native '+nativeKeys.length);
  if(primitives.reduce((a,x)=>a+x.picked.length/3,0)!==ordinal.length)throw Error('Selected count mismatch '+s.node);
  plan.push(...primitives.filter(x=>x.picked.length));
 }
 const identities=plan.map(x=>x.mi+':'+x.pi);if(new Set(identities).size!==identities.length)throw Error('Duplicate selected native primitive');
 if(plan.reduce((n,x)=>n+x.picked.length/3,0)!==473)throw Error('Approved triangle total mismatch');
 return plan;
}
const clamp=v=>Math.min(1,Math.max(0,v));
export function paletteDescriptor(m){
 const clone=structuredClone(m),rgb=clone.pbrMetallicRoughness?.baseColorFactor??[1,1,1,1];
 const y=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
 clone.name=m.name+' / owner side rear palette REVIEW';
 clone.pbrMetallicRoughness??={};clone.pbrMetallicRoughness.baseColorFactor=[...rgb.slice(0,3).map((v,i)=>clamp((v*.45+y*.55)*[1.14,1.16,1.18][i])),rgb[3]];
 return clone;
}
export function generate(){
 const native=unpack(sourcePath);if(hash(native.raw)!=='2e782e6ce0cbeb795c7e7230d287488ccf4aefa8aa2ca2027087b7a5bc6b52b6')throw Error('Protected-front source mismatch');
 const plan=evaluateScope(native),j=native.j,adds=[];let addLen=0;
 const appendIndices=ix=>{
  const b=Buffer.alloc(ix.length*4);ix.forEach((v,i)=>b.writeUInt32LE(v,i*4));
  const view=j.bufferViews.push({buffer:0,byteOffset:native.bin.length+addLen,byteLength:b.length})-1; adds.push(b);addLen+=b.length;
  return j.accessors.push({bufferView:view,componentType:5125,count:ix.length,type:'SCALAR',min:[Math.min(...ix)],max:[Math.max(...ix)]})-1;
 };
 const matMap=new Map();
 for(const [mi,mesh] of j.meshes.entries()){
  mesh.primitives=mesh.primitives.flatMap((p,pi)=>{
   const item=plan.find(x=>x.mi===mi&&x.pi===pi);if(!item)return [p];
   let mat=matMap.get(p.material);if(mat===undefined){mat=j.materials.push(paletteDescriptor(j.materials[p.material]))-1;matMap.set(p.material,mat);}
   return item.retained.length?[{...p,indices:appendIndices(item.retained)},{...p,indices:appendIndices(item.picked),material:mat}]:[{...p,material:mat}];
  });
 }
 j.buffers[0].byteLength=native.bin.length+addLen;
 const meta0=Buffer.from(JSON.stringify(j)),meta=Buffer.concat([meta0,Buffer.alloc((4-meta0.length%4)%4,32)]),binary=Buffer.concat([native.bin,...adds]);
 const head=Buffer.alloc(20);head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+meta.length+binary.length,8);head.writeUInt32LE(meta.length,12);head.writeUInt32LE(0x4e4f534a,16);
 const bh=Buffer.alloc(8);bh.writeUInt32LE(binary.length,0);bh.writeUInt32LE(0x004e4942,4);
 const out=Buffer.concat([head,meta,bh,binary]);const sha=hash(out),prefix=28+meta.length,range=Math.ceil(prefix/32768)*32768;
 if(sha!=='de38ef62b3d23a52389722be90d3f02f4a9fd341e74a8d01a5f3fd56906c4f26')throw Error('Review derivative changed; update integrity and revalidate');
 const path='public/hybrid/canonical-review/native-scene-v3-approved-side-rear-de38ef62b3d2.glb';
 fs.writeFileSync(path,out);
 console.log(JSON.stringify({path,bytes:out.length,sha256:sha,prefix,range,rangeSha256:hash(out.subarray(0,range)),triangles:473,primitives:plan.length,split:plan.filter(x=>x.retained.length).length,materials:[...matMap.entries()]}));
 return {path,plan};
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)generate();
