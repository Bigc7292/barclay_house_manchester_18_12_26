import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {makeG13ModernSofa,useG13ModernSofa} from './g13ModernSofa';
import {g13ArtisanScatterRequested,isG13ArtisanScatterVisual,prepareG13ArtisanScatters,G13_ARTISAN_SCATTER_FIT} from './g13ArtisanScatter';
import {g13SoftPickColliders,isG13SoftVisual} from './g13SoftSofa';
import {configureG13LinenTexture,G13_LINEN_TILE_M} from './g13ScannedLinen';
import {inspectAtNdc} from './inspectSpecs';
import {MeasureTool3D,type MeasureSnapshot} from './measureTool';
import {sofaSeatLocalPose} from '../utils/g13Seat';
const q='?space=lowergf&unit=g13&preset=g13_lounge&g13ModernSofaReview=1&g13LinenReview=1&g13DarkLinenReview=1&g13SoftSofaReview=1&g13SculptedSofaReview=1&g13ArtisanScatterReview=1';
const close=(a:number,b:number,t=1e-7)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
type Sofa=ReturnType<typeof makeG13ModernSofa>;
const get=(p:Sofa,n:string)=>p.content.getObjectByName(n) as THREE.Mesh;
const visuals=(p:Sofa)=>p.content.children.filter((o):o is THREE.Mesh=>o instanceof THREE.Mesh&&isG13ArtisanScatterVisual(o));
const oldRays=(p:Sofa)=>p.content.children.filter((o):o is THREE.Mesh=>o instanceof THREE.Mesh&&isG13SoftVisual(o));
const clean=(...p:Sofa[])=>{for(const x of p)for(const r of x.resources)r.dispose();};
const maps=()=>{const k=(role:'diffuse'|'normal'|'roughness')=>configureG13LinenTexture(new THREE.Texture({width:1024,height:1026} as any),role,2);return{diffuse:k('diffuse'),normal:k('normal'),roughness:k('roughness')};};
const place=(p:Sofa)=>{const g=new THREE.Group();g.name='Furn_g13_sofa';g.position.set(-8.598,-.7,-1.821);g.rotation.y=.2638;g.add(p.content);g.updateMatrixWorld(true);return g;};

test('artisan scatter is a strict defaults-off exact canonical G13 route and all prior style gates',()=>{
  assert.equal(g13ArtisanScatterRequested(q,'g13_lounge'),true);
  for(const preset of ['g13_overview','g13_lounge','g13_kitchen','g13_bed1','g13_bed2','g13_bath'])assert.equal(g13ArtisanScatterRequested(q.replace('preset=g13_lounge','preset='+preset),preset),true);
  for(const bad of ['',q.replace('unit=g13','unit=g12'),q+'&unit=g13',q.replace('space=lowergf','space=building'),q.replace('preset=g13_lounge','preset=g12_lounge'),q+'&preset=g13_lounge',q.replace('&preset=g13_lounge',''),q.replace('g13ArtisanScatterReview=1','g13ArtisanScatterReview=%31'),q+'&g13ArtisanScatterReview=1',q.replace('&g13SculptedSofaReview=1',''),q.replace('&g13SoftSofaReview=1',''),q.replace('&g13DarkLinenReview=1','')])assert.equal(g13ArtisanScatterRequested(bad,'g13_lounge'),false,bad);
  assert.equal(g13ArtisanScatterRequested(q,'g13_bed1'),false);assert.equal(useG13ModernSofa('g12_sofa',true),false);
  const a=makeG13ModernSofa(true,true,true,true),off=makeG13ModernSofa(true,true,true,true,false),wrong=makeG13ModernSofa(true,true,true,false,true);
  assert.deepEqual(a.content.children.map(o=>o.name),off.content.children.map(o=>o.name));assert.equal(visuals(a).length,0);assert.equal(visuals(off).length,0);assert.equal(visuals(wrong).length,0);clean(a,off,wrong);
  const viewer=readFileSync('src/components/ThreeLowerGfViewer.tsx','utf8'),scene=readFileSync('src/three/buildLowerGfScene.ts','utf8');
  assert.match(viewer,/g13ArtisanScatterRequested\(window\.location\.search, activePresetRef\.current\)/);assert.match(scene,/g13ArtisanScatterReview = false/);assert.match(scene,/if \(useG13ModernSofa\(f\.id, g13ModernSofaReview\)\)/);
  assert.match(viewer,/mesh instanceof THREE\.Mesh && !isG13ArtisanScatterVisual\(mesh\)/);
});

