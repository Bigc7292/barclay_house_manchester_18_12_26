import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {assertNativeAsset,attachReplacement,anchor,footprint} from './nativeReplacement';
import {BARCLAY_FOOTPRINT_XZ, BARCLAY_ORIGIN} from '../data/barclayGeo';

class TestElement extends EventTarget{
  removed=false;
  constructor(public options:unknown){super()}
  remove(){this.removed=true}
}
function harness(){
 const children: TestElement[]=[];
 const map={append:(...elements:TestElement[])=>children.push(...elements)} as unknown as HTMLElement;
 const lib={FlattenerElement:TestElement,Model3DElement:TestElement} as unknown as google.maps.Maps3DLibrary;
 return {map,children,lib};
}
test('native model retains the project geometry, recentres once and uses core PBR',()=>{
 const b=readFileSync('public/hybrid/barclay-maps.glb');
 const source=readFileSync('public/hero4c.glb');
 assertNativeAsset(Uint8Array.from(b).buffer);
 const d=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
 assert.equal(JSON.stringify(d).includes('"extensions"'),false);
 const originalBin=source.subarray(28+source.readUInt32LE(12));
 const newBin=b.subarray(28+b.readUInt32LE(12));
 assert.deepEqual(newBin.subarray(0,originalBin.length),originalBin);
 assert.equal(b.readUInt32LE(20+b.readUInt32LE(12)),newBin.length);
 assert.ok(newBin.length-originalBin.length < 256*1024);
 const finishes=d.materials.map((m:{name:string})=>m.name).filter((n:string)=>n.startsWith('Roof') || n.startsWith('Enclosure -'));
 assert.equal(finishes.length,2);
 for(const name of finishes) {
   const material=d.materials.findIndex((m:{name:string})=>m.name===name);
   const texture=d.textures[d.materials[material].pbrMetallicRoughness.baseColorTexture.index];
   const image=d.images[texture.source];
   assert.equal(image.mimeType,'image/png');
   const view=d.bufferViews[image.bufferView];
   assert.equal(newBin.subarray(view.byteOffset,view.byteOffset+8).toString('hex'),'89504e470d0a1a0a');
   const primitives=d.meshes.flatMap((m:{primitives:{material:number,attributes:Record<string,number>}[]})=>m.primitives).filter((p:{material:number})=>p.material===material);
   assert.ok(primitives.length>0);
   for(const p of primitives) {
     const uv=d.accessors[p.attributes.TEXCOORD_0];
     assert.equal(uv.type,'VEC2');
     assert.equal(uv.count,d.accessors[p.attributes.POSITION].count);
   }
 }
 const root=d.nodes[d.scenes[d.scene??0].nodes[0]];
 const body=d.nodes.find((n:{name:string})=>n.name==='HERO_body');
 assert.ok(root.children.includes(d.nodes.indexOf(body)));
 assert.deepEqual(root.translation.map((a:number,i:number)=>a+body.translation[i]),[0,0,0]);
 assert.throws(()=>assertNativeAsset(Uint8Array.from(source).buffer));
 assert.throws(()=>assertNativeAsset(new ArrayBuffer(8)));
});
test('native map mock adds independent house and matching 13-corner mask and restores both',()=>{
 const {map,children,lib}=harness();
 const detach=attachReplacement(map,lib,'https://example.invalid/model.glb',()=>assert.fail());
 assert.equal(children.length,2);
 assert.deepEqual(children[0].options,{src:'https://example.invalid/model.glb',position:anchor,altitudeMode:'CLAMP_TO_GROUND',orientation:{heading:0,tilt:270,roll:0},scale:1});
 assert.deepEqual(children[1].options,{path:footprint});
 assert.equal(footprint.length,13);
 for(const [i,p] of footprint.entries()){
   const [x,z]=BARCLAY_FOOTPRINT_XZ[i];
   assert.ok(Math.abs((p.lng-BARCLAY_ORIGIN.lng)*111320*Math.cos(BARCLAY_ORIGIN.lat*Math.PI/180)-x)<1e-6);
   assert.ok(Math.abs((p.lat-BARCLAY_ORIGIN.lat)*111290+z)<1e-6);
 }
 detach();detach();
 assert.ok(children.every(x=>x.removed));
});
test('native map mock reverts on model or flattener errors',()=>{
 for(const i of [0,1]){
 const {map,children,lib}=harness();let failures=0;
 attachReplacement(map,lib,'https://example.invalid/model.glb',()=>failures++);
 children[i].dispatchEvent(new Event('gmp-error'));
 children[i].dispatchEvent(new Event('error'));
 assert.equal(failures,1);
 assert.ok(children.every(x=>x.removed));
 }
});
test('missing native API does not change the mock map',()=>{
 const {map,children}=harness();
 assert.throws(()=>attachReplacement(map,{} as google.maps.Maps3DLibrary,'',()=>{}));
 assert.equal(children.length,0);
});
