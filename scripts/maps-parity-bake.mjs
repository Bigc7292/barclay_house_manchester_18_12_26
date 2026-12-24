import fs from 'node:fs';
import crypto from 'node:crypto';

// Maps parity for Building 71484c1 (Colin approved 2026-12-24): bake the
// Building noon masonry multipliers + west warm gain (0.880,0.855,0.790)
// into a versioned native GLB, because Google Model3DElement cannot run the
// Building runtime shader. Original native-scene-v3-packed.glb is untouched
// and remains the ?canonicalOriginal rollback. Generated at build/test time
// (prepare-map) so the 22MB binary is never pushed through snapshot sync.
const protectedFront=process.argv.includes('--protected-front-review');
const full=process.argv.includes('--geometry-review')||protectedFront;
const src=full?'assets-handoff/native-parity/native-scene-v3-west-granite3gf-oriels-neutral-r4-eed6a92ae115.glb':'public/hybrid/canonical-review/native-scene-v3-packed.glb';
const out=protectedFront?'public/hybrid/canonical-review/native-scene-v3-geometry-front-protected-2e782e6ce0cb.glb':full?'public/hybrid/canonical-review/native-scene-v3-geometry-noon-review-2d845743de30.glb':'public/hybrid/canonical-review/native-scene-v3-packed-71484c1.glb';
const d=fs.readFileSync(src);
if(full&&crypto.createHash('sha256').update(d).digest('hex')!=='eed6a92ae115d6a68937f48b5b0c7eecd4869591222b129b95e80faaae1e9676')throw Error('Native r4 source mismatch');
const n=d.readUInt32LE(12);
const j=JSON.parse(d.subarray(20,20+n).toString('utf8'));
const bin0=d.subarray(28+n);
const scale=(c,s=1.15)=>[...c.map(x=>Math.min(1,x*s)),1];
const factors={
 'Concrete_block':scale([0.533,0.465,0.376]),
 'MAT_Canal_Render':scale([0.567*1.15,0.479*1.15,0.402*1.15]),
 'Rear review E9 wall':scale([0.570*1.3,0.481*1.3,0.405*1.3]),
 'Rear review E10 wall':scale([0.570*1.3,0.481*1.3,0.405*1.3]),
 'Inferred painted masonry reveal':scale([0.348,0.327,0.308],1.4),
 'Inferred aged sill stone':scale([0.390,0.370,0.350],1.4),
 'Floor_slab.001':scale([0.234,0.226,0.214],1.4),
};
for(const m of j.materials){
  if(factors[m.name]){m.pbrMetallicRoughness??={};m.pbrMetallicRoughness.baseColorFactor=factors[m.name];}
}
// Static Noon-only shade gains on the previously proven exact identity partitions.
// Do not retune inherited front, weather atlas, or red shader factors by guess.
if(full){
  for(const [id,name,gain] of [[89,'Native REVIEW front lower matte neutral',0.65],[90,'Native REVIEW front dressed blocks neutral',0.65],[91,'Native REVIEW west lower matte plane neutral',0.76]]){
    const m=j.materials[id]; if(m.name!==name)throw Error('Unexpected scoped shade identity');
    const rgb=m.pbrMetallicRoughness.baseColorFactor;
    if(protectedFront&&(id===89||id===90)){
      const inherited={...m,name:j.materials[1].name};
      if(JSON.stringify(inherited)!==JSON.stringify(j.materials[1]))throw Error('Expected exact original limestone material clone');
      // Actual native review showed double-darkened lower facade. Restore the prior
      // native material, not the standalone renderer-specific .65 gain.
      continue;
    }
    m.pbrMetallicRoughness.baseColorFactor=[...rgb.slice(0,3).map(x=>x*gain),rgb[3]];
  }
}
const west={};
for(const [name,mult] of [['Rear review E9 wall',[0.564,0.472,0.399]],['Rear review E10 wall',[0.564,0.472,0.399]],['MAT_Canal_Render',[0.561,0.470,0.396]]]){
  const m=structuredClone(j.materials.find(x=>x.name===name));
  m.name=name+' / west 71484c1';
  const net=mult.map((v,i)=>v*1.3*[0.880,0.855,0.790][i]);
  m.pbrMetallicRoughness??={};m.pbrMetallicRoughness.baseColorFactor=scale(net);
  west[name]=j.materials.length;j.materials.push(m);
}
function accData(idx){
  const a=j.accessors[idx],bv=j.bufferViews[a.bufferView];
  const off=(bv.byteOffset||0)+(a.byteOffset||0);
  const comp={5126:[4,'readFloatLE'],5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5121:[1,'readUInt8']}[a.componentType];
  const cnt={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type];
  const stride=bv.byteStride||comp[0]*cnt;
  const rows=[];
  for(let i=0;i<a.count;i++){const row=[];for(let k=0;k<cnt;k++)row.push(bin0[comp[1]](off+i*stride+k*comp[0]));rows.push(row);}
  return rows;
}
const additions=[];
let additionsLen=0;
function appendIndices(idxs){
  const data=Buffer.alloc(idxs.length*4);
  idxs.forEach((v,i)=>data.writeUInt32LE(v,i*4));
  const pad=(4-data.length%4)%4;
  const bv=j.bufferViews.length;
  j.bufferViews.push({buffer:0,byteOffset:bin0.length+additionsLen,byteLength:data.length});
  additions.push(data,Buffer.alloc(pad));additionsLen+=data.length+pad;
  const acc=j.accessors.length;
  j.accessors.push({bufferView:bv,componentType:5125,count:idxs.length,type:'SCALAR',min:[Math.min(...idxs)],max:[Math.max(...idxs)]});
  return acc;
}
let split=0;
for(const mesh of j.meshes){
  const next=[];
  for(const pr of mesh.primitives){
    const name=j.materials[pr.material]?.name;
    if(!(name in west)||!pr.attributes.NORMAL||pr.indices===undefined){next.push(pr);continue;}
    const normals=accData(pr.attributes.NORMAL);
    const idx=accData(pr.indices).map(x=>x[0]);
    const westIdx=[],other=[];
    for(let t=0;t+2<idx.length;t+=3){
      const tri=idx.slice(t,t+3);
      const nz=tri.reduce((s,i)=>s+normals[i][2],0)/3;
      (nz<-0.5?westIdx:other).push(...tri);
    }
    if(!westIdx.length||!other.length){
      next.push(westIdx.length?{...pr,material:west[name]}:pr);continue;
    }
    next.push({...structuredClone(pr),indices:appendIndices(other)});
    next.push({...structuredClone(pr),indices:appendIndices(westIdx),material:west[name]});
    split++;
  }
  mesh.primitives=next;
}
j.buffers[0].byteLength=bin0.length+additionsLen;
let meta=Buffer.from(JSON.stringify(j),'utf8');
meta=Buffer.concat([meta,Buffer.alloc((4-meta.length%4)%4,32)]);
let binary=Buffer.concat([bin0,...additions]);
binary=Buffer.concat([binary,Buffer.alloc((4-binary.length%4)%4)]);
const head=Buffer.alloc(12);head.writeUInt32LE(0x46546c67,0);head.writeUInt32LE(2,4);
head.writeUInt32LE(12+8+meta.length+8+binary.length,8);
const jsonHead=Buffer.alloc(8);jsonHead.writeUInt32LE(meta.length,0);jsonHead.writeUInt32LE(0x4e4f534a,4);
const binHead=Buffer.alloc(8);binHead.writeUInt32LE(binary.length,0);binHead.writeUInt32LE(0x004e4942,4);
const glb=Buffer.concat([head,jsonHead,meta,binHead,binary]);
fs.writeFileSync(out,glb);
console.log(out,glb.length,crypto.createHash('sha256').update(glb).digest('hex'),'split',split,'materials',j.materials.length);
if(full){const prefix=28+meta.length;const range=Math.ceil(prefix/32768)*32768;console.log('prefix',prefix,'range',range,'rangeSHA',crypto.createHash('sha256').update(glb.subarray(0,range)).digest('hex'));}
