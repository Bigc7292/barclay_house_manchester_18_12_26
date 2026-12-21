import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
globalThis.self=globalThis;
globalThis.ProgressEvent=class {};
export async function read(url,source){
 const f='public'+url,b=source??fs.readFileSync(f),glb=url.endsWith('.glb'),n=glb?b.readUInt32LE(12):0;
 const j=JSON.parse(glb?b.subarray(20,20+n).toString():b.toString());
 delete j.images;delete j.textures;delete j.samplers;
 j.materials=j.materials?.map(m=>({name:m.name}));
 for(const a of j.buffers){
 if(a.uri?.startsWith('data:'))continue;
 const buf=a.uri?fs.readFileSync(path.resolve(path.dirname(f),decodeURIComponent(a.uri))):b.subarray(28+n);
 a.uri='data:application/octet-stream;base64,'+buf.toString('base64');
 }
 return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(JSON.stringify(j),'')).scene;
}
// Fibonacci hemisphere visibility sampled against an orthographic depth buffer.
// Quantize only the final visibility, keeping positions in the original mesh order.
export function bake(scene,views,local){
 scene.updateMatrixWorld(true);
 const meshes=[];scene.traverse(m=>{if(m.isMesh)meshes.push(m)});
 const counts=meshes.map(m=>m.geometry.attributes.position.count),N=counts.reduce((a,b)=>a+b,0);
 const points=new Float32Array(N*3),normals=new Float32Array(N*3),indices=[];
 const vec=new T.Vector3(),bounds=new T.Box3();let offset=0;
 for(const m of meshes){
  const g=m.geometry;if(!g.attributes.normal)g.computeVertexNormals();
  const nm=new T.Matrix3().getNormalMatrix(m.matrixWorld);
  for(let i=0;i<g.attributes.position.count;i++){
   vec.fromBufferAttribute(g.attributes.position,i).applyMatrix4(m.matrixWorld);bounds.expandByPoint(vec);vec.toArray(points,3*(offset+i));
   vec.fromBufferAttribute(g.attributes.normal,i).applyNormalMatrix(nm).toArray(normals,3*(offset+i));
  }
  for(let i=0;i<(g.index?.count??g.attributes.position.count);i++)indices.push(offset+(g.index?g.index.getX(i):i));
  offset+=g.attributes.position.count;
 }
 const side=N>100000?768:512,scale=(side-4)/bounds.getSize(vec).length(),center=bounds.getCenter(new T.Vector3());
 const X=new Float32Array(N),Y=new Float32Array(N),Z=new Float32Array(N),D=new Float32Array(side*side*(local?32:1)),hits=new Float32Array(N),total=new Float32Array(N);
 for(let k=0;k<views;k++){
  const c=(k+.5)*2/views-1,s=Math.sqrt(1-c*c),a=k*2.3999632297,ca=Math.cos(a),sa=Math.sin(a);
  D.fill(-1e6);
  for(let i=0;i<N;i++){
   const x=(points[3*i]-center.x)*scale,y=(points[3*i+1]-center.y)*scale,z=(points[3*i+2]-center.z)*scale;
   X[i]=side/2+x*ca-z*sa;Y[i]=side/2+y*s-(x*sa+z*ca)*c;Z[i]=y*c+(x*sa+z*ca)*s;
  }
  for(let l=0;l<indices.length;l+=3){
   const i=indices[l],j=indices[l+1],h=indices[l+2],x=X[i],y=Y[i],u=X[j]-x,v=Y[j]-y,w=X[h]-x,t=Y[h]-y,det=u*t-v*w;
   if(Math.abs(det)<.00001)continue;
   const x0=Math.ceil(Math.min(x,X[j],X[h])),x1=Math.floor(Math.max(x,X[j],X[h])),y1=Math.floor(Math.max(y,Y[j],Y[h]));
   for(let py=Math.ceil(Math.min(y,Y[j],Y[h]));py<=y1;py++)for(let px=x0;px<=x1;px++){
    const p=((px-x)*t-(py-y)*w)/det,q=((py-y)*u-(px-x)*v)/det;
    if(p>=0&&q>=0&&p+q<=1){const depth=Z[i]+p*(Z[j]-Z[i])+q*(Z[h]-Z[i]);
       const layer=local?Math.max(0,Math.min(31,Math.floor(16+32*depth/side))):0;
       const idx=(layer*side+py)*side+px;D[idx]=Math.max(D[idx],depth);}
   }
  }
  for(let i=0;i<N;i++){
   const dot=normals[i*3]*sa*s+normals[i*3+1]*c+normals[i*3+2]*ca*s;
   if(dot<=.08)continue;
   total[i]+=dot;
   const cell=Math.round(Y[i])*side+Math.round(X[i]);
   const layer=local?Math.max(0,Math.min(31,Math.floor(16+32*Z[i]/side))):0;
   for(let b=layer;b<=(local?Math.min(31,layer+2):0);b++){
     const dz=D[cell+b*side*side]-Z[i];
     if(dz>.95/dot){hits[i]+=dot*(local?Math.max(0,1-dz/(side*.074)):1);break;}
   }
  }
 }
 return {counts,bytes:Buffer.from(hits.map((h,i)=>Math.round(255*(1-h/(total[i]||1)))))};
}
async function refreshAll() {
const {MASTER_ASSET_CATALOG}=await import('../src/data/furnishingManifest.ts');
const index={},all=[];let offset=0;
const urls=[...new Set(Object.values(MASTER_ASSET_CATALOG).flatMap(m=>[m.url,...(m.alternateUrls||[])]).filter(u=>u&&fs.existsSync('public'+u)))];
urls.push('/hybrid/heritage-depth.glb','/twobed_v5.glb','/twobed_v5_m.glb');
const reuse=process.argv.includes('--architecture-only');
const previous=reuse?JSON.parse(fs.readFileSync('src/three/visibility.json')):{};
const prior=reuse?fs.readFileSync('public/finish/visibility.bin'):null;
for(const url of urls){
 const local=!url.startsWith('/models/');
 if(!local && previous[url]){
   const old=previous[url],length=old.counts.reduce((a,b)=>a+b,0);
   index[url]={offset,counts:old.counts};
   all.push(prior.subarray(old.offset,old.offset+length));offset+=length;continue;
 }
 try{const {counts,bytes}=bake(await read(url),local?128:Number(process.argv[2]||96),local);index[url]={offset,counts};all.push(bytes);offset+=bytes.length;console.log(url,bytes.length)}
 catch(e){console.error('SKIP',url,e.message)}
}
if(Object.keys(index).length!==urls.length)throw Error('Incomplete bake');
fs.writeFileSync('public/finish/visibility.bin',Buffer.concat(all));
fs.writeFileSync('src/three/visibility.json',JSON.stringify(index));
console.log('done',Object.keys(index).length,offset);

}
if (process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) await refreshAll();
