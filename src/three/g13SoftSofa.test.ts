import { test } from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import { makeG13ModernSofa, G13_CURRENT_SOFA_ENVELOPE, G13_PROTOTYPE_BLUE } from './g13ModernSofa';
import { g13SoftSofaRequested, g13SoftPickColliders, isG13SoftVisual, isG13SoftCollisionProxy, softHullPlanes } from './g13SoftSofa';
import { G13_LINEN_TILE_M, g13DarkLinenTintLinear, configureG13LinenTexture } from './g13ScannedLinen';
import { inspectAtNdc } from './inspectSpecs';
import { MeasureTool3D, type MeasureSnapshot } from './measureTool';
import { sofaSeatLocalPose } from '../utils/g13Seat';
const gate='?g13ModernSofaReview=1&g13LinenReview=1&g13DarkLinenReview=1&g13SoftSofaReview=1';
const get=(p:ReturnType<typeof makeG13ModernSofa>,name:string)=>p.content.getObjectByName(name) as THREE.Mesh;
const visualMeshes=(p:ReturnType<typeof makeG13ModernSofa>)=>p.content.children.filter((o):o is THREE.Mesh=>o instanceof THREE.Mesh&&isG13SoftVisual(o));
const approx=(a:number,b:number,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
function maps(){const mk=(role:'diffuse'|'normal'|'roughness')=>configureG13LinenTexture(new THREE.Texture({width:1024,height:1026} as any),role,2);return{diffuse:mk('diffuse'),normal:mk('normal'),roughness:mk('roughness')};}
function clean(...p:ReturnType<typeof makeG13ModernSofa>[]){for(const x of p)for(const r of x.resources)r.dispose();}
function place(p:ReturnType<typeof makeG13ModernSofa>){const o=new THREE.Group();o.name='Furn_g13_sofa';o.position.set(-8.598,-.7,-1.821);o.rotation.y=.2638;o.add(p.content);o.updateMatrixWorld(true);return o;}
function hits(ray:THREE.Raycaster,o:THREE.Object3D){return ray.intersectObject(o,false);}
test('strict soft review gate and default/fallback geometry/material unchanged',()=>{
  assert.equal(g13SoftSofaRequested(gate,'g13_lounge'),true);
  for(const route of ['',gate.replace('&g13LinenReview=1',''),gate.replace('&g13DarkLinenReview=1',''),gate.replace('g13SoftSofaReview=1','g13SoftSofaReview=%31'),gate+'&g13SoftSofaReview=1'])assert.equal(g13SoftSofaRequested(route,'g13_lounge'),false);
  for(const preset of ['g13_bed1','g12_lounge','g11_lounge','lgf_all'])assert.equal(g13SoftSofaRequested(gate,preset),false);
  const canonical=gate+'&space=lowergf&unit=g13';
  for(const preset of ['g13_overview','g13_lounge','g13_kitchen','g13_bed1','g13_bed2','g13_bath'])assert.equal(g13SoftSofaRequested(canonical,preset),true);
  for(const bad of [canonical.replace('unit=g13','unit=g12'),canonical+'&unit=g13',canonical.replace('space=lowergf','space=building')])assert.equal(g13SoftSofaRequested(bad,'g13_lounge'),false);
  assert.equal(g13SoftSofaRequested(canonical,'g13_unknown'),false);
  const a=makeG13ModernSofa(true,true),b=makeG13ModernSofa(true,true,false),wrong=makeG13ModernSofa(false,true,true);
  assert.deepEqual(a.content.children.map(o=>o.name),b.content.children.map(o=>o.name));assert.equal(visualMeshes(a).length,0);assert.equal(visualMeshes(b).length,0);assert.equal(visualMeshes(wrong).length,0);
  for(const o of a.colliders){const q=get(b,o.name);assert.deepEqual(Array.from(o.geometry.getAttribute('position').array),Array.from(q.geometry.getAttribute('position').array));}
  clean(a,b,wrong);
});

test('soft shells retain exact structural hull, raycasts, envelope and seat/arm support, with real curved silhouettes',()=>{
  const base=makeG13ModernSofa(true,true),soft=makeG13ModernSofa(true,true,true),outerBase=place(base),outerSoft=place(soft);
  const visuals=visualMeshes(soft);assert.equal(visuals.length,8);assert.equal(soft.colliders.length,8);
  assert.equal(new THREE.Box3().setFromObject(outerBase).min.distanceTo(new THREE.Box3().setFromObject(outerSoft).min)<1e-8,true);
  assert.equal(new THREE.Box3().setFromObject(outerBase).max.distanceTo(new THREE.Box3().setFromObject(outerSoft).max)<1e-8,true);
  let tris=0;
  for(const visual of visuals){
    const name=visual.name.replace('SoftVisual_',''),proxy=get(soft,name),original=get(base,name),mat=proxy.material as THREE.MeshBasicMaterial;
    assert.ok(isG13SoftCollisionProxy(proxy));assert.equal(proxy.visible,true);assert.equal(mat.visible,false);assert.equal(mat.colorWrite,false);assert.equal(mat.depthWrite,false);assert.equal(mat.side,(original.material as THREE.Material).side);assert.equal(proxy.castShadow,false);
    assert.deepEqual(proxy.matrixWorld.elements,original.matrixWorld.elements);assert.deepEqual(Array.from(proxy.geometry.getAttribute('position').array),Array.from(original.geometry.getAttribute('position').array));
    const oldBox=new THREE.Box3().setFromObject(original),proxyBox=new THREE.Box3().setFromObject(proxy),visualBox=new THREE.Box3().setFromObject(visual);
    assert.ok(oldBox.min.distanceTo(proxyBox.min)<1e-9&&oldBox.max.distanceTo(proxyBox.max)<1e-9);
    assert.ok(oldBox.clone().expandByScalar(1e-7).containsBox(visualBox));
    const planes=softHullPlanes(original.geometry),pos=visual.geometry.getAttribute('position'),norm=visual.geometry.getAttribute('normal'),uv=visual.geometry.getAttribute('uv'),metric=visual.geometry.getAttribute('softMetricUv');
    let changed=0;
    for(let i=0;i<pos.count;i++){
      const p=new THREE.Vector3().fromBufferAttribute(pos,i),n=new THREE.Vector3().fromBufferAttribute(norm,i);
      assert.ok(planes.every(h=>h.normal.dot(p)<=h.offset+1e-6));approx(n.length(),1,1e-5);assert.ok([uv.getX(i),uv.getY(i),metric.getX(i),metric.getY(i)].every(Number.isFinite));
      const gap=Math.min(...planes.map(h=>h.offset-h.normal.dot(p)));if(gap>.012)changed++;
    }
    assert.ok(changed>pos.count*.05,`${name} should have meaningful rounded shape, not unchanged box`);
    // Convex hull means every triangle interior also stays contained.
    for(let i=0;i<pos.count;i+=3){const a=new THREE.Vector3().fromBufferAttribute(pos,i),b=new THREE.Vector3().fromBufferAttribute(pos,i+1),c=new THREE.Vector3().fromBufferAttribute(pos,i+2);assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-14);}
    tris+=pos.count/3;
    // Actual Three.js ray hits the unchanged proxy with identical distance
    // even if renderer material visibility is false.
    const c=proxy.getWorldPosition(new THREE.Vector3());const ray=new THREE.Raycaster(c.clone().add(new THREE.Vector3(0,0,2)),new THREE.Vector3(0,0,-1));
    const a=hits(ray,original),b=hits(ray,proxy);assert.equal(a.length,b.length);assert.ok(a.length>0);a.forEach((h,i)=>approx(h.distance,b[i].distance,1e-9));
  }
  // The outer placement is yawed; compare world envelope above, and the
  // original fitted content scale/position rather than its rotated AABB.
  assert.deepEqual(soft.content.scale.toArray(),base.content.scale.toArray());
  assert.deepEqual(soft.content.position.toArray(),base.content.position.toArray());
  const target=sofaSeatLocalPose([.78,1.55,.97],{xMin:-.828630149,xMax:.828630149,zMin:-.346969098,zMax:.346969098,yMax:.84})!;
  const seatRayOrigin=outerSoft.localToWorld(new THREE.Vector3(target[0],1.8,target[2]));const ray=new THREE.Raycaster(seatRayOrigin,new THREE.Vector3(0,-1,0));
  const oldSeat=hits(ray,get(base,'Sofa_Seat_R'))[0],newSeat=hits(ray,get(soft,'SoftVisual_Sofa_Seat_R'))[0];
  assert.ok(oldSeat&&newSeat);assert.ok(oldSeat.point.y-newSeat.point.y>=-1e-6&&oldSeat.point.y-newSeat.point.y<.004,'seat top support retained');
  const arm=get(soft,'Sofa_Arm_R'),armVisual=get(soft,'SoftVisual_Sofa_Arm_R');assert.ok(new THREE.Box3().setFromObject(arm).clone().expandByScalar(1e-6).containsBox(new THREE.Box3().setFromObject(armVisual)));
  for(const o of soft.content.children)if(o instanceof THREE.Mesh&&o.name.includes('StitchedEdge'))tris+=(o.geometry.index?.count??o.geometry.getAttribute('position').count)/3;
  assert.ok(tris<=25000,`triangles ${tris}`);
  clean(base,soft);
});

