import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {batchLowerGfStaticSiblings,identicalStaticGeometry,LGF_PICK_ONLY_LAYER,LGF_PICK_LAYER_MASK} from './lowerGfStaticBatch';

test('byte-identical geometry, not just dimensions, is required',()=>{
  const a=new T.BoxGeometry(1,1,1),b=new T.BoxGeometry(1,1,1);assert(identicalStaticGeometry(a,b));
  b.attributes.uv.setX(0,.123);assert(!identicalStaticGeometry(a,b));a.dispose();b.dispose();
});
test('same-parent batch retains exact original face picking, source metadata and world vertex/normal pose',()=>{
  const root=new T.Group(), parent=new T.Group();parent.name='Ceiling_LowerGF';root.add(parent);parent.position.set(1,2,3);parent.rotation.y=.4;parent.scale.set(1.2,.8,1.4);
  const g=new T.BoxGeometry(1,1,1),g2=new T.BoxGeometry(1,1,1),mat=new T.MeshStandardMaterial();const a=new T.Mesh(g,mat),b=new T.Mesh(g2,mat);
  a.position.set(-1,0,0);b.position.set(1,0,0);a.rotation.y=.2;b.rotation.x=.2;b.scale.set(.9,1.1,1);a.name='original A';b.name='original B';a.userData.inspectId='A';a.castShadow=b.castShadow=true;a.receiveShadow=b.receiveShadow=true;parent.add(a,b);root.updateMatrixWorld(true);
  const v=new T.Vector3(0,0,4).applyMatrix4(a.matrixWorld),target=a.getWorldPosition(new T.Vector3()),ray=new T.Raycaster(v,target.clone().sub(v).normalize());
  const before=ray.intersectObject(root,true).map(hit=>[hit.object.uuid,hit.distance,hit.faceIndex]);assert(before.length);
  const result=batchLowerGfStaticSiblings(root,[],[]);root.updateMatrixWorld(true);assert.equal(result.batches,1);assert.equal(result.savedDrawUpperBound,1);assert.equal(a.layers.mask,1<<LGF_PICK_ONLY_LAYER);assert.equal(a.userData.inspectId,'A');assert.equal(a.material,mat);assert.equal(a.geometry,g);
  const batch=parent.children.find(c=>c instanceof T.InstancedMesh) as T.InstancedMesh;assert(batch);assert.equal(batch.castShadow,true);assert.equal(batch.receiveShadow,true);
  const camera=new T.PerspectiveCamera();assert(!a.layers.test(camera.layers));assert(batch.layers.test(camera.layers));
  ray.layers.mask=LGF_PICK_LAYER_MASK;const after=ray.intersectObject(root,true).map(hit=>[hit.object.uuid,hit.distance,hit.faceIndex]);assert.deepEqual(after,before);
  for(const [i,original] of [a,b].entries()){const m=new T.Matrix4();batch.getMatrixAt(i,m);m.premultiply(parent.matrixWorld);const expected=new T.Vector3(.5,.5,.5).applyMatrix4(original.matrixWorld),actual=new T.Vector3(.5,.5,.5).applyMatrix4(m);assert(actual.distanceTo(expected)<1e-6);const n=new T.Vector3(0,1,0),na=n.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(m)).normalize(),nb=n.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(original.matrixWorld)).normalize();assert(na.distanceTo(nb)<1e-6);}
  parent.visible=false;result.validate();assert.equal(result.batches,1);parent.visible=true;
  b.visible=false;result.validate();assert.equal(result.batches,0);assert.equal(a.layers.mask,1);assert.equal(b.layers.mask,1);assert.equal(b.visible,false);result.dispose();g.dispose();g2.dispose();mat.dispose();
});
test('exclude collision, dynamic ancestor, negative scales, material visibility and dedicated layer conflict',()=>{
  const root=new T.Group(),p=new T.Group();p.name='Wall_g13_test';root.add(p);const g=new T.BoxGeometry(),m=new T.MeshStandardMaterial();const a=new T.Mesh(g,m),b=new T.Mesh(g,m),c=new T.Mesh(g,m);p.add(a,b,c);c.scale.x=-1;
  assert.equal(batchLowerGfStaticSiblings(root,[a],[]).batches,0);assert.equal(batchLowerGfStaticSiblings(root,[],[p]).batches,0);m.transparent=true;assert.equal(batchLowerGfStaticSiblings(root,[],[]).batches,0);m.transparent=false;const conflict=new T.Group();conflict.layers.set(LGF_PICK_ONLY_LAYER);root.add(conflict);const x=batchLowerGfStaticSiblings(root,[],[]);assert(x.layerConflict);assert.equal(x.batches,0);g.dispose();m.dispose();
});

test('actual LowerGF inspect and measure surface hits remain unchanged with pick-only originals', async()=>{
  const {inspectAtNdc}=await import('./inspectSpecs');const {MeasureTool3D}=await import('./measureTool');
  const root=new T.Group(),p=new T.Group();p.name='Wall_g13_bed1_north';root.add(p);const g=new T.BoxGeometry(1,1,1),m=new T.MeshStandardMaterial();const a=new T.Mesh(g,m),b=new T.Mesh(g,m);a.position.x=-1;b.position.x=1;p.add(a,b);root.updateMatrixWorld(true);
  const camera=new T.PerspectiveCamera(50,1,.03,100);camera.position.set(-1,.1,3);camera.lookAt(-1,.1,0);camera.updateMatrixWorld(true);
  const before=inspectAtNdc({space:'lowergf',ndcX:0,ndcY:0,camera,targets:[root]});assert(before);
  const aMeasure=new MeasureTool3D({onChange:()=>{},onRequestRender:()=>{}});
  type SurfaceTool={raycastSurface:(x:number,y:number,c:T.Camera,t:T.Object3D[],r:boolean)=>unknown};
  const oldHit=(aMeasure as unknown as SurfaceTool).raycastSurface(0,0,camera,[root],true);assert(oldHit);
  const batch=batchLowerGfStaticSiblings(root,[],[]);root.updateMatrixWorld(true);assert.equal(batch.batches,1);
  const after=inspectAtNdc({space:'lowergf',ndcX:0,ndcY:0,camera,targets:[root],pickLayerMask:LGF_PICK_LAYER_MASK});assert.deepEqual(after,before);
  const bMeasure=new MeasureTool3D({pickLayerMask:LGF_PICK_LAYER_MASK,onChange:()=>{},onRequestRender:()=>{}});assert.deepEqual((bMeasure as unknown as SurfaceTool).raycastSurface(0,0,camera,[root],true),oldHit);
  batch.dispose();assert.deepEqual(inspectAtNdc({space:'lowergf',ndcX:0,ndcY:0,camera,targets:[root]}),before);aMeasure.dispose();bMeasure.dispose();g.dispose();m.dispose();
});
