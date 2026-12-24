import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {OBB} from 'three/examples/jsm/math/OBB.js';
import {wardrobeMeshObstacle} from './g13Wardrobe';
test('exact rotated bounds contain transformed noncentral geometry; shear fails conservative',()=>{
 const m=new THREE.Mesh(new THREE.BoxGeometry(.5,1.8,.05));m.geometry.translate(.25,.9,.025);m.position.set(2,1,-3);m.rotation.y=.6;m.scale.set(.8,1,1);m.updateMatrixWorld(true);
 const box=wardrobeMeshObstacle(m,.005);assert.ok(box instanceof OBB);
 const local=m.geometry.boundingBox!;for(const x of [local.min.x,local.max.x])for(const y of [local.min.y,local.max.y])for(const z of [local.min.z,local.max.z])assert.ok(box.containsPoint(new THREE.Vector3(x,y,z).applyMatrix4(m.matrixWorld)));
 const parent=new THREE.Group();parent.scale.set(.8,1,1);parent.add(m);m.rotation.y=.7;parent.updateMatrixWorld(true);
 assert.ok(wardrobeMeshObstacle(m) instanceof THREE.Box3);
});
