import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {canonicalNativeAssetForSearch,geometryReviewAsset,geometryReviewIntegrity,assertNativeAsset,preflightNativeAsset,anchor,mapModelOrientation} from './nativeReplacement';
import {projectSceneReady} from './nativeStartup';
import {Matrix4,Vector3,Quaternion} from 'three';
const hash=(b:Buffer)=>createHash('sha256').update(b).digest('hex');
function unpack(path:string){const raw=readFileSync(path),end=28+raw.readUInt32LE(12);assertNativeAsset(Uint8Array.from(raw).buffer);return {raw,j:JSON.parse(raw.toString('utf8',20,end-8)),bin:raw.subarray(end),end};}
const prior=unpack('public'+canonicalNativeAssetForSearch('?nativeCombinedReview=0').path);
const base=unpack('public/hybrid/canonical-review/native-scene-v3-packed.glb');
const neutral=unpack('assets-handoff/native-parity/native-scene-v3-west-granite3gf-oriels-neutral-r4-eed6a92ae115.glb');
const review=unpack('public'+geometryReviewAsset.path);
function ix(x:ReturnType<typeof unpack>,p:any){const a=x.j.accessors[p.indices],v=x.j.bufferViews[a.bufferView];const size=a.componentType===5121?1:a.componentType===5123?2:4,off=(v.byteOffset??0)+(a.byteOffset??0);return Array.from({length:a.count/3},(_,i)=>[0,1,2].map(k=>x.bin.readUIntLE(off+(3*i+k)*size,size)).join(','));}
function bounds(x:ReturnType<typeof unpack>){const lo=new Vector3(Infinity,Infinity,Infinity),hi=new Vector3(-Infinity,-Infinity,-Infinity);let meshes=0,triangles=0;function visit(id:number,world:Matrix4){const n=x.j.nodes[id],local=n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(new Vector3(...(n.translation??[0,0,0])),new Quaternion(...(n.rotation??[0,0,0,1])),new Vector3(...(n.scale??[1,1,1])));const m=world.clone().multiply(local);if(n.mesh!==undefined){meshes++;for(const p of x.j.meshes[n.mesh].primitives){const a=x.j.accessors[p.attributes.POSITION],v=x.j.bufferViews[a.bufferView];const off=(v.byteOffset??0)+(a.byteOffset??0);for(const tri of ix(x,p)){triangles++;for(const index of tri.split(',').map(Number)){const o=off+index*(v.byteStride??12);const pt=new Vector3(x.bin.readFloatLE(o),x.bin.readFloatLE(o+4),x.bin.readFloatLE(o+8)).applyMatrix4(m);assert.ok(pt.toArray().every(Number.isFinite));lo.min(pt);hi.max(pt);}}}}for(const c of n.children??[])visit(c,m);}for(const r of x.j.scenes[x.j.scene??0].nodes)visit(r,new Matrix4());return {lo:lo.toArray(),hi:hi.toArray(),meshes,triangles};}
test('prior geometry review and explicit old/legacy rollback routes remain exact',()=>{
 assert.equal(hash(prior.raw),'dd6e5eea3ccf3f5acaa354ce59d86c0e1b2254e7833e2be340797011ec7caea1');
 assert.deepEqual(canonicalNativeAssetForSearch('?space=map3d&nativeCombinedReview=1'),geometryReviewAsset);
 for(const q of ['?nativeCombinedReview=0','?nativeCombinedReview=1&nativeCombinedReview=1','?nativeCombinedReview=true','?nativeCombinedReview=1&nativeWestReview=1'])assert.deepEqual(canonicalNativeAssetForSearch(q),canonicalNativeAssetForSearch('?nativeCombinedReview=0'));
 assert.deepEqual(canonicalNativeAssetForSearch('?canonicalOriginal&nativeCombinedReview=1'),canonicalNativeAssetForSearch('?canonicalOriginal'));
});
test('exact neutral r4 geometry, calibrated production descriptors, no native image/anchor drift',()=>{
 assert.equal(hash(neutral.raw),'eed6a92ae115d6a68937f48b5b0c7eecd4869591222b129b95e80faaae1e9676');
 assert.equal(hash(review.raw),geometryReviewIntegrity.sha256);assert.equal(review.raw.length,geometryReviewAsset.bytes);
 assert.equal(review.end,402264);assert.equal(hash(review.raw.subarray(0,geometryReviewAsset.rangeBytes)),geometryReviewIntegrity.rangeSha256);
 assert.ok(neutral.bin.subarray(0,base.bin.length).equals(base.bin));assert.ok(review.bin.subarray(0,neutral.bin.length).equals(neutral.bin));
 for(const k of ['nodes','scenes','images','textures','samplers'])assert.deepEqual(review.j[k],neutral.j[k]);
 for(const k of ['bufferViews','accessors'])assert.equal(JSON.stringify(review.j[k].slice(0,neutral.j[k].length)),JSON.stringify(neutral.j[k])); // JSON signed zero is numerically identical
 // Prior 71484 model's calibrated original 64 materials remain descriptor-exact.
 assert.deepEqual(review.j.materials.slice(0,64),prior.j.materials.slice(0,64));
 assert.deepEqual(review.j.materials.slice(102),prior.j.materials.slice(64));
 // Every triangle tuple, attribute and ownership group remains exact to audited r4; only west material split indexes may append.
 for(const [mi,mesh] of neutral.j.meshes.entries()){
  const actual:Record<string,string[]>={},expected:Record<string,string[]>={};
  const key=(p:any,m:number)=>JSON.stringify([p.attributes,m,p.mode??4]);
  for(const p of mesh.primitives){(expected[key(p,p.material)]??=[]).push(...ix(neutral,p));}
  for(const p of review.j.meshes[mi].primitives){const mat=p.material;let source=mat;if(mat>=102){const name=review.j.materials[mat].name.replace(' / west 71484c1',''), tuples=new Set(ix(review,p));const matching=mesh.primitives.filter((x:any)=>neutral.j.materials[x.material].name===name&&JSON.stringify(x.attributes)===JSON.stringify(p.attributes)&&[...tuples].every(t=>ix(neutral,x).includes(t)));assert.equal(matching.length,1,`west source mesh ${mi}`);source=matching[0].material;}(actual[key(p,source)]??=[]).push(...ix(review,p));}
  for(const list of Object.values(actual))list.sort();for(const list of Object.values(expected))list.sort();assert.deepEqual(actual,expected,`mesh ${mi}`);
 }
 const n=bounds(neutral),r=bounds(review);assert.deepEqual(r,n);const old=bounds(prior);assert.deepEqual(r.lo,old.lo);assert.deepEqual(r.hi,old.hi);assert.equal(r.meshes,227);assert.equal(r.triangles,157336);
 assert.deepEqual(anchor,{lat:53.47415,lng:-2.24419});assert.deepEqual(mapModelOrientation,{heading:0,tilt:270,roll:0});
 console.log('geometry bounds',JSON.stringify(r),'prior',JSON.stringify(old));
});
test('metadata probe validates exact prefix and SDK readiness requires later full selected bytes',async t=>{
 const url='https://example.test'+geometryReviewAsset.path,signal=new AbortController().signal,r=geometryReviewAsset.rangeBytes;
 const partial=new Response(Uint8Array.from(review.raw.subarray(0,r)),{status:206,headers:{'Content-Range':`bytes 0-${r-1}/${review.raw.length}`}});
 const f=t.mock.method(globalThis,'fetch',async()=>partial);
 assert.equal(await preflightNativeAsset(url,signal,r,geometryReviewIntegrity),review.raw.length);assert.equal(f.mock.callCount(),1);
 f.mock.restore();
 const invalid=Buffer.from(review.raw);invalid[invalid.length-1]^=1;
 t.mock.method(globalThis,'fetch',async()=>new Response(Uint8Array.from(invalid),{status:200}));
 await assert.rejects(preflightNativeAsset(url,signal,r,geometryReviewIntegrity),/digest mismatch/);
 const entry={name:url,initiatorType:'xmlhttprequest',responseEnd:3,decodedBodySize:review.raw.length,responseStatus:200};
 assert.ok(projectSceneReady(entry,url,1,4,review.raw.length));assert.equal(projectSceneReady({...entry,decodedBodySize:r,responseStatus:206},url,1,4,review.raw.length),false);
});
