import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { Vector3, Quaternion } from 'three';
import { BARCLAY_FOOTPRINT_XZ, localXZToLatLng } from '../data/barclayGeo';
import { exteriorReleaseFiles } from '../three/exteriorRelease';
import { anchor, assertNativeAsset, mapModelOrientation, nativeAsset } from './nativeReplacement';

const nativeProjectAsset = "/hybrid/project-weathered-all-v3.glb";
const parse = (path: string) => {
  const bytes = readFileSync('public' + path);
  assertNativeAsset(Uint8Array.from(bytes).buffer);
  return JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
};

test('native Maps preserves the exact Building geometry and only grades the façade and existing glazing', () => {
  const scene = parse(nativeProjectAsset);
  assert.equal(createHash('sha256').update(readFileSync('public'+nativeProjectAsset)).digest('hex'),
    '3647dc3765715bdf90d41fe475f7e1233f2f9efebab3cdd2a4896479c1e0c0e1');
  const path = exteriorReleaseFiles.model[0];
  const building = parse(path);
  const bin = (name:string) => {
    const b=readFileSync('public'+name);
    return b.subarray(20+b.readUInt32LE(12));
  };
  assert.ok(bin(nativeProjectAsset).subarray(8,bin(path).length).equals(bin(path).subarray(8)), 'all geometry and embedded image bytes unchanged');
  assert.deepEqual(scene.nodes,building.nodes);
  assert.deepEqual(scene.scenes,building.scenes);
  assert.deepEqual(scene.accessors.slice(0,building.accessors.length),building.accessors);
  assert.deepEqual(scene.bufferViews.slice(0,building.bufferViews.length),building.bufferViews);
  assert.deepEqual(scene.images.slice(0,building.images.length),building.images);
  assert.equal(scene.images.length,building.images.length+6);
  const atlas=scene.images[building.images.length];
  assert.equal(atlas.name,'Front masonry rain patina');
  assert.equal(atlas.mimeType,'image/jpeg');
  const atlasIndex=building.textures.length;
  assert.equal(scene.textures[atlasIndex].source,building.images.length);
  assert.equal(scene.bufferViews[atlas.bufferView].byteOffset,bin(path).length-8);
  assert.ok(scene.bufferViews[atlas.bufferView].byteLength<350_000);
  const mapped=/^(Burmantofts_white_glazed_faience\.001(?: \/ indicative ashlar joints)?|Dressed stone courses(?:\.001)?)$/;
  const changed=new Set<number>();
  const weathered=[12,13,14,20];
  for(const [i,material] of building.materials.entries()){
    if(!/^(Burmantofts|Dressed stone courses\.001$|F04 carved faience$)/.test(material.name)){
      if(/^(MAT_Arch_Rustication|MAT_Facade_Limestone|Portland[ _]stone\b|Dressed stone courses$)/.test(material.name)){
        const expected=structuredClone(material);
        const base=expected.pbrMetallicRoughness.baseColorFactor??[1,1,1,1];
        expected.pbrMetallicRoughness.baseColorFactor=[.945*base[0],.96*base[1],.98*base[2],base[3]];
        if(material.name==='Dressed stone courses'){
          expected.pbrMetallicRoughness.baseColorFactor=[.74,.713,.656,1];
          expected.pbrMetallicRoughness.baseColorTexture={index:atlasIndex};
        }
        assert.deepEqual(scene.materials[i],expected);
      }else if(weathered.includes(i)){
        const expected=structuredClone(material);
        const index=building.textures.length+1+weathered.indexOf(i);
        expected.pbrMetallicRoughness.baseColorTexture={index,texCoord:1};
        assert.equal(scene.images[scene.textures[index].source].name,'Elevation-local weather / '+material.name);
        assert.deepEqual(scene.materials[i],expected);
      }else if(/^Entrance (plaster within recess|recess, in shadow)$/.test(material.name)){
        assert.deepEqual(scene.materials[i],{...material,emissiveFactor:[.12,.060,.021]});
      }else if(material.name==='Lettering_gilt.001'){
        assert.deepEqual(scene.materials[i],{...material,emissiveFactor:[.24,.126,.048]});
      }else if(material.name==='Tarnished glazing-came metal'){
        assert.deepEqual(scene.materials[i],{...material,emissiveFactor:[.15,.075,.026]});
      }else{
        assert.deepEqual(scene.materials[i],material);
      }
      continue;
    }
    changed.add(i);
    assert.equal(scene.materials[i].normalTexture,undefined);
    assert.deepEqual(scene.materials[i].pbrMetallicRoughness,{
      baseColorFactor:[.77,.746,.70,1],roughnessFactor:.71,metallicFactor:0,
      ...(mapped.test(material.name)?{baseColorTexture:{index:atlasIndex}}:{}),
    });
  }
  assert.ok(changed.size>0);
  for(const [i,mesh] of building.meshes.entries()){
    for(const [j,primitive] of mesh.primitives.entries()){
      const expected=structuredClone(primitive);
      if(changed.has(primitive.material)){
        delete expected.attributes.COLOR_0;
        delete expected.attributes.TANGENT;
      }
      if(mapped.test(building.materials[primitive.material].name)){
        delete expected.attributes.TANGENT;
        const uvIndex=scene.meshes[i].primitives[j].attributes.TEXCOORD_0;
        const uv=scene.accessors[uvIndex];
        assert.ok(uvIndex>=building.accessors.length);
        assert.deepEqual([uv.type,uv.componentType,uv.count],
          ['VEC2',5126,building.accessors[primitive.attributes.POSITION].count]);
        const buffer=bin(nativeProjectAsset);
        const offset=8+scene.bufferViews[uv.bufferView].byteOffset;
        for(let k=0;k<uv.count*2;k++){
          const coord=buffer.readFloatLE(offset+k*4);
          assert.ok(coord>0 && coord<1,'patina UV stays inside front elevation');
        }
        expected.attributes.TEXCOORD_0=uvIndex;
      }
      if(weathered.includes(primitive.material)){
        const uvIndex=scene.meshes[i].primitives[j].attributes.TEXCOORD_1;
        const uv=scene.accessors[uvIndex];
        assert.ok(uvIndex>=building.accessors.length);
        assert.deepEqual([uv.type,uv.componentType,uv.count],
          ['VEC2',5126,building.accessors[primitive.attributes.POSITION].count]);
        const buf=bin(nativeProjectAsset),offset=8+scene.bufferViews[uv.bufferView].byteOffset;
        for(let k=0;k<uv.count*2;k++){
          const coord=buf.readFloatLE(offset+k*4);
          assert.ok(coord>0&&coord<1,'all-elevation UV is bounded');
        }
        expected.attributes.TEXCOORD_1=uvIndex;
      }
      if(building.materials[primitive.material].name==='Glass_dark'){
        const node=building.nodes.find((item:{mesh?:number})=>item.mesh===i);
        assert.match(node.name,/^Window_0[1-5]_glass$/);
        const bank=Array.from(node.name as string).reduce((hash,c)=>(hash*31+c.charCodeAt(0))>>>0,0)%3;
        expected.material=building.materials.length+bank;
        const appearance=scene.materials[expected.material];
        const glow=[.055,.73,1.65][bank]/1.65;
        assert.deepEqual(appearance.emissiveFactor,[glow,glow*.60,glow*.30]);
        assert.equal(appearance.pbrMetallicRoughness.metallicFactor,0);
        const image=scene.images[scene.textures[appearance.emissiveTexture.index].source];
        assert.equal(image.mimeType,'image/png');
        assert.equal(image.bufferView,scene.bufferViews.length-1);
        assert.equal(scene.bufferViews[image.bufferView].byteOffset+scene.bufferViews[image.bufferView].byteLength+
          ((4-scene.bufferViews[image.bufferView].byteLength%4)%4),bin(nativeProjectAsset).length-8);
      }
      assert.deepEqual(scene.meshes[i].primitives[j],expected);
    }
  }
  assert.ok(scene.images.every((image: { mimeType: string; bufferView?: number }) =>
    Number.isInteger(image.bufferView) && /^(image\/jpeg|image\/png)$/.test(image.mimeType)));
  const arch = scene.nodes.find((node: { name: string }) => node.name === 'HERO_voussoir_046');
  const infill = scene.meshes[arch.mesh].primitives.at(-1);
  assert.equal(scene.materials[infill.material].name, 'MAT_Arch_Rustication');
  assert.equal(scene.accessors[infill.indices].count, 30, 'all five pinhole patches included');
  for (const name of ['EntranceMarkedHistorical', 'HERO_roof_tower', 'HERO_side_block_base']) {
    assert.ok(Number.isInteger(scene.nodes.find((node: { name: string }) => node.name === name)?.mesh), name);
  }
});

