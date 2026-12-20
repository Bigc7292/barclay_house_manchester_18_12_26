import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Mesh,BoxGeometry,MeshStandardMaterial,Texture} from 'three';
import {refurbish} from './refurbishment';
test('refinishing the enclosure leaves shared wall material and geometry intact',()=>{
 const model=new Group(), geo=new BoxGeometry(), shared=new MeshStandardMaterial();
 const wall=new Mesh(geo,shared), tower=new Mesh(geo,shared);
 tower.name='HERO_roof_tower';
 const glass=new Mesh(geo,new MeshStandardMaterial({name:'Glass'}));
 model.add(wall,tower,glass);
 const windows=refurbish(model);
 assert.equal(wall.material,shared);
 assert.equal(shared.color.getHex(),0xffffff);
 assert.notEqual(tower.material,shared);
 assert.equal(tower.geometry,geo);
 assert.ok(windows.has(glass.material));
});

test('the shared exterior preserves the prepared enclosure material and texture', () => {
  const model = new Group();
  const texture = new Texture();
  const prepared = new MeshStandardMaterial({ name:'Enclosure - dark ribbed finish', map:texture });
  const enclosure = new Mesh(new BoxGeometry(), prepared);
  enclosure.name = 'HERO_roof_tower';
  model.add(enclosure);
  refurbish(model);
  assert.equal(enclosure.material, prepared);
  assert.equal(enclosure.material.map, texture);
});