test('artist visuals replace only scatter color/shadow, every prior mesh and interactive ray remain exact',()=>{
  const a=makeG13ModernSofa(true,true,true,true),b=makeG13ModernSofa(true,true,true,true,true),ga=place(a),gb=place(b),ma=maps(),mb=maps();assert.ok(a.applyScannedLinen?.(ma));assert.ok(b.applyScannedLinen?.(mb));
  assert.equal(b.content.userData.g13ArtisanScatterReview,true);assert.equal(visuals(b).length,2);assert.equal(b.colliders.length,a.colliders.length);assert.deepEqual(a.colliders.map(m=>m.name),b.colliders.map(m=>m.name));
  assert.deepEqual(b.content.children.filter(o=>!isG13ArtisanScatterVisual(o)).map(o=>o.name),a.content.children.map(o=>o.name));
  for(const m of a.content.children){if(!(m instanceof THREE.Mesh))continue;const n=get(b,m.name);assert.deepEqual(n.matrixWorld.elements,m.matrixWorld.elements,m.name);assert.deepEqual(n.geometry.getAttribute('position').array,m.geometry.getAttribute('position').array,m.name);assert.deepEqual(n.geometry.index?.array,m.geometry.index?.array);assert.deepEqual(n.geometry.getAttribute('uv').array,m.geometry.getAttribute('uv').array);assert.equal(n.visible,m.visible);
    if(/^SoftVisual_Sofa_Scatter_[LR](_Review_StitchedEdge)?$/.test(m.name)){assert.equal((n.material as THREE.Material).visible,false);assert.equal(n.castShadow,false);}else{assert.equal((n.material as THREE.Material).visible,(m.material as THREE.Material).visible);assert.equal(n.castShadow,m.castShadow);assert.equal(n.receiveShadow,m.receiveShadow);}
  }
  const ar=g13SoftPickColliders(a.colliders,oldRays(a)),br=g13SoftPickColliders(b.colliders,oldRays(b));assert.deepEqual(ar.map(o=>o.name),br.map(o=>o.name));assert.equal(br.some(isG13ArtisanScatterVisual),false);
  for(const side of ['L','R']){const m=get(a,'SoftVisual_Sofa_Scatter_'+side),n=get(b,m.name),origin=m.localToWorld(new THREE.Vector3(0,0,2)),aim=m.localToWorld(new THREE.Vector3()),ray=new THREE.Raycaster(origin,aim.sub(origin).normalize());const h=ray.intersectObject(m,false),k=ray.intersectObject(n,false);assert.ok(h.length>0);assert.deepEqual(k.map(x=>x.distance),h.map(x=>x.distance));}
  const ba=new THREE.Box3().setFromObject(ga),bb=new THREE.Box3().setFromObject(gb);close(ba.min.distanceTo(bb.min),0,1e-9);close(ba.max.distanceTo(bb.max),0,1e-9);assert.deepEqual(a.content.scale.toArray(),b.content.scale.toArray());assert.deepEqual(a.content.position.toArray(),b.content.position.toArray());
  const fittedBounds=(outer:THREE.Group)=>{const b=new THREE.Box3(),inv=outer.matrixWorld.clone().invert();outer.traverse(obj=>{if(obj instanceof THREE.Mesh&&obj.visible){obj.geometry.computeBoundingBox();if(obj.geometry.boundingBox)b.union(obj.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(obj.matrixWorld)));}});return{xMin:b.min.x,xMax:b.max.x,zMin:b.min.z,zMax:b.max.z,yMax:b.max.y};};
  const b0=fittedBounds(ga),b1=fittedBounds(gb);for(const k of Object.keys(b0) as Array<keyof typeof b0>)close(b0[k],b1[k],1e-9);
  const pose=sofaSeatLocalPose([.78,1.55,.97],b0),pose2=sofaSeatLocalPose([.78,1.55,.97],b1);assert.ok(pose&&pose2);pose.forEach((x,i)=>close(x,pose2[i],1e-9));
  for(const x of visuals(b)){assert.equal(x.userData.g13SoftVisual,undefined);assert.equal(x.castShadow,true);assert.equal((x.material as THREE.MeshPhysicalMaterial).map,mb.diffuse);assert.equal((x.material as THREE.MeshPhysicalMaterial).normalMap,mb.normal);assert.equal((x.material as THREE.MeshPhysicalMaterial).roughnessMap,mb.roughness);}
  clean(a,b);for(const x of [...Object.values(ma),...Object.values(mb)])x.dispose();
});

