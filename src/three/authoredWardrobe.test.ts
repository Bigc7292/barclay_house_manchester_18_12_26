import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {authoredWardrobeLeaves,availableWardrobeAngle,wardrobeIdForPreset} from './authoredWardrobe';
import {setWardrobeAngle} from './g13Wardrobe';
import {resolveInteractiveHit} from './interactivePropsThree';
test('authored independent pivots retain actual door geometry and control identity',()=>{
 const slot=new THREE.Group(),owner=new THREE.Group();slot.add(owner);
 const make=(side:'L'|'R',s:number)=>{
   const group=new THREE.Group();group.name='Door_'+side;group.position.set(s*.498,.084,.292);
   const geo=new THREE.BoxGeometry(.496,1.852,.022);geo.translate(-s*.248,.926,.011);
   const panel=new THREE.Mesh(geo,new THREE.MeshStandardMaterial());
   const handle=new THREE.Mesh(new THREE.BoxGeometry(.014,.32,.035),new THREE.MeshStandardMaterial());
   group.add(panel,handle);owner.add(group);return group;
 };
 const l=make('L',-1),r=make('R',1),leaves=authoredWardrobeLeaves(slot,'g12_wardrobe1')!;
 assert.equal(leaves.length,2);assert.equal(leaves[0].pivot,l);assert.equal(leaves[1].pivot,r);
 assert.equal(availableWardrobeAngle(leaves[0],[],null),THREE.MathUtils.degToRad(65));
 setWardrobeAngle(leaves[0],.8);assert.equal(l.rotation.y,-.8);assert.equal(r.rotation.y,0);
 setWardrobeAngle(leaves[0],0);assert.ok(Math.abs(l.rotation.y)===0);
 const hit={object:leaves[0].collider,distance:1,point:new THREE.Vector3()} as THREE.Intersection;
 assert.deepEqual(resolveInteractiveHit([hit],()=>true,2),{kind:'wardrobe',side:'left',distance:1,wardrobeId:'g12_wardrobe1'});
 assert.equal(wardrobeIdForPreset('g12_bed2'),'g12_wardrobe2');
 assert.equal(wardrobeIdForPreset('g11_bed'),'g11_wardrobe');
 assert.equal(wardrobeIdForPreset('g12_lounge'),null);
});
