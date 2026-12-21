import fs from 'node:fs';

const source = fs.readFileSync('public/stage/plain.glb');
const jsonEnd = 20 + source.readUInt32LE(12);
const doc = JSON.parse(source.subarray(20, jsonEnd));
const upper = /^(Burmantofts|Dressed stone courses\.001$|F04 carved faience$)/;

// Native Maps renders the Blender material packing differently from Three.js.
// Keep geometry byte-identical and use a restrained core PBR surface finish only
// on the detailed street-facing courses/panels; retain the rest of the model.`n// Use an untextured PBR factor: the tinted texture looked too golden in Maps.
let updated = 0;
for (const [i, material] of doc.materials.entries()) {
  if (!upper.test(material.name)) continue;
  material.pbrMetallicRoughness = {
    baseColorFactor: [.73, .69, .61, 1],
    roughnessFactor: .71,
    metallicFactor: 0,
  };
  delete material.normalTexture;
  for (const mesh of doc.meshes) {
    for (const primitive of mesh.primitives) {
      if (primitive.material !== i) continue;
      delete primitive.attributes.COLOR_0;
      delete primitive.attributes.TANGENT;
      updated++;
    }
  }
}
if (!updated) throw Error('Native façade materials not found');

const rawJson = Buffer.from(JSON.stringify(doc));
const json = Buffer.concat([rawJson, Buffer.alloc((4 - rawJson.length % 4) % 4, 0x20)]);
const header = Buffer.from(source.subarray(0, 20));
header.writeUInt32LE(json.length, 12);
header.writeUInt32LE(header.length + json.length + source.length - jsonEnd, 8);
fs.writeFileSync('public/hybrid/project-current.glb', Buffer.concat([header, json, source.subarray(jsonEnd)]));