/** Ray checks use the actual current tessellated visible support surfaces,
 * not their AABBs. Include all vertices and triangle centers. */
test('both distinct artisan pillows fit conservative prior bounds and touch actual seat/back without penetrating arm',()=>{
  const p=makeG13ModernSofa(true,true,true,true,true),c=p.content;c.updateMatrixWorld(true);const double=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const support=(name:string)=>{const a=get(p,name),m=new THREE.Mesh(a.geometry,double);m.matrixWorld.copy(a.matrixWorld);m.matrixAutoUpdate=false;return m;};
  const ray=new THREE.Raycaster(),v=new THREE.Vector3(),t0=new THREE.Vector3(),t1=new THREE.Vector3(),t2=new THREE.Vector3(),origin=new THREE.Vector3(),direction=new THREE.Vector3();
  for(const side of ['L','R'] as const){const sign=side==='L'?-1:1,mesh=get(p,'ArtisanVisual_Sofa_Scatter_'+side),old=get(p,'SoftVisual_Sofa_Scatter_'+side),g=mesh.geometry,attr=g.getAttribute('position'),index=g.index!,normal=g.getAttribute('normal'),metric=g.getAttribute('softMetricUv');
    assert.equal(index.count/3,side==='L'?2122:2116);assert.equal(attr.count,side==='L'?1064:1060);assert.equal(mesh.scale.x,G13_ARTISAN_SCATTER_FIT[side].scale);assert.ok(new THREE.Box3().setFromObject(old).expandByScalar(.0001).containsBox(new THREE.Box3().setFromObject(mesh)));
    const surfaces=[support('SoftVisual_Sofa_Seat_'+side),support('SoftVisual_Sofa_Back_Cushion_'+side),support('SoftVisual_Sofa_Arm_'+side)];
    const mins=[Infinity,Infinity,Infinity],near=[0,0,0],counts=[0,0,0];
    function sample(point:THREE.Vector3){point.applyMatrix4(mesh.matrixWorld);for(let i=0;i<3;i++){if(i===0){origin.set(point.x,1.5,point.z);direction.set(0,-1,0);}else if(i===1){origin.set(point.x,point.y,1.5);direction.set(0,0,-1);}else{origin.set(-sign*1.5,point.y,point.z);direction.set(sign,0,0);}ray.set(origin,direction);const hit=ray.intersectObject(surfaces[i],false)[0];if(!hit)continue;const d=i===0?point.y-hit.point.y:i===1?point.z-hit.point.z:sign*(hit.point.x-point.x);mins[i]=Math.min(mins[i],d);counts[i]++;if(d>=-.001&&d<=.005)near[i]++;}}
    for(let i=0;i<attr.count;i++){sample(v.fromBufferAttribute(attr,i));close(Math.hypot(normal.getX(i),normal.getY(i),normal.getZ(i)),1,1e-6);assert.ok(Number.isFinite(metric.getX(i))&&Number.isFinite(metric.getY(i)));}
    let physicalArea=0,metricArea=0;
    for(let i=0;i<index.count;i+=3){const x=index.getX(i),y=index.getX(i+1),z=index.getX(i+2);t0.fromBufferAttribute(attr,x);t1.fromBufferAttribute(attr,y);t2.fromBufferAttribute(attr,z);sample(v.copy(t0).add(t1).add(t2).multiplyScalar(1/3));t0.applyMatrix4(mesh.matrixWorld);t1.applyMatrix4(mesh.matrixWorld);t2.applyMatrix4(mesh.matrixWorld);const ar=t1.sub(t0).cross(t2.sub(t0)).length()*.5;assert.ok(ar>1e-14);physicalArea+=ar;const ua=Math.abs((metric.getX(y)-metric.getX(x))*(metric.getY(z)-metric.getY(x))-(metric.getY(y)-metric.getY(x))*(metric.getX(z)-metric.getX(x)))*.5;assert.ok(ua>1e-12);metricArea+=ua*G13_LINEN_TILE_M[0]*G13_LINEN_TILE_M[1];}
    close(metricArea/physicalArea,1,1e-5);assert.ok(counts.every(n=>n>0));assert.ok(near[0]>0&&near[1]>0,`${side} lacks contact seat/back ${near}`);assert.ok(mins.every(d=>d>=-.001),`${side} visual penetration ${mins}`);assert.ok(mins[0]<=.005&&mins[1]<=.005);console.log('artisan contact',side,{minSeatM:mins[0],minBackM:mins[1],minArmM:mins[2],nearSeat:near[0],nearBack:near[1],samples:counts});
  }
  assert.equal(new THREE.Box3().setFromObject(get(p,'ArtisanVisual_Sofa_Scatter_L')).intersectsBox(new THREE.Box3().setFromObject(get(p,'ArtisanVisual_Sofa_Scatter_R'))),false);double.dispose();clean(p);
});

