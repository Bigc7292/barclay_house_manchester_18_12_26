import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import manifest from './externalFirstManifest.json';
const root=new URL('../../public/review-external-first/',import.meta.url);
function read(name:string){const bytes=fs.readFileSync(new URL(name,root)), len=bytes.readUInt32LE(12), j=JSON.parse(bytes.subarray(20,20+len).toString()), bin=bytes.subarray(28+len); return {bytes,j,bin};}
function indices(g:ReturnType<typeof read>,id:number){const a=g.j.accessors[id],v=g.j.bufferViews[a.bufferView],o=(a.byteOffset??0)+(v.byteOffset??0),size=a.componentType===5125?4:2;return Array.from({length:a.count},(_,i)=>size===4?g.bin.readUInt32LE(o+i*4):g.bin.readUInt16LE(o+i*2));}
function floats(g:ReturnType<typeof read>,id:number,dim:number){const a=g.j.accessors[id],v=g.j.bufferViews[a.bufferView],o=(a.byteOffset??0)+(v.byteOffset??0),stride=v.byteStride??dim*4;assert.equal(a.componentType,5126);return Array.from({length:a.count},(_,i)=>Array.from({length:dim},(_,k)=>g.bin.readFloatLE(o+i*stride+k*4)));}
const sha=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
test('East E1 derivative only replaces the two registered skin triangles and retains source buffers and descriptors',()=>{
 const a=read('upper-exterior-registration-review.glb'), b=read('upper-registration-e1-review.glb'); assert.equal(sha(a.bytes),'498cfc47f31dc1811e2df96984310157a7564d9d5a39e451efda8738258d75af');assert.equal(sha(b.bytes),'054b5de6f78b469cb9f4d0312a857a050aa60bad0be76ac3b1765e9338f09b28');assert.equal(b.bytes.length,6687656);
 const add=manifest.add.filter(x=>x.url.endsWith('/upper-registration-e1-review.glb'));assert.equal(add.length,1);assert.deepEqual(add[0],{url:'/review-external-first/upper-registration-e1-review.glb',sha256:sha(b.bytes),bytes:b.bytes.length});assert.ok(!manifest.add.some(x=>x.url.endsWith('/upper-exterior-registration-review.glb')));
 assert.deepEqual(b.bin.subarray(0,a.j.buffers[0].byteLength),a.bin.subarray(0,a.j.buffers[0].byteLength));
 for(const key of ['nodes','accessors','bufferViews','materials','images','textures','samplers'])assert.deepEqual(b.j[key].slice(0,a.j[key].length),a.j[key]);
 assert.equal(a.j.meshes.length,39);assert.equal(b.j.meshes.length,44);assert.deepEqual(b.j.meshes.slice(0,38),a.j.meshes.slice(0,38));
 const s=a.j.meshes[38].primitives[0],t=b.j.meshes[38].primitives[0];assert.deepEqual({...t,indices:s.indices},s);assert.equal(a.j.meshes[38].name,b.j.meshes[38].name);
 const old=indices(a,s.indices),now=indices(b,t.indices); assert.equal(old.length,24);assert.deepEqual(now,[...old.slice(0,12),...old.slice(18)]);
 assert.equal(b.j.nodes.length,a.j.nodes.length+5);assert.deepEqual(b.j.scenes[0].nodes,[...a.j.scenes[0].nodes,39,40,41,42,43]);
});
test('single east W/F3/37 geometry contains exactly 192 nondegenerate triangles, no other window IDs',()=>{
 const b=read('upper-registration-e1-review.glb');let count=0;const names=b.j.nodes.slice(39).map((x:any)=>x.name);assert.equal(names.length,5);assert.ok(names.every((n:string)=>n.startsWith('East reentrant W-F3-37 ')));
 const seen=new Set<string>();
 for(const m of b.j.meshes.slice(39))for(const p of m.primitives){const pos=floats(b,p.attributes.POSITION,3),uv=floats(b,p.attributes.TEXCOORD_0,2),ix=indices(b,p.indices);for(let i=0;i<ix.length;i+=3){const ids=ix.slice(i,i+3),[u,v,w]=ids.map(j=>pos[j]); const a=v.map((d,j)=>d-u[j]),c=w.map((d,j)=>d-u[j]); const cross=[a[1]*c[2]-a[2]*c[1],a[2]*c[0]-a[0]*c[2],a[0]*c[1]-a[1]*c[0]];assert.ok(Math.hypot(...cross)>1e-8);const [x,y,z]=ids.map(j=>uv[j]);assert.ok(Math.abs((y[0]-x[0])*(z[1]-x[1])-(y[1]-x[1])*(z[0]-x[0]))>1e-9);const key=[u,v,w].map(v=>v.join(',')).sort().join(';');assert.ok(!seen.has(key));seen.add(key);count++;}}
 assert.equal(count,192);
});
