import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {typicalProgressivePreviewRequested,typicalProgressivePreviewRouteEligible,typicalProgressivePreviewEnabled,createTypicalGeometryPreview,createProgressiveQualityGate} from './typicalProgressivePreview';
const href='http://127.0.0.1:5489/?space=interior&preset=interior&model=project&tod=noon&typicalProgressivePreview=1';
const cap={preset:'interior',walk:false,isMobile:false,isSoftwareGl:false,parallelCompile:true,secureContext:true};
test('review route strict, ordinary/remote/prior/low-capability options stock',()=>{
 assert.equal(typicalProgressivePreviewRequested(href,cap),true);assert.equal(typicalProgressivePreviewRequested(href+'&walk=0',cap),true);
 for(const u of [href.replace('&typicalProgressivePreview=1',''),href.replace('127.0.0.1','example.com'),href+'&walk=1',href+'&typicalDollhouseShowerPrefetch=1',href+'&typicalProgressivePreview=1',href.replace('preset=interior','preset=i_bath')])assert.equal(typicalProgressivePreviewRequested(u,cap),false,u);
 for(const c of [{walk:true},{isMobile:true},{isSoftwareGl:true},{parallelCompile:false},{saveData:true},{effectiveType:'2g'}])assert.equal(typicalProgressivePreviewRequested(href,{...cap,...c}),false);
});
test('exact source geometry groups/world transforms/layers; visibility and dynamic donor changes; no source disposal',()=>{
 const source=new T.Scene(),parent=new T.Group(),a=new T.Mesh(new T.BoxGeometry(),[new T.MeshStandardMaterial({color:0x123456}),new T.MeshPhysicalMaterial({transmission:1})]),b=new T.Mesh(new T.BoxGeometry(),new T.MeshStandardMaterial());
 parent.position.set(2,3,-1);parent.rotation.y=.4;a.position.set(.1,.2,.3);a.layers.set(2);a.renderOrder=4;source.add(parent);parent.add(a);source.add(b);b.visible=false;
 let geometryDisposed=false,materialDisposed=false;a.geometry.addEventListener('dispose',()=>geometryDisposed=true);a.material[0].addEventListener('dispose',()=>materialDisposed=true);
 const originalMat=a.material,positions=a.geometry.getAttribute('position').array.slice(),preview=createTypicalGeometryPreview();
 assert.deepEqual(preview.sync(source),{ok:true,drawables:1,materials:2});const w=preview.scene.children.find(o=>(o as T.Mesh).isMesh) as T.Mesh;
 assert.equal(w.geometry,a.geometry);assert.deepEqual(w.matrixWorld.elements,a.matrixWorld.elements);assert.equal(w.layers.mask,a.layers.mask);assert.equal(w.renderOrder,4);
 assert.equal((w.material as T.MeshBasicMaterial[])[0].color.getHex(),0x123456);assert.equal((w.material as T.MeshBasicMaterial[])[1].opacity,.25);assert.equal(a.material,originalMat);
 a.position.x=1;b.visible=true;assert.equal(preview.sync(source).ok,true);assert.equal(preview.scene.children.filter(o=>(o as T.Mesh).isMesh).length,2);assert.deepEqual(w.matrixWorld.elements,a.matrixWorld.elements);
 parent.visible=false;assert.equal(preview.sync(source).ok,true);assert.equal(preview.scene.children.filter(o=>(o as T.Mesh).isMesh).length,1);assert.equal((preview.scene.children.find(o=>(o as T.Mesh).isMesh) as T.Mesh).geometry,b.geometry);
 preview.dispose();assert.equal(geometryDisposed,false);assert.equal(materialDisposed,false);assert.equal(a.material,originalMat);assert.deepEqual(a.geometry.getAttribute('position').array,positions);
});
test('actual line source preserved, unsupported visible sprite fails closed before modifying preview',()=>{
 const source=new T.Scene(),line=new T.LineSegments(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(1,0,0)]),new T.LineBasicMaterial({color:0xaa0000}));source.add(line);
 const p=createTypicalGeometryPreview();assert.equal(p.sync(source).ok,true);const l=p.scene.children.find(o=>(o as T.LineSegments).isLineSegments) as T.LineSegments;assert.ok(l.isLineSegments);assert.equal(l.geometry,line.geometry);
 source.add(new T.Sprite());assert.equal(p.sync(source).ok,false);assert.equal(p.scene.children.filter(o=>(o as T.Line).isLine).length,1);p.dispose();
});
test('never admits full quality before actual returned preview, matching all native passes and final actual return',()=>{
 const q=createProgressiveQualityGate(),all={topology:'exact',screen:true,shadow:true,mirror:true,transmission:true,pointVariant:true,rawKeys:['actual-program']};
 assert.equal(q.admit(all,'exact'),false);q.previewReturned();q.preparing();assert.equal(q.stage,'preparing');
 assert.equal(q.admit({...all,shadow:false},'exact'),false);assert.equal(q.admit(all,'changed'),false);assert.equal(q.stockPermitted,false);
 assert.equal(q.admit(all,'exact'),true);assert.equal(q.stage,'preparing');q.originalReturned();assert.equal(q.stage,'full');
 const f=createProgressiveQualityGate();f.previewReturned();f.incomplete('unproven-native');assert.equal(f.stage,'incomplete');assert.equal(f.stockPermitted,false);assert.equal(f.admit(all,'exact'),false);f.fallback('manual-stock');f.originalReturned();assert.equal(f.stage,'fallback');assert.equal(f.stockPermitted,true);
});