test('current release is registered once at the existing native Maps anchor', () => {
  const current = parse(nativeProjectAsset);
  const legacy = parse(nativeAsset);
  const named = (doc: typeof current, name: string) => doc.nodes.find((node: { name: string }) => node.name === name);
  const origin = named(current, 'Barclay project origin');
  const body = named(current, 'HERO_body');
  const portal = named(current, 'EntranceMarkedHistorical');
  const activeRoots = current.scenes[current.scene ?? 0].nodes;
  assert.ok(activeRoots.includes(current.nodes.indexOf(origin)));
  assert.ok(activeRoots.includes(current.nodes.indexOf(portal)), 'portal coordinates are already map-local');
  assert.ok(origin.children.includes(current.nodes.indexOf(body)));
  assert.deepEqual(origin.translation, named(legacy, 'Barclay project origin').translation);
  assert.deepEqual(origin.translation.map((n: number, i: number) => n + body.translation[i]), [0, 0, 0]);
  assert.deepEqual(anchor, { lat: 53.47415, lng: -2.24419 });
  assert.deepEqual(mapModelOrientation, { heading: 0, tilt: 270, roll: 0 });

  // Entrance geometry uses the same local-to-world street baseline as the mapped footprint.
  const [start, end] = BARCLAY_FOOTPRINT_XZ;
  const dx = end[0] - start[0], dz = end[1] - start[1];
  const [x, , z] = portal.translation;
  assert.ok(Math.hypot(x - start[0], z - start[1]) < 1e-5);
  const east = new Vector3(1, 0, 0).applyQuaternion(new Quaternion(...portal.rotation));
  assert.ok(east.distanceTo(new Vector3(dx, 0, dz).normalize()) < 3e-4);
  const westCorner = localXZToLatLng(x, z);
  assert.ok(westCorner.lat < anchor.lat && westCorner.lng < anchor.lng);
});
