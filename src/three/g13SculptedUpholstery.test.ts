import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeG13ModernSofa} from './g13ModernSofa';
import {g13SculptedSofaRequested,isG13SoftVisual,isG13SoftCollisionProxy,g13SoftPickColliders,softHullPlanes} from './g13SoftSofa';
import {configureG13LinenTexture,g13DarkLinenTintLinear,G13_LINEN_TILE_M} from './g13ScannedLinen';
import {sofaSeatLocalPose} from '../utils/g13Seat';
import {inspectAtNdc} from './inspectSpecs';
import {MeasureTool3D,type MeasureSnapshot} from './measureTool';
const q='?space=lowergf&unit=g13&g13ModernSofaReview=1&g13LinenReview=1&g13DarkLinenReview=1&g13SoftSofaReview=1&g13SculptedSofaReview=1';
const get=(p:ReturnType<typeof makeG13ModernSofa>,n:string)=>p.content.getObjectByName(n) as THREE.Mesh;
const visuals=(p:ReturnType<typeof makeG13ModernSofa>)=>p.content.children.filter((o):o is THREE.Mesh=>o instanceof THREE.Mesh&&isG13SoftVisual(o));
const close=(a:number,b:number,t=1e-6)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
const clean=(...p:ReturnType<typeof makeG13ModernSofa>[])=>{for(const x of p)for(const r of x.resources)r.dispose();};
const maps=()=>{const k=(role:'diffuse'|'normal'|'roughness')=>configureG13LinenTexture(new THREE.Texture({width:1024,height:1026} as any),role,2);return{diffuse:k('diffuse'),normal:k('normal'),roughness:k('roughness')};};
const place=(p:ReturnType<typeof makeG13ModernSofa>)=>{const g=new THREE.Group();g.name='Furn_g13_sofa';g.position.set(-8.598,-.7,-1.821);g.rotation.y=.2638;g.add(p.content);g.updateMatrixWorld(true);return g;};

test('strict sculpt flag requires exact G13 selected room and complete prior style flags, default prior visual unchanged',()=>{
  assert.equal(g13SculptedSofaRequested(q,'g13_lounge'),true);
  for(const bad of ['',q.replace('unit=g13','unit=g12'),q+'&unit=g13',q.replace('space=lowergf','space=building'),q.replace('g13SculptedSofaReview=1','g13SculptedSofaReview=%31'),q+'&g13SculptedSofaReview=1',q.replace('&g13SoftSofaReview=1',''),q.replace('&g13DarkLinenReview=1','')])assert.equal(g13SculptedSofaRequested(bad,'g13_lounge'),false);
  for(const p of ['g13_overview','g13_lounge','g13_kitchen','g13_bed1','g13_bed2','g13_bath'])assert.equal(g13SculptedSofaRequested(q,p),true);
  for(const p of ['g12_lounge','g13_unknown','lgf_all'])assert.equal(g13SculptedSofaRequested(q,p),false);
  const old=makeG13ModernSofa(true,true,true),off=makeG13ModernSofa(true,true,true,false),wrong=makeG13ModernSofa(true,false,true,true);
  for(const m of visuals(old)){const v=get(off,m.name);assert.deepEqual(m.geometry.getAttribute('position').array,v.geometry.getAttribute('position').array);assert.equal(m.geometry.index,v.geometry.index);}
  assert.equal(visuals(wrong).length,0);clean(old,off,wrong);
});