test('preview uses ready original source color map and separate cheap lights, without shared disposal',()=>{
 const tex=new T.DataTexture(new Uint8Array([100,120,140,255]),1,1),mat=new T.MeshStandardMaterial({map:tex,color:0xffeecc}),source=new T.Scene(),mesh=new T.Mesh(new T.BoxGeometry(),mat);source.add(mesh);let disposed=false;tex.addEventListener('dispose',()=>disposed=true);const p=createTypicalGeometryPreview();assert.equal(p.sync(source).ok,true);const wrapper=p.scene.children.find(o=>(o as T.Mesh).isMesh) as T.Mesh;assert.ok((wrapper.material as T.MeshLambertMaterial).isMeshLambertMaterial);assert.equal((wrapper.material as T.MeshLambertMaterial).map,tex);assert.equal(p.scene.children.filter(o=>(o as T.Light).isLight).length,2);assert.equal(source.children.length,1);p.dispose();assert.equal(disposed,false);assert.equal(mat.map,tex);
});

test('default release restricted exact direct public/localhost supported Dollhouse; explicit zero and other views stock',()=>{
 const local=href.replace('&typicalProgressivePreview=1',''),pub=local.replace('http://127.0.0.1:5489','https://barclayhousemanchestergf.vercel.app');
 assert.equal(typicalProgressivePreviewEnabled(pub,cap),true);assert.equal(typicalProgressivePreviewEnabled(local,cap),true);assert.equal(typicalProgressivePreviewEnabled(pub+'&walk=0',cap),true);assert.equal(typicalProgressivePreviewEnabled(href,cap),true);
 for(const u of [pub+'&typicalProgressivePreview=0',local+'&typicalProgressivePreview=0',pub+'&typicalProgressivePreview=1',pub+'&typicalProgressivePreview=1&typicalProgressivePreview=0',pub.replace('preset=interior','preset=i_bath'),pub.replace('tod=noon','tod=night'),pub.replace('space=interior','space=map3d'),pub.replace('barclayhousemanchestergf.vercel.app','unrelated.vercel.app'),pub+'&welcomeTvReview=0',pub+'&walk=1'])assert.equal(typicalProgressivePreviewEnabled(u,cap),false,u);
 for(const c of [{walk:true},{preset:'i_bath'},{parallelCompile:false},{secureContext:false},{isMobile:true},{isSoftwareGl:true},{saveData:true},{effectiveType:'2g'}])assert.equal(typicalProgressivePreviewEnabled(pub,{...cap,...c}),false);
 assert.equal(typicalProgressivePreviewRouteEligible(pub,cap),true);assert.equal(typicalProgressivePreviewRouteEligible(pub+'&typicalProgressivePreview=0',cap),false);
});