test('inspection and measuring see the actual new rendered fabric; failed pair preparation rolls back atomically',()=>{
  const p=makeG13ModernSofa(true,true,true,true,true),old=get(p,'SoftVisual_Sofa_Scatter_R'),visual=get(p,'ArtisanVisual_Sofa_Scatter_R'),outer=place(p);const m=maps();assert.ok(p.applyScannedLinen?.(m));
  const camera=new THREE.PerspectiveCamera(55,1,.04,85),aim=visual.localToWorld(new THREE.Vector3()),origin=visual.localToWorld(new THREE.Vector3(0,0,2));camera.position.copy(origin);camera.lookAt(aim);camera.updateMatrixWorld(true);
  const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(),camera);const hit=ray.intersectObject(visual,false)[0];assert.ok(hit);const result=inspectAtNdc({space:'lowergf',ndcX:0,ndcY:0,camera,targets:[old,visual]});assert.ok(result);assert.match(result.title,/Sofa \(Review\)/);assert.ok(new THREE.Vector3().fromArray(result.hitPoint).distanceTo(hit.point)<.009);
  let snapshot:MeasureSnapshot|undefined;const measure=new MeasureTool3D({onChange:s=>{snapshot=s;},onRequestRender:()=>{}});measure.setEnabled(true);measure.setSnapCorners(false);assert.ok(measure.handleClick(0,0,camera,[old,visual]));assert.ok(snapshot?.pendingStart);const n=hit.face!.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(visual.matrixWorld)).normalize();if(n.dot(ray.ray.direction)>0)n.negate();assert.ok(new THREE.Vector3().fromArray(snapshot.pendingStart).distanceTo(hit.point.clone().addScaledVector(n,.008))<1e-6);measure.dispose();
  const rollback=makeG13ModernSofa(true,true,true,true);const removed=get(rollback,'SoftVisual_Sofa_Scatter_R'),left=get(rollback,'SoftVisual_Sofa_Scatter_L'),material=left.material;rollback.content.remove(removed);assert.equal(prepareG13ArtisanScatters(rollback.content),null);assert.equal(visuals(rollback).length,0);assert.equal(left.material,material);assert.equal((material as THREE.Material).visible,true);clean(p,rollback);for(const t of Object.values(m))t.dispose();
});
