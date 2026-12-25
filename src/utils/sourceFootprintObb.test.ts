import test from 'node:test';
import assert from 'node:assert/strict';
import {createSourceObb,sourceObbPointMargin,type FootprintXZ} from './sourceFootprintObb';
import {circleBoxPenetration,walkMoveBlocked} from './walkCollision';
const rot=(x:number,z:number,t:number):FootprintXZ=>[2+x*Math.cos(t)-z*Math.sin(t),3+x*Math.sin(t)+z*Math.cos(t)];
const pts=[rot(-.4,-.22,.78),rot(.4,-.22,.78),rot(.4,.22,.78),rot(-.4,.22,.78)];
const source=(polygon:readonly FootprintXZ[]=pts)=>({id:'synthetic-chair',sourcePolygon:polygon,floorY:0,qualification:'source-trace' as const});
test('rotated enclosure conservatively contains all vertices and edge samples, native yaw correct',()=>{
 const r=createSourceObb(source());assert.ok(r.ok);assert.ok(r.proof.minimumSourceMarginM>.0009);assert.equal(r.proof.sourceEdges,4);
 for(let i=0;i<4;i++)for(let k=0;k<=20;k++){const a=pts[i],b=pts[(i+1)%4],t=k/20,q:[number,number]=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];assert.ok(sourceObbPointMargin(q,r.box)>=0);assert.ok(circleBoxPenetration(...q,.34,r.box)>0);}
 assert.ok(walkMoveBlocked(2,2,0,1.5,[r.box],.34,0));
 const area=4*r.box.hx*r.box.hz;const aabb=(Math.max(...pts.map(x=>x[0]))-Math.min(...pts.map(x=>x[0])))*(Math.max(...pts.map(x=>x[1]))-Math.min(...pts.map(x=>x[1])));
 assert.ok(area<aabb);
});
test('clockwise and near-rectangular digitisation both conservatively admitted',()=>{
 for(const p of [pts.slice().reverse(),[[0,0],[.8,.01],[.82,.4],[.01,.39]] as const]){const r=createSourceObb(source(p));assert.ok(r.ok);assert.ok(p.every(q=>sourceObbPointMargin(q,r.box)>=0));}
});
test('fitted mesh proof required and every outside vertex fails closed',()=>{
 assert.equal(createSourceObb({...source(),qualification:'fitted-mesh'}).ok,false);
 const r=createSourceObb({...source(),qualification:'fitted-mesh',actualMeshHullXZ:pts});assert.ok(r.ok);assert.equal(r.proof.actualMeshHullVertices,4);
 const ill=createSourceObb({...source(),qualification:'fitted-mesh',actualMeshHullXZ:[...pts,[10,10]]});assert.equal(ill.ok,false);
});
test('concave, bowtie, duplicate, invalid, skew and unknown transforms fall back',()=>{
 for(const p of [[[0,0],[1,0],[.2,.2],[0,1]],[[0,0],[1,1],[0,1],[1,0]],[[0,0],[0,0],[1,1],[0,1]],[[NaN,0],[1,0],[1,1],[0,1]],[[0,0],[1,0],[2,1],[1,1]]] as const){const r=createSourceObb(source(p));assert.ok(!r.ok);assert.equal(r.fallback,'existing-conservative-footprint');}
 assert.equal(createSourceObb({...source(),floorY:NaN}).ok,false);
});