test('sculpted upholstery has meaningful asymmetric drape and rounded base, exact contained source hull and fitted seat support',()=>{
  const prior=makeG13ModernSofa(true,true,true),sculpt=makeG13ModernSofa(true,true,true,true),p=place(prior),g=place(sculpt),newVisuals=visuals(sculpt);
  assert.equal(newVisuals.length,10);assert.equal(prior.colliders.length,sculpt.colliders.length);
  assert.ok(new THREE.Box3().setFromObject(p).min.distanceTo(new THREE.Box3().setFromObject(g).min)<1e-9&&new THREE.Box3().setFromObject(p).max.distanceTo(new THREE.Box3().setFromObject(g).max)<1e-9);
  const rayMat=new THREE.MeshBasicMaterial();let tris=0,vertices=0;
  for(const v of newVisuals){
    const name=v.name.replace('SoftVisual_',''),proxy=get(sculpt,name),old=get(prior,name),oldVisual=prior.content.getObjectByName(v.name) as THREE.Mesh|undefined,mat=proxy.material as THREE.Material;
    assert.equal(proxy.visible,true);assert.equal(mat.visible,false);assert.equal(mat.colorWrite,false);assert.equal(mat.depthWrite,false);assert.equal(proxy.castShadow,false);assert.ok(isG13SoftCollisionProxy(proxy));
    assert.deepEqual(proxy.matrixWorld.elements,old.matrixWorld.elements);assert.deepEqual(proxy.geometry.getAttribute('position').array,old.geometry.getAttribute('position').array);
    const oldB=new THREE.Box3().setFromObject(old),vB=new THREE.Box3().setFromObject(v);assert.ok(oldB.clone().expandByScalar(1e-6).containsBox(vB));
    const planes=softHullPlanes(old.geometry),pos=v.geometry.getAttribute('position'),norm=v.geometry.getAttribute('normal'),uv=v.geometry.getAttribute('softMetricUv'),idx=v.geometry.index!;
    assert.ok(idx);vertices+=pos.count;tris+=idx.count/3;
    for(let i=0;i<pos.count;i++){const pt=new THREE.Vector3().fromBufferAttribute(pos,i),n=new THREE.Vector3().fromBufferAttribute(norm,i);assert.ok(planes.every(h=>h.normal.dot(pt)<=h.offset+1e-6));close(n.length(),1,1e-5);assert.ok(Number.isFinite(uv.getX(i))&&Number.isFinite(uv.getY(i)));}
    for(let i=0;i<idx.count;i+=3){const a=new THREE.Vector3().fromBufferAttribute(pos,idx.getX(i)),b=new THREE.Vector3().fromBufferAttribute(pos,idx.getX(i+1)),c=new THREE.Vector3().fromBufferAttribute(pos,idx.getX(i+2));assert.ok(b.sub(a).cross(c.sub(a)).lengthSq()>1e-15);}
    // Actual mesh ray samples quantify a visibly different silhouette rather
    // than relying on vertex count or material color. No image is fabricated.
    const oldMesh=new THREE.Mesh((oldVisual??old).geometry,rayMat),newMesh=new THREE.Mesh(v.geometry,rayMat),deltas:number[]=[];
    for(let i=0;i<16;i++)for(let j=0;j<12;j++){const phi=2*Math.PI*i/16,t=Math.PI*(j+.5)/12,dir=new THREE.Vector3(Math.sin(t)*Math.cos(phi),Math.cos(t),Math.sin(t)*Math.sin(phi));const ray=new THREE.Raycaster(dir.clone().multiplyScalar(3),dir.clone().negate()),a=ray.intersectObject(oldMesh,false)[0],b=ray.intersectObject(newMesh,false)[0];assert.ok(a&&b);deltas.push(Math.abs(a.distance-b.distance));}
    deltas.sort((a,b)=>a-b);assert.ok(deltas[Math.floor(deltas.length*.95)]>=.014,`${name} must have meaningful profile difference`);
    const center=proxy.getWorldPosition(new THREE.Vector3()),ray=new THREE.Raycaster(center.clone().add(new THREE.Vector3(0,0,2)),new THREE.Vector3(0,0,-1));assert.deepEqual(ray.intersectObject(proxy,false).map(h=>h.distance),ray.intersectObject(old,false).map(h=>h.distance));
  }
  // Asymmetric seat/back folds are actual geometry: left and mirrored right
  // positions differ meaningfully, not just UV phase or lighting.
  for(const part of ['Seat','Back_Cushion','Scatter']){const l=get(sculpt,`SoftVisual_Sofa_${part}_L`).geometry.getAttribute('position'),rr=get(sculpt,`SoftVisual_Sofa_${part}_R`).geometry.getAttribute('position');let maximum=0;for(let i=0;i<l.count;i++)maximum=Math.max(maximum,Math.abs(l.getY(i)-rr.getY(i)),Math.abs(l.getZ(i)-rr.getZ(i)));assert.ok(maximum>.003);}
  const support=sofaSeatLocalPose([.78,1.55,.97],{xMin:-.828630149,xMax:.828630149,zMin:-.346969098,zMax:.346969098,yMax:.84})!;
  const ray=new THREE.Raycaster(g.localToWorld(new THREE.Vector3(support[0],1.8,support[2])),new THREE.Vector3(0,-1,0));const a=ray.intersectObject(get(sculpt,'Sofa_Seat_R'),false)[0],b=ray.intersectObject(get(sculpt,'SoftVisual_Sofa_Seat_R'),false)[0];assert.ok(a&&b);assert.ok(a.point.y-b.point.y>=-1e-6&&a.point.y-b.point.y<.004);
  assert.ok(vertices<22000);assert.ok(tris<=37000);rayMat.dispose();clean(prior,sculpt);
});

