import fs from 'node:fs';

// Material-only sample. All original geometry and original GLB bytes retained.
const original=fs.readFileSync('public/hero4c.glb');
const size=original.readUInt32LE(12);
const json=JSON.parse(original.subarray(20,20+size).toString());
const roof=json.materials.find(m=>m.name.startsWith('Roof'));
roof.pbrMetallicRoughness={baseColorFactor:[.285,.311,.350,1],metallicFactor:0,roughnessFactor:.82};
const enclosure=json.nodes.find(n=>n.name==='HERO_roof_tower');
const dark=json.materials.length;
json.materials.push({name:'Enclosure - dark visual sample',pbrMetallicRoughness:{baseColorFactor:[.025,.028,.033,1],metallicFactor:0,roughnessFactor:.68}});
const newMesh=structuredClone(json.meshes[enclosure.mesh]);
newMesh.primitives.forEach(p=>p.material=dark);
enclosure.mesh=json.meshes.push(newMesh)-1;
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
const meta=Buffer.from(JSON.stringify(json));
const aligned=Buffer.concat([meta,Buffer.alloc((4-meta.length%4)%4,32)]);
const native=Buffer.concat([h,aligned,original.subarray(20+size)]);
native.writeUInt32LE(native.length,8);
native.writeUInt32LE(aligned.length,12);
fs.writeFileSync('public/hybrid/barclay-maps.glb',native);
