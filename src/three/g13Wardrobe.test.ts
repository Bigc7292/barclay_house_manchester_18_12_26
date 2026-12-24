import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
import {makeG13Wardrobe,createWardrobeObstacleCache,g13WardrobeRequested,useG13Wardrobe,setWardrobeAngle,wardrobeSweepClear,WARDROBE_ENVELOPE,WARDROBE_MAX_OPEN,wardrobeMaxOpen} from './g13Wardrobe';
import {resolveInteractiveHit} from './interactivePropsThree';
const q='?space=lowergf&unit=g13&g13WardrobeReview=1';
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
test('strict selected G13 room gate mounts only authored wardrobe for subsequent Bedroom1 access',()=>{
 assert.equal(g13WardrobeRequested(q,'g13_bed1'),true);
 for(const bad of ['',q.replace('unit=g13','unit=g12'),q.replace('=1','=%31'),q+'&g13WardrobeReview=1',q.replace('unit=g13','unit=g%31%33'),q.replace('space=lowergf','space=lower%67f')])assert.equal(g13WardrobeRequested(bad,'g13_bed1'),false);
 for(const p of ['g13_overview','g13_lounge','g13_kitchen','g13_bed1','g13_bed2','g13_bath'])assert.equal(g13WardrobeRequested(q,p),true);
 for(const p of ['g13_unknown','g11_bed','g12_bed1','lgf_all'])assert.equal(g13WardrobeRequested(q,p),false);
 assert.equal(useG13Wardrobe('g13_wardrobe1',true),true);assert.equal(useG13Wardrobe('g13_wardrobe2',true),false);assert.equal(useG13Wardrobe('g13_wardrobe1',false),false);
});
test('closed envelope, fitted anchor, nonblank shelf/rail contents and two leaf pivots',()=>{
 const p=makeG13Wardrobe(),b=new THREE.Box3().setFromObject(p.group);b.getSize(new THREE.Vector3()).toArray().forEach((v,i)=>close(v,WARDROBE_ENVELOPE[i]));close(b.min.y,0);
 const f=LOWER_GF_FURNITURE.find(f=>f.id==='g13_wardrobe1')!;
 assert.deepEqual(f.position,[-6.631,-.7,3.87]);assert.ok(f.collidable);
 assert.equal(p.leaves.length,2);assert.equal(p.group.children.filter(o=>o.name==='Wardrobe_Shelf').length,4);
 assert.equal(p.group.children.filter(o=>o.name==='Wardrobe_HungGarment').length,3);
 assert.equal(p.group.children.filter(o=>o.name==='Wardrobe_FoldedClothes').length,6);
 assert.ok(p.group.getObjectByName('Wardrobe_HangingRail'));
 assert.equal(p.body.userData.g13WardrobeProxy,true);
 p.resources.forEach(r=>r.dispose());
});
test('independent hinges open outwards and restore exact closed envelope; guard rejects blocked sweep',()=>{
 const p=makeG13Wardrobe(),[l,r]=p.leaves;const b0=new THREE.Box3().setFromObject(p.group);
 assert.equal(wardrobeSweepClear(l,WARDROBE_MAX_OPEN,[],null),true);
 setWardrobeAngle(l,WARDROBE_MAX_OPEN);
 assert.ok(new THREE.Box3().setFromObject(l.pivot).max.z>b0.max.z+.25);
 close(r.angle,0);setWardrobeAngle(l,0);
 assert.deepEqual(new THREE.Box3().setFromObject(p.group).min.toArray(),b0.min.toArray());
 assert.deepEqual(new THREE.Box3().setFromObject(p.group).max.toArray(),b0.max.toArray());
 assert.equal(wardrobeSweepClear(r,WARDROBE_MAX_OPEN,[],new THREE.Vector3(.22,.9,.55)),false);
 const blocker=new THREE.Box3(new THREE.Vector3(-.6,0,.3),new THREE.Vector3(.08,1.7,.7));
 assert.equal(wardrobeSweepClear(l,WARDROBE_MAX_OPEN,[blocker],null),false);
 close(l.angle,0);close(r.angle,0);
 p.resources.forEach(r=>r.dispose());
});
test('existing room position, partition and approximate nightstand catalogue bounds leave room for 65/50 degree swing',()=>{
 const p=makeG13Wardrobe(),outer=new THREE.Group();const f=LOWER_GF_FURNITURE.find(f=>f.id==='g13_wardrobe1')!;
 outer.position.set(...f.position);outer.rotation.y=f.rotY;outer.add(p.group);outer.updateMatrixWorld(true);
 const obstacles:THREE.Box3[]=[];
 for(const id of ['g13_bed1_ns_e','g13_bed1_ns_w']){
  const n=LOWER_GF_FURNITURE.find(x=>x.id===id)!;const v=new THREE.Vector3(...n.position);
  obstacles.push(new THREE.Box3(v.clone().add(new THREE.Vector3(-.23,0,-.19)),v.clone().add(new THREE.Vector3(.23,.58,.19))));
 }
 obstacles.push(new THREE.Box3(new THREE.Vector3(-6.316,-.7,1.85),new THREE.Vector3(-6.184,2.45,4.8)));
 // Prior bed's conservative catalogue bound, at the authored centre and yaw.
 const bed=LOWER_GF_FURNITURE.find(x=>x.id==='g13_bed1')!; const bedBox=new THREE.Box3(new THREE.Vector3(bed.position[0]-.84,-.7,bed.position[2]-1.01),new THREE.Vector3(bed.position[0]+.84,.6,bed.position[2]+1.01));obstacles.push(bedBox);
 for(const leaf of p.leaves)assert.equal(wardrobeSweepClear(leaf,wardrobeMaxOpen(leaf.side),obstacles,new THREE.Vector3(-9.72,.85,2.31)),true,leaf.side);
 assert.equal(wardrobeSweepClear(p.leaves[1],WARDROBE_MAX_OPEN,obstacles,null),false);
 p.resources.forEach(r=>r.dispose());
});
test('ray pick exact visible leaf, opaque blockers preserve existing interaction; source has scoped skip and UI',()=>{
 const p=makeG13Wardrobe(),l=p.leaves[0];
 const hit={object:l.collider,distance:1,point:new THREE.Vector3()} as THREE.Intersection;
 assert.deepEqual(resolveInteractiveHit([hit],()=>true,2),{kind:'wardrobe',side:'left',distance:1});
 assert.equal(resolveInteractiveHit([{object:new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()),distance:.5,point:new THREE.Vector3()} as THREE.Intersection,hit],()=>true,2),null);
 const viewer=readFileSync(new URL('../components/ThreeLowerGfViewer.tsx',import.meta.url),'utf8');
 const scene=readFileSync(new URL('./buildLowerGfScene.ts',import.meta.url),'utf8');
 assert.match(scene,/g13WardrobeReview = false/);assert.match(scene,/!useG13Wardrobe\(furn.id,g13WardrobeReview\)/);
 assert.match(viewer,/furnitureBoxSourceCount=-1;seatObstacleRevision\+\+/);
 assert.match(viewer,/aria-pressed=\{wardrobeOpen\[side\]\}/);
 p.resources.forEach(r=>r.dispose());
});

test('external obstacle revision refreshes a leaf sweep before its next movement',()=>{
 const wardrobe=makeG13Wardrobe(),leaf=wardrobe.leaves[0],cache=createWardrobeObstacleCache();
 let scans=0;const initial:THREE.Box3[]=[];const scan=()=>{scans++;return initial.slice()};
 const next=THREE.MathUtils.degToRad(12);
 assert.equal(wardrobeSweepClear(leaf,next,cache(leaf.side,0,scan),null),true);
 cache(leaf.side,0,scan);assert.equal(scans,1);
 setWardrobeAngle(leaf,next); // new external furniture/door occupies a later sweep
 setWardrobeAngle(leaf,THREE.MathUtils.degToRad(25));initial.push(new THREE.Box3().setFromObject(leaf.collider));setWardrobeAngle(leaf,next);
 assert.equal(wardrobeSweepClear(leaf,THREE.MathUtils.degToRad(25),cache(leaf.side,1,scan),null),false);
 assert.equal(scans,2);close(leaf.angle,next);
 cache(leaf.side,1,scan,true);assert.equal(scans,3);
 wardrobe.resources.forEach(r=>r.dispose());
});