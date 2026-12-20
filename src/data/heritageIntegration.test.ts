import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {BARCLAY_INTERIOR_SPACES} from './interiorSpaces';
import {assertNativeAsset, nativeAsset} from '../utils/nativeReplacement';

test('the shared exterior contains the reviewed stone, roof, door and glazing', () => {
  const bytes = readFileSync('public' + nativeAsset);
  assertNativeAsset(Uint8Array.from(bytes).buffer);
  assert.equal(createHash('sha256').update(readFileSync('public/barclay-heritage.glb')).digest('hex'),
    '7adcf13565c098e98487fea741c3adf1635bc213e618d089a9907cc8675e3fda');
  const gltf = JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  const names = gltf.nodes.map((n:{name?:string}) => n.name);
  for(const name of ['HERO_roof_tower','HERO_entrance_lettering','Heritage Dressed stone courses','Heritage Zinc edge','Window_01_glass']) assert.ok(names.includes(name),name);
});

test('both apartment models and the three lower ground units have navigable entries', () => {
  for(const file of ['twobed_v5.glb','twobed_v5_m.glb']) {
    const bytes=readFileSync('public/'+file);
    assert.equal(bytes.toString('ascii',0,4),'glTF');
    assert.equal(bytes.readUInt32LE(8),bytes.length);
  }
  const units=BARCLAY_INTERIOR_SPACES.flatMap(space=>space.units);
  for(const id of ['apt_02','g11','g12','g13']){
    const unit=units.find(u=>u.id===id);
    assert.ok(unit,id);
    assert.ok(unit.viewpoints.some(v=>v.kind==='overview'),id);
    assert.ok(unit.viewpoints.some(v=>v.cameraMode==='walk'),id);
  }
});
