import fs from 'node:fs';
import {crc32,deflateSync} from 'node:zlib';
import {Matrix4,Vector3,Quaternion} from 'three';

// Deterministic RGB textures authored for the preview. All scale and lighting
// choices here are illustrative. No map imagery is embedded.
function u32(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;}
function chunk(name,b){
  const bytes=Buffer.concat([Buffer.from(name),b]);
  return Buffer.concat([u32(b.length),bytes,u32(crc32(bytes))]);
}
function png(w,h,pixel){
  const rows=Buffer.alloc((3*w+1)*h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const rgb=pixel((x+.5)/w,(y+.5)/h);
    for(let c=0;c<3;c++) rows[(3*w+1)*y+1+3*x+c]=Math.max(0,Math.min(255,Math.round(rgb[c])));
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([u32(w),u32(h),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
function hash(x,y){
  let a=Math.imul(x,374761393)+Math.imul(y,668265263);
  a=Math.imul(a^(a>>>13),1274126177);
  return ((a^(a>>>16))>>>0)/4294967296-.5;
}
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;
  return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;
}
const seam=(v,w)=>Math.max(0,1-Math.abs(v-Math.round(v))/w);
function concrete(u,v){
  const runoff=noise(u*92,v*3);
  const base=172+15*noise(u*7,v*6)+12*runoff+19*noise(u*460,v*400)
    -42*Math.exp(-v*8)*(1+runoff)-25*Math.exp((v-1)*28)
    -9*seam(v*6,.016)-6*seam(u*9,.014);
  return [base,base-1,base-5];
}
function pavement(u,v){
  const x=u*3,y=v*6;
  const grit=27*noise(u*430,v*960)+13*noise(u*72,v*112);
  const damp=22*noise(u*6,v*11)+12*hash(Math.floor(x),Math.floor(y));
  const shade=1-.36*Math.exp(-u*7)-.25*Math.exp((u-1)*12)-.14*Math.exp(-v*17);
  const tone=(123+grit*.82+damp-27*Math.max(seam(x,.011),seam(y,.012)))*shade;
  return [tone+6,tone,tone-10];
}

const source=fs.readFileSync('public/hybrid/heritage-depth.glb');
const end=20+source.readUInt32LE(12);
const doc=JSON.parse(source.subarray(20,end));
const bin=Buffer.from(source.subarray(end+8));
const parts=[bin];
let size=bin.length;
function append(b,target){
  const pad=(4-b.length%4)%4;
  const id=doc.bufferViews.push({buffer:0,byteOffset:size,byteLength:b.length,...(target?{target}:{})})-1;
  parts.push(b,Buffer.alloc(pad));size+=b.length+pad;
  return id;
}
function accessor(values,type,bounds={}){
  const index=type==='SCALAR';
  const arr=index?new Uint16Array(values):new Float32Array(values);
  return doc.accessors.push({type,bufferView:append(Buffer.from(arr.buffer),index?34963:34962),
    componentType:index?5123:5126,count:values.length/(index?1:type==='VEC2'?2:3),...bounds})-1;
}
function surface(name,bytes,fill){
  const image=doc.images.push({mimeType:'image/png',bufferView:append(bytes)})-1;
  const texture={index:doc.textures.push({source:image})-1};
  return doc.materials.push({name,doubleSided:true,emissiveTexture:texture,emissiveFactor:fill,
    pbrMetallicRoughness:{baseColorTexture:texture,metallicFactor:0,roughnessFactor:.88}})-1;
}
const body=doc.meshes.find(m=>m.name==='HERO_body');
const wall=body.primitives.find(p=>doc.materials[p.material].name==='Concrete_block');
const idx=doc.accessors[wall.indices],view=doc.bufferViews[idx.bufferView];
if(idx.componentType!==5123)throw Error('Review body index format');
const faces=new Uint16Array(bin.buffer,bin.byteOffset+view.byteOffset+(idx.byteOffset||0),idx.count);
const rest=[],west=[];
for(let i=0;i<faces.length;i+=3){
  const t=faces.slice(i,i+3);
  (t.every(n=>n>=61&&n<=64)?west:rest).push(...t);
}
if(west.length!==6)throw Error('West face changed');
const uv=doc.accessors[wall.attributes.TEXCOORD_0],uvView=doc.bufferViews[uv.bufferView];
for(const [n,u,v] of [[61,0,0],[62,1,0],[63,1,1],[64,0,1]]){
  const offset=uvView.byteOffset+(uv.byteOffset||0)+n*uvView.byteStride;
  bin.writeFloatLE(u,offset);bin.writeFloatLE(v,offset+4);
}
wall.indices=accessor(rest,'SCALAR');
body.primitives.push({...wall,indices:accessor(west,'SCALAR'),
  material:surface('West concrete',png(512,512,concrete),[.72,.74,.76])});
const glass=doc.materials.find(m=>m.name==='Glass_dark').pbrMetallicRoughness;
glass.roughnessFactor=.29;
glass.metallicFactor=.035;
glass.baseColorFactor=[.88,.94,1,1];

// Only split the yard-facing primitives. Preserve other elevations and UVs.
const finishes=new Map();
function split(id,parent){
  const n=doc.nodes[id];
  const world=parent.clone().multiply(new Matrix4().compose(
    new Vector3(...(n.translation||[])),new Quaternion(...(n.rotation||[])),
    new Vector3(...(n.scale||[1,1,1]))));
  const mesh=doc.meshes[n.mesh];
  for(const p of [...(mesh?.primitives||[])]){
    if(![4,9,10].includes(p.material))continue;
    const a=doc.accessors[p.attributes.POSITION],v=doc.bufferViews[a.bufferView];
    const pos=Array.from({length:a.count},(_,k)=>{
      const off=(v.byteOffset||0)+(a.byteOffset||0)+k*(v.byteStride||12);
      return new Vector3(bin.readFloatLE(off),bin.readFloatLE(off+4),bin.readFloatLE(off+8)).applyMatrix4(world);
    });
    const index=doc.accessors[p.indices], iv=doc.bufferViews[index.bufferView];
    if(index.componentType!==5123)throw Error('Review west indices');
    const ids=new Uint16Array(bin.buffer,bin.byteOffset+iv.byteOffset+(index.byteOffset||0),index.count);
    const keep=[],side=[];
    for(let i=0;i<ids.length;i+=3){
      const tri=ids.slice(i,i+3);
      (tri.every(k=>Math.abs(pos[k].x+23.23+.0544*(pos[k].z+15.55))<.85)?side:keep).push(...tri);
    }
    if(!side.length)continue;
    if(!finishes.has(p.material)){
      const m=structuredClone(doc.materials[p.material]);
      m.name+=' - west';
      m.emissiveFactor=p.material===4?[.40,.41,.42]:p.material===10?[.58,.66,.76]:[.018,.02,.023];
      if(p.material!==9)m.emissiveTexture=m.pbrMetallicRoughness.baseColorTexture;
      finishes.set(p.material,doc.materials.push(m)-1);
    }
    const material=finishes.get(p.material);
    if(keep.length){
      p.indices=accessor(keep,'SCALAR');
      mesh.primitives.push({...p,indices:accessor(side,'SCALAR'),material});
    }else p.material=material;
  }
  for(const child of n.children||[])split(child,world);
}
for(const node of doc.scenes[doc.scene??0].nodes)split(node,new Matrix4());
console.log('West finishes',Array.from(finishes.keys()));

// Match the checked yard margins. The flat surface is a display proxy.
const y=.48;
const yard={attributes:{
  POSITION:accessor([-23.26,y,-15.17,-36.1,y,-14.83,-37.4,y,8.45,-24.58,y,8.91],
    'VEC3',{min:[-37.4,y,-15.17],max:[-23.26,y,8.91]}),
  NORMAL:accessor([0,1,0,0,1,0,0,1,0,0,1,0],'VEC3'),
  TEXCOORD_0:accessor([0,0,1,0,1,1,0,1],'VEC2')},
  indices:accessor([0,1,2,0,2,3],'SCALAR'),
  material:surface('Service yard paving',png(384,768,pavement),[.08,.08,.08])};
const mesh=doc.meshes.push({name:'Yard finish',primitives:[yard]})-1;
doc.scenes[doc.scene??0].nodes.push(doc.nodes.push({mesh,name:'Yard finish'})-1);
doc.buffers[0].byteLength=size;
const json=Buffer.from(JSON.stringify(doc));
const padded=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const out=Buffer.concat([source.subarray(0,20),padded,source.subarray(end,end+8),...parts]);
out.writeUInt32LE(out.length,8);out.writeUInt32LE(padded.length,12);
out.writeUInt32LE(size,20+padded.length);
fs.writeFileSync('public/hybrid/west-finish.glb',out);
