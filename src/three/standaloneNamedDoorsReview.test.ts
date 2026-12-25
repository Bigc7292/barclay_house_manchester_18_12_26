import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {identifyStandaloneNamedDoor,namedDoorSweepClear,namedDoorObstacles,mountStandaloneNamedDoor,namedDoorBox,namedDoorWalkEnvelope,standaloneNamedDoorsRequested} from './standaloneNamedDoorsReview';
(globalThis as any).ProgressEvent??=class{};
const root=process.env.TYPICAL_ASSET_ROOT??'public';
async function source(filename:string){
 const bytes=await readFile(path.join(root,filename)),n=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+n).toString());
 // Inspect exact source geometry and hierarchy, not texture appearance.
 for(const m of j.materials??[]){for(const k of Object.keys(m))if(/texture/i.test(k))delete m[k];if(m.pbrMetallicRoughness)for(const k of Object.keys(m.pbrMetallicRoughness))if(/texture/i.test(k))delete m.pbrMetallicRoughness[k];delete m.extensions;}
 delete j.images;delete j.textures;delete j.samplers;
 const data=Buffer.from(JSON.stringify(j)),pad=Buffer.alloc((4-data.length%4)%4,32),chunk=Buffer.alloc(8),head=Buffer.from(bytes.subarray(0,12));chunk.writeUInt32LE(data.length+pad.length,0);chunk.writeUInt32LE(0x4e4f534a,4);const binary=bytes.subarray(20+n);head.writeUInt32LE(12+8+data.length+pad.length+binary.length,8);const out=Buffer.concat([head,chunk,data,pad,binary]);const input=out.buffer.slice(out.byteOffset,out.byteOffset+out.byteLength) as ArrayBuffer;
 const scene=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(input,'')).scene;scene.updateMatrixWorld(true);return scene;
}
test('exact rollback switch, rejects encoded and duplicate variants',()=>{
 assert.ok(standaloneNamedDoorsRequested('?standaloneNamedDoorsReview=1'));
 for(const q of ['', '?standaloneNamedDoorsReview=%31','?standaloneNamedDoorsReview=1&standaloneNamedDoorsReview=0'])assert.equal(standaloneNamedDoorsRequested(q),false);
});
for(const file of ['twobed_v5.glb','twobed_v5_m.glb'])test('exact '+file+' bath/entrance donor identities, measured full geometry sweep and retained source leaf',async()=>{
 const scene=await source(file),bath=identifyStandaloneNamedDoor(scene.getObjectByName('Door_-15')!,'bath'),entrance=identifyStandaloneNamedDoor(scene.getObjectByName('Door_entrance')!,'entrance');
 assert.ok(bath&&entrance);
 const wall=scene.getObjectByName('Wall_ext_5');assert.ok(wall);const wallBox=new THREE.Box3().setFromObject(wall);assert.ok(wallBox.min.x<-3&&wallBox.max.x>3,'continuous original exterior wall retained');
 const objects:THREE.Mesh[]=[];scene.traverse(o=>{if(o instanceof THREE.Mesh)objects.push(o);});
 const excluded=new Set<THREE.Object3D>([bath.mesh,entrance.mesh]);
 for(const p of [bath,entrance]){
  const obs=namedDoorObstacles(p,objects,excluded,o=>o.visible),initial=p.initialOpen?p.openYaw:p.closedYaw;
  assert.ok(namedDoorSweepClear(p,p.closedYaw,p.openYaw,obs,null),'source forward sweep');
  assert.ok(namedDoorSweepClear(p,p.openYaw,p.closedYaw,obs,null),'source return sweep');
  assert.ok(namedDoorSweepClear(p,initial,initial,obs,new THREE.Vector3(-.75,1.5,3.95)));
  const b=namedDoorBox(p,initial);assert.equal(namedDoorSweepClear(p,initial,initial,[],new THREE.Vector3(b.cx,1.5,b.cz)),false,'walker never traverses full leaf');
  const added={name:'introduced obstruction',shape:new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(b.cx,1,b.cz),new THREE.Vector3(.1,1,.1))};
  assert.equal(namedDoorSweepClear(p,initial,initial,[added],null),false);
  const envelope=namedDoorWalkEnvelope(p,p.closedYaw,p.openYaw);assert.ok(envelope.hx>=p.halfThickness&&envelope.hz>=p.halfThickness);
  const geom=p.mesh.geometry,mat=p.mesh.material,mounted=mountStandaloneNamedDoor(p);assert.ok(mounted);assert.equal(mounted.mesh.geometry,geom);assert.equal(mounted.mesh.material,mat);
  const c=new THREE.Box3().setFromObject(mounted.mesh).getCenter(new THREE.Vector3());assert.ok(Math.hypot(c.x-b.cx,c.z-b.cz)<.002);
  mounted.pivot.rotation.y=mounted.openRotY;mounted.pivot.updateWorldMatrix(true,true);
  const openBox=namedDoorBox(p,p.openYaw),oc=new THREE.Box3().setFromObject(mounted.mesh).getCenter(new THREE.Vector3());assert.ok(Math.hypot(oc.x-openBox.cx,oc.z-openBox.cz)<.002);
 }
});