test('shared scanned texture/tint; physical UV chart, soft continuous seams, fallback and disposal',()=>{
  const soft=makeG13ModernSofa(true,true,true),visuals=visualMeshes(soft),seat=get(soft,'SoftVisual_Sofa_Seat_R'),material=seat.material as THREE.MeshPhysicalMaterial;
  assert.equal(material.color.getHex(),G13_PROTOTYPE_BLUE);assert.equal(material.map,null);
  const bad=maps();bad.normal.image={width:2,height:2};assert.equal(soft.applyScannedLinen?.(bad),false);assert.equal(material.map,null);
  const good=maps();assert.ok(soft.applyScannedLinen?.(good));assert.equal(material.map,good.diffuse);assert.equal(material.normalMap,good.normal);assert.equal(material.roughnessMap,good.roughness);material.color.toArray().forEach((v,i)=>approx(v,g13DarkLinenTintLinear()[i]));
  for(const v of visuals){const g=v.geometry,pos=g.getAttribute('position'),uv=g.getAttribute('uv'),metric=g.getAttribute('softMetricUv');
    for(let i=0;i<uv.count;i+=13){approx(uv.getX(i)-uv.getX(0),metric.getX(i)-metric.getX(0),1e-5);approx(uv.getY(i)-uv.getY(0),metric.getY(i)-metric.getY(0),1e-5);}
    // For every chart triangle edge whose other chart coordinate is equal,
    // physical UV increments are measured along the actual fitted surface.
    const world=(i:number)=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(v.matrixWorld);
    let checked=0;for(let i=0;i<pos.count;i+=3)for(const [a,b] of [[i,i+1],[i+1,i+2],[i+2,i]]){
      const dx=Math.abs(metric.getX(a)-metric.getX(b)),dy=Math.abs(metric.getY(a)-metric.getY(b));
      if(dx<1e-6&&dy>1e-5){approx(dy*G13_LINEN_TILE_M[1],world(a).distanceTo(world(b)),2e-5);checked++;}
      if(dy<1e-6&&dx>1e-5){approx(dx*G13_LINEN_TILE_M[0],world(a).distanceTo(world(b)),2e-5);checked++;}
    }assert.ok(checked>0);
  }
  // No new image/texture download path: new visual shape is source geometry
  // and existing scene builder still uses the same three validated maps.
  const source=readFileSync('src/three/g13SoftSofa.ts','utf8');assert.doesNotMatch(source,/TextureLoader|fetch\(|new Image|new THREE\.Texture/);
  const seams=soft.content.children.filter((o):o is THREE.Mesh=>o instanceof THREE.Mesh&&o.name.includes('_Review_StitchedEdge'));
  assert.equal(seams.length,6);for(const seam of seams){assert.equal(seam.visible,true);const visual=get(soft,seam.name.replace('_Review_StitchedEdge',''));
    const proxy=get(soft,visual.name.replace('SoftVisual_',''));const planes=softHullPlanes(proxy.geometry),pos=seam.geometry.getAttribute('position');
    // Sample against the actual tessellated visual shell, not its ideal
    // analytic surface. Every tube point is within 3mm of it; continuous
    // piping is neither a floating rectangular loop nor a hard box edge.
    const testMat=new THREE.MeshBasicMaterial(),localShell=new THREE.Mesh(visual.geometry,testMat);
    for(let i=0;i<pos.count;i++){const p=new THREE.Vector3().fromBufferAttribute(pos,i);assert.ok(planes.every(h=>h.normal.dot(p)<h.offset+(proxy.name.includes('Scatter')?.006:1e-6)));
      if(i%4===0){const dir=p.clone().normalize(),hit=new THREE.Raycaster(dir.clone().multiplyScalar(2),dir.clone().negate()).intersectObject(localShell,false)[0];assert.ok(hit);assert.ok(Math.abs(p.length()-hit.point.length())<.003);}}
    testMat.dispose();assert.ok(seam.geometry.boundingSphere!.radius>0);
    assert.ok(new THREE.Box3().setFromObject(proxy).expandByScalar(1e-6).containsBox(new THREE.Box3().setFromObject(seam)));
    assert.ok(new THREE.Box3().setFromObject(proxy).expandByScalar(1e-6).containsBox(new THREE.Box3().setFromObject(visual)));
  }
  const count=soft.resources.length,disposed=new Set();for(const r of soft.resources){if('addEventListener' in r)(r as any).addEventListener('dispose',()=>disposed.add(r));r.dispose();}assert.ok(disposed.size>=count-1);
  for(const t of [...Object.values(good),...Object.values(bad)])t.dispose();
});

test('Measure and Inspect choose true visible soft shell, interaction excludes hidden proxy and retains other targets',()=>{
  const soft=makeG13ModernSofa(true,true,true),outer=place(soft),proxy=get(soft,'Sofa_Seat_R'),visual=get(soft,'SoftVisual_Sofa_Seat_R');
  const camera=new THREE.PerspectiveCamera(55,1,.04,85);let ray=new THREE.Raycaster(),dist=0,visibleHit:THREE.Intersection|undefined;
  // Find a front-edge ray where original box and lofted visible shell differ.
  for(const x of [-.30,-.22,.20,.28])for(const y of [.025,.05,.07]){
    const aim=visual.localToWorld(new THREE.Vector3(x,y,.12)),origin=visual.localToWorld(new THREE.Vector3(x,y,2));camera.position.copy(origin);camera.lookAt(aim);camera.updateMatrixWorld(true);ray.setFromCamera(new THREE.Vector2(0,0),camera);
    const a=hits(ray,proxy)[0],b=hits(ray,visual)[0];if(a&&b&&b.distance-a.distance>.015){visibleHit=b;dist=b.distance-a.distance;break;}
  }
  // Re-aim using a deterministic selected hit (the previous loop may have
  // visited later candidates); avoid reading any hidden state from the UI.
  assert.ok(visibleHit&&dist>.015);const p=visibleHit.point;camera.position.copy(p).add(outer.localToWorld(new THREE.Vector3(0,0,2)).sub(outer.getWorldPosition(new THREE.Vector3())));camera.lookAt(p);camera.updateMatrixWorld(true);ray.setFromCamera(new THREE.Vector2(),camera);
  const expect=hits(ray,visual)[0];assert.ok(expect);
  const result=inspectAtNdc({space:'lowergf',ndcX:0,ndcY:0,camera,targets:[proxy,visual]});assert.ok(result);assert.match(result.title,/Sofa \(Review\)/);assert.ok(new THREE.Vector3().fromArray(result.hitPoint).distanceTo(expect.point)<.009);
  let snapshot:MeasureSnapshot|undefined;const measure=new MeasureTool3D({onChange:s=>{snapshot=s;},onRequestRender:()=>{}});measure.setEnabled(true);measure.setSnapCorners(false);assert.ok(measure.handleClick(0,0,camera,[proxy,visual]));assert.ok(snapshot?.pendingStart);const normal=expect.face!.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(visual.matrixWorld)).normalize();if(normal.dot(ray.ray.direction)>0)normal.negate();const marker=expect.point.clone().addScaledVector(normal,.008);assert.ok(new THREE.Vector3().fromArray(snapshot.pendingStart).distanceTo(marker)<1e-6);measure.dispose();
  const other=new THREE.Mesh(new THREE.BoxGeometry(1,1,1));const original=[proxy,other],pick=g13SoftPickColliders(original,[visual]);assert.deepEqual(pick,[other,visual]);assert.equal(g13SoftPickColliders(original,[]),original);
  other.geometry.dispose();clean(soft);
});
