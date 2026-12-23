import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { limitMirrorPasses } from './mirrorPass';
import {collectWarmSunSignature,createWarmSunShadowReview,sameShadowSignature,warmSunReviewFlags} from './lowerGfWarmSunShadow';
function setup(){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(45,1,.1,100),sun=new THREE.DirectionalLight();
  sun.castShadow=true;scene.add(sun);scene.add(sun.target);
  const parent=new THREE.Group(),mat=new THREE.MeshStandardMaterial(),mesh=new THREE.Mesh(new THREE.BoxGeometry(),mat);
  mesh.castShadow=true;parent.add(mesh);scene.add(parent);
  let draws=0;
  const renderer={shadowMap:{enabled:true,autoUpdate:true,type:THREE.PCFShadowMap,render(){if(sun.shadow.autoUpdate||sun.shadow.needsUpdate){renderer.renderBufferDirect();sun.shadow.map??=new THREE.RenderTarget(16,16);sun.shadow.needsUpdate=false;}}},localClippingEnabled:true,clippingPlanes:[],renderBufferDirect(){draws++;}};
  const r=renderer as unknown as THREE.WebGLRenderer;
  const signature=()=>collectWarmSunSignature(scene,camera,sun,r);
  const frame=()=>renderer.shadowMap.render();
  return{scene,camera,sun,parent,mesh,mat,renderer,r,signature,frame,draws:()=>draws};
}
test('activation exact, local dev only, malformed or duplicate false',()=>{
  assert.deepEqual(warmSunReviewFlags(true,'127.0.0.1','?lgfShadowTrace=1&lgfWarmSunShadow=1'),{trace:true,cache:true});
  assert.deepEqual(warmSunReviewFlags(true,'localhost','?lgfShadowTrace=1'),{trace:true,cache:false});
  for(const [dev,host,q] of [[false,'localhost','?lgfShadowTrace=1&lgfWarmSunShadow=1'],[true,'app.example','?lgfShadowTrace=1&lgfWarmSunShadow=1'],[true,'localhost','?lgfShadowTrace=1&lgfShadowTrace=1&lgfWarmSunShadow=1']] as const)
    assert.equal(warmSunReviewFlags(dev,host,q).cache,false);
  assert.equal(warmSunReviewFlags(true,'localhost','?lgfShadowTrace=1&lgfWarmSunShadow=1&lgfWarmSunShadow=1').cache,false);
});
test('camera position, look and FOV do not change supported directional depth signature',()=>{
  const x=setup(),a=x.signature();assert.ok(a);
  x.camera.position.set(3,2,4);x.camera.lookAt(2,1,0);x.camera.fov=65;x.camera.updateProjectionMatrix();
  assert.ok(sameShadowSignature(a,x.signature()));
});
test('parent transform, visibility, membership, geometry buffer/group, material and clipping all invalidate',()=>{
  const x=setup(); const assertChange=(change:()=>void)=>{const a=x.signature();assert.ok(a);change();const b=x.signature();assert.ok(b);assert.equal(sameShadowSignature(a,b),false);};
  assertChange(()=>x.parent.position.x=1);assertChange(()=>x.mesh.visible=false);assertChange(()=>x.mesh.visible=true);
  assertChange(()=>x.mesh.rotation.y=.1);assertChange(()=>x.mesh.geometry.attributes.position.needsUpdate=true);
  assertChange(()=>x.mesh.geometry.addGroup(0,3,0));assertChange(()=>x.mat.visible=false);assertChange(()=>x.mat.visible=true);
  assertChange(()=>x.mat.shadowSide=THREE.DoubleSide);x.mat.clipShadows=true;x.mat.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,-1,0),20)];
  assertChange(()=>x.mat.clippingPlanes![0].constant=1.2);
  assertChange(()=>x.sun.position.x=9);assertChange(()=>x.sun.target.position.x=1);assertChange(()=>x.sun.shadow.mapSize.x=1024);
  assertChange(()=>x.parent.remove(x.mesh));assertChange(()=>x.parent.add(x.mesh));
});
test('texture alpha content/version/UV and instance transforms invalidate; dynamic alpha fails closed',()=>{
  const x=setup();x.mat.alphaTest=.3;x.mat.map=new THREE.Texture({width:2,height:2} as any);
  let a=x.signature();assert.ok(a);x.mat.map.offset.x=.1;assert.equal(sameShadowSignature(a,x.signature()),false);
  a=x.signature();x.mat.map.needsUpdate=true;assert.equal(sameShadowSignature(a,x.signature()),false);
  const inst=new THREE.InstancedMesh(new THREE.BoxGeometry(),x.mat,2);inst.castShadow=true;x.scene.add(inst);
  a=x.signature();assert.ok(a);inst.instanceMatrix.needsUpdate=true;assert.equal(sameShadowSignature(a,x.signature()),false);
  x.mat.map=new THREE.CanvasTexture({width:2,height:2} as any);assert.equal(x.signature(),null);
});
test('unknown caster hook, extra shadow source, camera layers, custom depth, scene callback all fail closed',()=>{
  const x=setup();x.mesh.onBeforeShadow=()=>{};assert.equal(x.signature(),null);x.mesh.onBeforeShadow=THREE.Object3D.prototype.onBeforeShadow;
  const l=new THREE.PointLight();l.castShadow=true;x.scene.add(l);assert.equal(x.signature(),null);x.scene.remove(l);
  x.camera.layers.enable(2);assert.equal(x.signature(),null);x.camera.layers.set(0);
  x.mesh.customDepthMaterial=new THREE.MeshDepthMaterial();assert.equal(x.signature(),null);x.mesh.customDepthMaterial=undefined;
  x.scene.onBeforeRender=()=>{};assert.equal(x.signature(),null);
});
test('first shadow always rendered, pure camera reuse, dirty/resource/context and caster change refresh',()=>{
  const x=setup(),c=createWarmSunShadowReview(x.r,x.scene,x.camera,x.sun,true);
  c.draw(x.frame);assert.equal(x.draws(),1);x.camera.position.x=1;c.draw(x.frame);assert.equal(x.draws(),1);
  assert.equal(x.sun.shadow.autoUpdate,true);c.asset();c.draw(x.frame);assert.equal(x.draws(),2);
  c.draw(x.frame);assert.equal(x.draws(),2);x.mesh.position.y=2;c.draw(x.frame);assert.equal(x.draws(),3);
  c.texture();c.draw(x.frame);assert.equal(x.draws(),4);c.reset();c.draw(x.frame);assert.equal(x.draws(),5);
  assert.deepEqual(c.snapshot().frames.map(f=>f.decision),['refresh','reuse','refresh','reuse','refresh','refresh','refresh']);
});
test('invalidation during render, shadow target replacement and error never authorize reuse',()=>{
  const x=setup(),c=createWarmSunShadowReview(x.r,x.scene,x.camera,x.sun,true);
  c.draw(()=>{x.frame();c.invalidate();});c.draw(x.frame);assert.equal(x.draws(),2);
  x.sun.shadow.map=new THREE.RenderTarget(16,16);c.draw(x.frame);assert.equal(x.draws(),3);
  const sh=x.renderer.shadowMap.render,dr=x.renderer.renderBufferDirect,err=new Error('render');
  assert.throws(()=>c.draw(()=>{throw err;}),e=>e===err);
  assert.equal(x.sun.shadow.autoUpdate,true);assert.equal(x.renderer.shadowMap.render,sh);assert.equal(x.renderer.renderBufferDirect,dr);
  c.draw(x.frame);assert.equal(x.draws(),4);
});
test('baseline trace never caches and unsupported redraws every frame',()=>{
  const x=setup(),b=createWarmSunShadowReview(x.r,x.scene,x.camera,x.sun,false);
  b.draw(x.frame);b.draw(x.frame);assert.equal(x.draws(),2);assert.equal(b.snapshot().reuse,0);
  const c=createWarmSunShadowReview(x.r,x.scene,x.camera,x.sun,true);
  x.mesh.onBeforeShadow=()=>{};c.draw(x.frame);c.draw(x.frame);assert.equal(x.draws(),4);assert.equal(c.snapshot().unsupported,2);
});

test('only exact app Reflector noncaster is admitted; spoofed or casting mirror fails closed',()=>{
  const x=setup(),mirror=new Reflector(new THREE.PlaneGeometry(),{textureWidth:16,textureHeight:16});
  mirror.name='MirrorReflectorPane';mirror.userData.isMirrorReflector=true;limitMirrorPasses(mirror);x.scene.add(mirror);
  assert.ok(x.signature());mirror.castShadow=true;assert.equal(x.signature(),null);mirror.castShadow=false;x.scene.remove(mirror);
  const fake=new THREE.Mesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial());fake.name='MirrorReflectorPane';fake.userData.isMirrorReflector=true;fake.onBeforeRender=()=>{};x.scene.add(fake);assert.equal(x.signature(),null);
  mirror.dispose();
});