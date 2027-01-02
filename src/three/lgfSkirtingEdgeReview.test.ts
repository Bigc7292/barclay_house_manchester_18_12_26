import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {LOWER_GF_WALLS} from '../data/lowerGfPlan';
import {makeLgfSkirtingEdge,skirtingReviewScope} from './lgfSkirtingEdgeReview';
const route='?space=lowergf&unit=all&preset=lgf_all&walk=0&model=project&lgfSkirtingEdgeReview=1';
test('strict separate opt-in and actual preset',()=>{
 assert.equal(skirtingReviewScope(route,'lgf_all'),'all');
 for(const q of [route.replace('=1','=0'),route+'&lgfSkirtingEdgeReview=1',route.replace('walk=0','walk=1'),route.replace('unit=all','unit=g12')])assert.equal(skirtingReviewScope(q,'lgf_all'),null);
 assert.equal(skirtingReviewScope(route,'g12_lounge'),null);
});
test('three exact internal unsplit wall runs: real Three extrusion 20 tris, same envelope and no mutation of stock',()=>{
 let admitted=0;
 for(const w of LOWER_GF_WALLS){
  const len=Math.hypot(w.end[0]-w.start[0],w.end[1]-w.start[1]);
  const g=makeLgfSkirtingEdge('all','Wall_'+w.id,0,len,.132);
  if(!g)continue;
  admitted++;assert.ok(['g13_bed1_east','g12_lounge_tv_screen','g11_bath_north'].includes(w.id));
  assert.equal(w.wallType,'type1');assert.ok(!w.openings?.length);
  const original=new THREE.BoxGeometry(len,.085,.148);
  g.computeBoundingBox();original.computeBoundingBox();
  for(const k of ['x','y','z'] as const){
   assert.ok(Math.abs(g.boundingBox!.min[k]-original.boundingBox!.min[k])<1e-6);
   assert.ok(Math.abs(g.boundingBox!.max[k]-original.boundingBox!.max[k])<1e-6);
  }
  assert.equal(g.getAttribute('position').count/3,20);
  assert.equal(original.index!.count/3,12);
  assert.equal(makeLgfSkirtingEdge('all','Wall_'+w.id,0,len-.01,.132),null);
  assert.equal(makeLgfSkirtingEdge('all','Wall_'+w.id,.01,len+.01,.132),null);
  g.dispose();original.dispose();
 }
 assert.equal(admitted,3);
});
