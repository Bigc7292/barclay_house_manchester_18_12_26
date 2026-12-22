import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {Texture} from 'three';
const root='public/models/barclay-house/lighting-art-decor/polyhaven/brass_candleholders';
const doc=JSON.parse(fs.readFileSync(path.join(root,'brass_candleholders_1k.gltf')));
doc.buffers[0].uri='data:application/octet-stream;base64,'+fs.readFileSync(path.join(root,'brass_candleholders.bin')).toString('base64');
globalThis.ProgressEvent??=class{};
const load=async raw=>{
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 // Do not simulate texture appearance; only avoid network/DOM for the real glTF geometry decoder.
 loader.register(()=>({name:'offline-test-texture-placeholders',loadTexture:()=>Promise.resolve(new Texture())}));
 return (await loader.parseAsync(raw,'http://offline.invalid/models/')).scene;
};
const arr=b=>Uint8Array.from(b).buffer;
const info=async (data)=>{
 const root=await load(data);root.updateMatrixWorld(true);
 const meshes=[];
 root.traverse(o=>{if(o.isMesh)meshes.push({matrix:Array.from(o.matrixWorld.elements),positions:o.geometry.attributes.position.array,normals:o.geometry.attributes.normal.array,uv:o.geometry.attributes.uv.array,index:o.geometry.index.array,material:o.material.name});});
 assert.equal(meshes.length,7);
 return meshes;
};
const original=await info(JSON.stringify(doc));
const loss=await info(arr(fs.readFileSync(path.join(process.argv[2],'lossless.glb'))));
const lod=await info(arr(fs.readFileSync(path.join(process.argv[2],'lod.glb'))));
assert.deepEqual(original,loss);
const tris=ms=>ms.reduce((n,m)=>n+m.index.length/3,0);
for(let i=0;i<7;i++){assert.deepEqual(original[i].matrix,lod[i].matrix);assert.equal(original[i].material,lod[i].material);}
console.log(JSON.stringify({fullOriginal:tris(original),lossless:tris(loss),lod:tris(lod),originalVsLosslessAttributesIndicesAndTransformsExact:true,lodMaterialsTransformsEqual:true,images:'placeholder in test; source URIs verified independently'}));