test('sculpted shell retains shared scanned texture/tint, real cloth seam alignment, no new asset requests, measured picking',()=>{
  const p=makeG13ModernSofa(true,true,true,true),g=place(p),proxy=get(p,'Sofa_Seat_R'),visual=get(p,'SoftVisual_Sofa_Seat_R'),mat=visual.material as THREE.MeshPhysicalMaterial,m=maps();assert.ok(p.applyScannedLinen?.(m));assert.equal(mat.map,m.diffuse);assert.equal(mat.normalMap,m.normal);assert.equal(mat.roughnessMap,m.roughness);mat.color.toArray().forEach((v,i)=>close(v,g13DarkLinenTintLinear()[i]));
  for(const v of visuals(p)){const uv=v.geometry.getAttribute('uv'),metric=v.geometry.getAttribute('softMetricUv');assert.equal(uv.count,metric.count);for(let i=0;i<uv.count;i+=17){close(uv.getX(i)-uv.getX(0),metric.getX(i)-metric.getX(0),1e-5);close(uv.getY(i)-uv.getY(0),metric.getY(i)-metric.getY(0),1e-5);}}
  const seams=p.content.children.filter((o):o is THREE.Mesh=>o instanceof THREE.Mesh&&o.name.includes('_Review_StitchedEdge'));assert.equal(seams.length,9);
  const matTemp=new THREE.MeshBasicMaterial();let seamTriangles=0;
  for(const seam of seams){const v=get(p,seam.name.replace('_Review_StitchedEdge','')),original=get(p,v.name.replace('SoftVisual_','')),localShell=new THREE.Mesh(v.geometry,matTemp),a=seam.geometry.getAttribute('position');assert.equal(seam.visible,true);seamTriangles+=seam.geometry.index!.count/3;
    // True nearest Euclidean triangle distance, not grazing radial error
    // on a long thin upholstered panel. Every sampled stitch point stays
    // within a 2mm physical shell band; some vertices remain proud/visible.
    const tri=new THREE.Triangle(),nearest=new THREE.Vector3(),idx=v.geometry.index!,positions=v.geometry.getAttribute('position');
    let proud=0;
    for(let i=0;i<a.count;i+=3){const pt=new THREE.Vector3().fromBufferAttribute(a,i),dir=pt.clone().normalize(),h=new THREE.Raycaster(dir.clone().multiplyScalar(2),dir.clone().negate()).intersectObject(localShell,false)[0];assert.ok(h);if(pt.length()>h.point.length())proud++;
      let distance=Infinity;for(let j=0;j<idx.count;j+=3){tri.a.fromBufferAttribute(positions,idx.getX(j));tri.b.fromBufferAttribute(positions,idx.getX(j+1));tri.c.fromBufferAttribute(positions,idx.getX(j+2));tri.closestPointToPoint(pt,nearest);distance=Math.min(distance,pt.distanceTo(nearest));}
      assert.ok(distance<.002,`${seam.name} detached seam ${distance}`);
    }assert.ok(proud>5,`${seam.name} hidden piping`);
    assert.ok(new THREE.Box3().setFromObject(original).expandByScalar(1e-6).containsBox(new THREE.Box3().setFromObject(seam)));
  }
  assert.ok(visuals(p).reduce((n,v)=>n+v.geometry.index!.count/3,0)+seamTriangles<45000);
  const camera=new THREE.PerspectiveCamera(55,1,.04,85);let ray=new THREE.Raycaster(),hit:THREE.Intersection|undefined;
  outer:for(const x of [-.30,-.22,.20,.28])for(const y of [.025,.05,.07]){const aim=visual.localToWorld(new THREE.Vector3(x,y,.12)),origin=visual.localToWorld(new THREE.Vector3(x,y,2));camera.position.copy(origin);camera.lookAt(aim);camera.updateMatrixWorld(true);ray.setFromCamera(new THREE.Vector2(0,0),camera);const a=ray.intersectObject(proxy,false)[0],b=ray.intersectObject(visual,false)[0];if(a&&b&&b.distance-a.distance>.015){hit=b;break outer;}}
  assert.ok(hit);const result=inspectAtNdc({space:'lowergf',ndcX:0,ndcY:0,camera,targets:[proxy,visual]});assert.ok(result);assert.match(result.title,/Sofa \(Review\)/);assert.ok(new THREE.Vector3().fromArray(result.hitPoint).distanceTo(hit.point)<.009);
  let snapshot:MeasureSnapshot|undefined;const measure=new MeasureTool3D({onChange:s=>{snapshot=s;},onRequestRender:()=>{}});measure.setEnabled(true);measure.setSnapCorners(false);assert.ok(measure.handleClick(0,0,camera,[proxy,visual]));assert.ok(snapshot?.pendingStart);const n=hit.face!.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(visual.matrixWorld)).normalize();if(n.dot(ray.ray.direction)>0)n.negate();assert.ok(new THREE.Vector3().fromArray(snapshot.pendingStart).distanceTo(hit.point.clone().addScaledVector(n,.008))<1e-6);measure.dispose();assert.deepEqual(g13SoftPickColliders([proxy],[visual]),[visual]);
  matTemp.dispose();clean(p);for(const t of Object.values(m))t.dispose();
});
