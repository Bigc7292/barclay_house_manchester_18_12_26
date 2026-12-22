import fs from 'node:fs';

const source = fs.readFileSync('public/stage/plain.glb');
const jsonEnd = 20 + source.readUInt32LE(12);
const doc = JSON.parse(source.subarray(20, jsonEnd));
const originalBin = source.subarray(jsonEnd + 8);
const upper = /^(Burmantofts|Dressed stone courses\.001$|F04 carved faience$)/;
const lower = /^(MAT_Arch_Rustication|MAT_Facade_Limestone|Portland[ _]stone\b|Dressed stone courses$)/;
const portal = /^Entrance (plaster within recess|recess, in shadow)$/;

function scaleDiffuse(material, grade) {
  const pbr = material.pbrMetallicRoughness ??= {};
  const base = pbr.baseColorFactor ?? [1, 1, 1, 1];
  pbr.baseColorFactor = [...grade.map((scale, i) => scale * base[i]), base[3]];
}

// Native Maps renders the Blender material packing differently from Three.js.
// Photo-reference daylight candidate: pale buff faience above limestone.
// Preserve the limestone texture and keep window/entrance lighting separate.
// Do not tint Google imagery, surroundings, roof, frame metal or canal render.
let updated = 0;
for (const [i, material] of doc.materials.entries()) {
  if (!upper.test(material.name)) {
    if (lower.test(material.name)) scaleDiffuse(material, [.945, .96, .98]);
    if (portal.test(material.name)) material.emissiveFactor = [.12, .060, .021];
    // Existing portal-only materials: lettering and the narrow transom grille,
    // not the profiles, masonry relief or entire door surround.
    if (material.name==='Lettering_gilt.001') material.emissiveFactor = [.24, .126, .048];
    if (material.name==='Tarnished glazing-came metal') material.emissiveFactor = [.15, .075, .026];
    continue;
  }
  material.pbrMetallicRoughness = {
    baseColorFactor: [.77, .746, .70, 1],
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
if (!updated) throw Error('Native facade materials not found');

// Bake the existing window texture's warm/cool discriminator offline. Here, wire
// it as one core emissive mask. Retain original glass reflections at low strength
// and vary glow using the same stable bank-name hash as the standalone viewer.
const glassIndex = doc.materials.findIndex(material => material.name === 'Glass_dark');
const glass = doc.materials[glassIndex];
if (!glass) throw Error('Native window glass not found');
const mask = fs.readFileSync(new URL('./assets/native-window-warm-mask.png', import.meta.url));
const alignedMask = Buffer.concat([mask, Buffer.alloc((4 - mask.length % 4) % 4)]);
const bufferView = doc.bufferViews.push({buffer:0,byteOffset:originalBin.length,byteLength:mask.length}) - 1;
const image = doc.images.push({name:'Night warmth mask from the existing glass texture',mimeType:'image/png',bufferView}) - 1;
const sampler = doc.textures[glass.pbrMetallicRoughness.baseColorTexture.index].sampler;
const index = doc.textures.push({sampler,source:image}) - 1;
const variants = [[.17,.055],[.235,.73],[.28,1.65]].map(([roughness, intensity], bank) => {
  const weight = intensity / 1.65;
  return doc.materials.push({
    ...glass,
    name: 'Glass_dark / map night bank ' + bank,
    pbrMetallicRoughness: {
      ...glass.pbrMetallicRoughness,
      baseColorFactor: [.39, .41, .43, 1],
      roughnessFactor: roughness,
      metallicFactor: 0,
    },
    emissiveTexture:{index},
    emissiveFactor:[weight, .60*weight, .30*weight],
  }) - 1;
});
const assigned = new Set();
for (const node of doc.nodes) {
  for (const primitive of doc.meshes[node.mesh]?.primitives ?? []) {
    if (primitive.material !== glassIndex) continue;
    if (!/^Window_0[1-5]_glass$/.test(node.name)) throw Error('Review new glass bank '+node.name);
    const bank = Array.from(node.name).reduce((hash,c)=>(hash*31+c.charCodeAt(0))>>>0,0) % 3;
    primitive.material = variants[bank];
    assigned.add(node.name);
  }
}
if (assigned.size!==5) throw Error('Expected all five native glass banks');

const binary = Buffer.concat([originalBin, alignedMask]);
doc.buffers[0].byteLength=binary.length;
const rawJson = Buffer.from(JSON.stringify(doc));
const json = Buffer.concat([rawJson, Buffer.alloc((4 - rawJson.length % 4) % 4, 0x20)]);
const header = Buffer.from(source.subarray(0, 20));
const chunk = Buffer.from(source.subarray(jsonEnd,jsonEnd+8));
chunk.writeUInt32LE(binary.length,0);
header.writeUInt32LE(json.length, 12);
header.writeUInt32LE(header.length + json.length + chunk.length + binary.length, 8);
fs.writeFileSync('public/hybrid/project-reference-stone-v1.glb', Buffer.concat([header, json, chunk, binary]));
