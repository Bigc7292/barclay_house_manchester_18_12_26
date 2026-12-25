import fs from 'node:fs';
import { addRoofFinish } from './roof-finish.mjs';
import { addFacadeFinish } from './facade-finish.mjs';
import { finishEntrance } from './entrance-finish.mjs';

// Prepare the shared exterior preview; the source GLB remains untouched.
const original=fs.readFileSync('public/hero4c.glb');
const size=original.readUInt32LE(12);
const json=JSON.parse(original.subarray(20,20+size).toString());
const roofIndex=json.materials.findIndex(m=>m.name.startsWith('Roof'));
const roof=json.materials[roofIndex];
roof.pbrMetallicRoughness={baseColorFactor:[.335,.352,.377,1],metallicFactor:0,roughnessFactor:.81};
for(const material of json.materials) {
  if (/^(Portland_stone|Burmantofts_white_glazed_faience)/.test(material.name)) {
    material.pbrMetallicRoughness.baseColorFactor=[.64,.60,.53,1];
  }
}
const enclosure=json.nodes.find(n=>n.name==='HERO_roof_tower');
const dark=json.materials.length;
json.materials.push({name:'Enclosure - dark ribbed finish',pbrMetallicRoughness:{baseColorFactor:[.072,.076,.081,1],metallicFactor:0,roughnessFactor:.68}});
const glass=json.materials.find(m=>m.name.startsWith('Glass'));
glass.pbrMetallicRoughness.roughnessFactor=.22;
const h=Buffer.from(original.subarray(0,20));
fs.mkdirSync('public/hybrid',{recursive:true});
// Maps JS only supports core glTF PBR. Re-centre at the supplied project
// origin in a wrapper node. Do not apply the Cesium transform a second time.
if (json.extensionsRequired?.length ||
    json.extensionsUsed?.some(name=>name!=='KHR_materials_clearcoat')) {
  throw Error('Review GLB extensions before producing the Maps JS sample');
}
for (const material of json.materials) {
  if(material.extensions) {
    delete material.extensions.KHR_materials_clearcoat;
    if(!Object.keys(material.extensions).length) delete material.extensions;
  }
}
delete json.extensionsUsed;
const [east,up,south]=json.nodes.find(n=>n.name==='HERO_body').translation;
const scene=json.scenes[json.scene??0];
scene.nodes=[json.nodes.push({name:'Barclay project origin',children:scene.nodes,translation:[-east,-up,-south]})-1];
const binHeader=Buffer.from(original.subarray(20+size,28+size));
if(binHeader.readUInt32LE(4)!==0x004e4942 || binHeader.readUInt32LE(0)!==original.length-28-size) {
  throw Error('Expected a single GLB binary chunk');
}
const roofBinary=addRoofFinish(json,original.subarray(28+size),roofIndex,dark,enclosure);
const binary=addFacadeFinish(json,roofBinary);
finishEntrance(json);
binHeader.writeUInt32LE(binary.length,0);
const meta=Buffer.from(JSON.stringify(json));
const aligned=Buffer.concat([meta,Buffer.alloc((4-meta.length%4)%4,32)]);
const native=Buffer.concat([h,aligned,binHeader,binary]);
native.writeUInt32LE(native.length,8);
native.writeUInt32LE(aligned.length,12);
fs.writeFileSync('public/hybrid/barclay-maps.glb',native);
await import('./heritage-depth.mjs');
await import('./west-finish.mjs');
await import('./native-exterior.mjs');
await import('./side-rear-geometry.mjs');
await import('./maps-parity-bake.mjs');
// Candidate is generated from the immutable audited source. No default routing change.
const {execFileSync}=await import('node:child_process');
execFileSync(process.execPath,['scripts/maps-parity-bake.mjs','--geometry-review'],{stdio:'inherit'});

execFileSync(process.execPath,['scripts/maps-parity-bake.mjs','--protected-front-review'],{stdio:'inherit'});

execFileSync(process.execPath,['scripts/native-side-rear-palette.mjs'],{stdio:'inherit'});

execFileSync(process.execPath,['scripts/native-cache-review-alias.mjs'],{stdio:'inherit'});
