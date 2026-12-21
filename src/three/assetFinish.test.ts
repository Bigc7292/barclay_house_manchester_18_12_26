import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {MASTER_ASSET_CATALOG} from '../data/furnishingManifest';
import index from './visibility.json';
import {softGeometry} from './softGeometry';

test('all catalog model URLs and architecture bakes have contiguous data',()=>{
 const data=fs.readFileSync('public/finish/visibility.bin');
 let end=0;
 for(const [url,{counts,offset}] of Object.entries(index)){
   assert.ok(fs.existsSync('public'+url),url);
   assert.equal(offset,end);
   assert.ok(counts.length>0 && counts.every(n=>n>0));
   end+=counts.reduce((a,b)=>a+b,0);
   if(url.startsWith('/twobed')){
     const values=data.subarray(offset,end);
     const mean=values.reduce((a,b)=>a+b,0)/values.length;
     assert.ok(mean>60 && mean<240,'avoid fully enclosed or washed-out interior');
   }
 }
 assert.equal(end,data.length);
 for(const spec of Object.values(MASTER_ASSET_CATALOG)){
   if(spec.url)assert.ok(Object.hasOwn(index,spec.url),spec.url);
 }
});
test('soft furnishings have finite vertices and valid UV and triangle indices',()=>{
 for(const part of ['pillow','throw'] as const){
   const g=softGeometry(part);
   assert.equal(g.attributes.position.count,g.attributes.uv.count);
   assert.ok(g.attributes.position.array.every(Number.isFinite));
   assert.ok(g.index!.array.every(i=>i<g.attributes.position.count));
   g.dispose();
 }
});

import * as T from 'three';
import {bakeContact} from './contactBake';
test('contact follows footprint and fades as objects lift',()=>{
 const mesh=new T.Mesh(new T.BoxGeometry(1,0.2,1));
 mesh.position.y=0.1;
 const base=bakeContact(mesh,new T.Vector3(1,0.2,1)).alpha;
 mesh.position.y+=0.45;
 const high=bakeContact(mesh,new T.Vector3(1,0.2,1)).alpha;
 assert.ok(base[3240]>0.6 && base[3240]>high[3240]);
 assert.ok(base[0]<0.01 && base.every(a=>a>=0 && a<=1));
});
