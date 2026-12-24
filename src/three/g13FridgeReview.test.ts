import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createG13FridgeHandle,g13FridgeRequested,G13_FRIDGE_OPEN_RAD } from './g13FridgeReview';

test('strict opt-in only for G13 preset family',()=>{
  for(const q of ['', '?g13FridgeReview=0','?g13FridgeReview=%31','?g13FridgeReview=1&g13FridgeReview=1','?%6713FridgeReview=1'])
    assert.equal(g13FridgeRequested(q,'g13_kitchen'),false);
  assert.equal(g13FridgeRequested('?g13FridgeReview=1','g13_kitchen'),true);
  assert.equal(g13FridgeRequested('?g13FridgeReview=1','g12_kitchen'),false);
});
test('exact bundled donor: unchanged closed bounds, two independent hinges, visible liner, conservative clearance',async()=>{
  const path=process.env.G13_FRIDGE_FIXTURE??'public/models/barclay-house/kitchen-appliances/vinish-kitchen/kitchen/fridge-freezer.glb';
  const bytes=await readFile(path);
  // CPU-only geometry test: remove image references from the GLB JSON copy;
  // all vertex/index bytes and material names remain unchanged.
  const jsonLength=bytes.readUInt32LE(12),j=JSON.parse(bytes.subarray(20,20+jsonLength).toString());
  for(const m of j.materials){delete m.normalTexture;delete m.occlusionTexture;delete m.emissiveTexture;if(m.pbrMetallicRoughness){delete m.pbrMetallicRoughness.baseColorTexture;delete m.pbrMetallicRoughness.metallicRoughnessTexture;}}
  delete j.images;delete j.textures;delete j.samplers;
  const data=Buffer.from(JSON.stringify(j)),pad=Buffer.alloc((4-data.length%4)%4,32),chunk=Buffer.alloc(8),header=Buffer.from(bytes.subarray(0,12));
  chunk.writeUInt32LE(data.length+pad.length,0);chunk.writeUInt32LE(0x4e4f534a,4);
  const binary=bytes.subarray(20+jsonLength);header.writeUInt32LE(12+8+data.length+pad.length+binary.length,8);
  const stripped=Buffer.concat([header,chunk,data,pad,binary]);
  const gltf=await new GLTFLoader().parseAsync(stripped.buffer.slice(stripped.byteOffset,stripped.byteOffset+stripped.byteLength),'');
  const slot=new THREE.Group();slot.position.set(-4.584,-.7,.207);slot.rotation.y=-1.4154;
  const raw=gltf.scene;slot.add(raw);
  const scale=.64/.706;raw.scale.setScalar(scale);raw.position.z=-.023*scale;
  slot.updateMatrixWorld(true);
  const originalBounds=new THREE.Box3().setFromObject(slot);
  const tracked:{dispose:()=>void}[]=[];
  const h=createG13FridgeHandle(slot,r=>tracked.push(r));
  assert.ok(h,'exact donor must register');
  assert.equal(h.body.visible,false);assert.ok(h.original.every(o=>o.visible));
  // setFromObject also counts hidden meshes, so use exact original subset.
  const closed=new THREE.Box3();
  for(const o of h.original)closed.union(new THREE.Box3().setFromObject(o));
  assert.ok(closed.equals(originalBounds));
  assert.ok(h.body.getObjectByName('Liner back'));
  assert.ok(h.body.getObjectByName('Freezer drawer front'));
  const finish=()=>{for(let i=0;i<10;i++)h.advance(.05,null);};
  h.setOpen('fridge',true);
  assert.equal(h.doors.fridge.rotation.y,0,'no instantaneous geometry snap');
  assert.equal(h.transitionBoxes().length,1);
  const step=h.advance(.08,null);assert.equal(step.continuing,true);
  const mid=h.doors.fridge.rotation.y;assert.ok(mid<0&&mid>G13_FRIDGE_OPEN_RAD);
  const blocked=h.advance(.08,new THREE.Vector3(-4.584,.8,.207));
  assert.equal(blocked.changed,false);assert.equal(h.doors.fridge.rotation.y,mid);
  finish();assert.equal(h.transitionBoxes().length,0);
  assert.equal(h.body.visible,true);assert.ok(h.original.every(o=>!o.visible));
  assert.equal(h.doors.fridge.rotation.y,G13_FRIDGE_OPEN_RAD);
  assert.equal(h.doors.freezer.rotation.y,0);
  // A line into the right half of the open lower compartment reaches the
  // actual liner back, not the original opaque steel body front.
  slot.updateMatrixWorld(true);
  const start=h.body.localToWorld(new THREE.Vector3(.24,.55,1.1));
  const end=h.body.localToWorld(new THREE.Vector3(.24,.55,-.5));
  const ray=new THREE.Raycaster(start,end.sub(start).normalize());
  assert.equal(ray.intersectObject(h.body,true)[0]?.object.name,'Liner back');
  // The adjacent range is aligned at the exact same yaw. Sample all door
  // angles in the fitted unit's frame against the actual range envelope.
  const rangeLocal=slot.worldToLocal(new THREE.Vector3(-4.689,-.7,-.465));
  const rangeRight=rangeLocal.x+.595/2;
  let minimum=Infinity;
  for(let i=0;i<=75;i++){
    h.doors.fridge.rotation.y=-i*Math.PI/180;slot.updateMatrixWorld(true);
    h.doors.fridge.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh)return;const a=m.geometry.getAttribute('position');for(let n=0;n<a.count;n++){
      const v=slot.worldToLocal(m.localToWorld(new THREE.Vector3(a.getX(n),a.getY(n),a.getZ(n))));minimum=Math.min(minimum,v.x-rangeRight);
    }});
  }
  assert.ok(minimum>.04,'sampled door/range lateral gap');
  h.doors.fridge.rotation.y=G13_FRIDGE_OPEN_RAD;
  h.setOpen('freezer',true);h.advance(.08,null);assert.deepEqual(h.open,{fridge:true,freezer:true});
  h.setOpen('fridge',false);assert.equal(h.transitionBoxes().length,2);
  assert.deepEqual(h.open,{fridge:false,freezer:true});
  h.advance(.08,null);const reversalAngle=h.doors.fridge.rotation.y;
  h.setOpen('fridge',true);assert.equal(h.doors.fridge.rotation.y,reversalAngle);
  finish();assert.equal(h.doors.fridge.rotation.y,G13_FRIDGE_OPEN_RAD);
  h.setOpen('fridge',false);finish();
  assert.equal(h.body.visible,true);
  h.setOpen('freezer',false);assert.deepEqual(h.open,{fridge:false,freezer:false});
  assert.equal(h.body.visible,true);finish();
  assert.equal(h.body.visible,false);assert.ok(h.original.every(o=>o.visible));
  assert.equal(h.sweepClear('fridge',new THREE.Vector3(-4.584,.8,.207),.36),false);
  assert.equal(h.sweepClear('fridge',new THREE.Vector3(-6.4,.85,-.4),.36),true);
  assert.ok(h.movingMeshes.length>10);
  tracked.forEach(d=>d.dispose());
});
