import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {donorSofaWalkBox} from './donorSofaWalkBox';
import {circleBoxPenetration} from './walkCollision';
test('named fitted sofa OBB contains all local corners; false world AABB corner is open',()=>{
 const group=new THREE.Group();group.name='AssetSlot_g13_sofa';group.position.set(-8.598,-.7,-1.821);group.rotation.y=.264;
 const m=new THREE.Mesh(new THREE.BoxGeometry(1.657,.84,.694));m.name='Sofa_01';m.geometry.translate(0,.42,0);group.add(m);group.updateMatrixWorld(true);
 const b=donorSofaWalkBox(m);assert.ok(b&&b.rotY!==undefined);
 const corner=group.localToWorld(new THREE.Vector3(.65,1.55,.8));assert.ok(circleBoxPenetration(corner.x,corner.z,.34,b)<=0);
 const worldBox=new THREE.Box3().setFromObject(m);const c=worldBox.getCenter(new THREE.Vector3()),s=worldBox.getSize(new THREE.Vector3());
 // Find a standing-grid sample that is false-positive in world AABB but safe in exact local OBB.
 let falsePositive=0;for(let x=-1.3;x<1.31;x+=.05)for(let z=-.9;z<.91;z+=.05){const p=group.localToWorld(new THREE.Vector3(x,1.55,z));if(circleBoxPenetration(p.x,p.z,.34,{id:'AABB',cx:c.x,cz:c.z,hx:s.x/2,hz:s.z/2})>.03&&circleBoxPenetration(p.x,p.z,.34,b)<=0)falsePositive++;}
 assert.ok(falsePositive>0);
 assert.ok(circleBoxPenetration(c.x,c.z,.34,b)>0);
 group.name='unrelated';assert.equal(donorSofaWalkBox(m),null);group.name='AssetSlot_g13_sofa';m.rotation.x=.1;assert.equal(donorSofaWalkBox(m),null);
});
