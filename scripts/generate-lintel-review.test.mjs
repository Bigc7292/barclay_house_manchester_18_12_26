import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {appendLintelReview,buildOpenEntrance} from './generate-lintel-review.mjs';
import {appendMarkedEntrance,readModel,withBakedCounts} from './entrance-marked.mjs';
import {read} from './bake-visibility.mjs';

const ordinary='/hybrid/heritage-depth.glb', building='/hybrid/heritage-entrance.glb';
const pick=(doc,name)=>doc.nodes.find(n=>n.name===name);
test('Building has one open entrance while keeping all source glyph/asset bytes',()=>{
  const a=fs.readFileSync('public'+ordinary),b=fs.readFileSync('public'+building);
  const original=readModel(a), next=readModel(b), scene=next.doc.scenes[next.doc.scene??0];
  assert.equal(b.readUInt32LE(8),b.length);
  assert.ok(next.prefix.subarray(0,original.prefix.length).equals(original.prefix));
  assert.deepEqual(next.doc.meshes.slice(0,original.doc.meshes.length),original.doc.meshes,'original mesh definitions');
  assert.deepEqual(next.doc.materials.slice(0,original.doc.materials.length),original.doc.materials,'original materials');
  assert.equal(pick(next.doc,'HERO_entrance_lettering').mesh,pick(original.doc,'HERO_entrance_lettering').mesh);
  assert.ok(pick(next.doc,'HERO_entrance_lettering').translation[1]>3.4 &&
    pick(next.doc,'HERO_entrance_lettering').translation[1]<3.7);
  assert.equal(scene.extras.barclayMarkedEntrance,'historic');
  assert.ok(scene.extras.localPortalChanges.includes('Floor_01'));
  assert.ok(pick(next.doc,'EntranceMarkedHistorical'),'keeping the actual recreated stair geometry');
  assert.equal(pick(next.doc,'EntranceMarkedCurrent'),undefined);
  const {entranceAoCounts}=scene.extras;
  const slice=fs.readFileSync('public/hybrid/heritage-entrance-visibility.bin');
  assert.equal(slice.length,entranceAoCounts.reduce((sum,n)=>sum+n,0));
  assert.ok(slice.length<fs.statSync('public/finish/visibility.bin').size);
  assert.deepEqual(withBakedCounts(buildOpenEntrance(a),entranceAoCounts),b,'exact deterministic Building candidate');
});

test('the physical opening does not hit the ordinary Maps door or inherited floor slab',async()=>{
  const rayEntrance=async(file)=>{
    const scene=await read(file);scene.updateMatrixWorld(true);
    const frame=scene.getObjectByName('HERO_front_frame');
    assert.ok(frame);
    const a=new Vector3(18.55,1.98,2.8).applyMatrix4(frame.matrixWorld);
    const b=new Vector3(18.55,1.98,-4).applyMatrix4(frame.matrixWorld);
    const ray=new Raycaster(a,b.sub(a).normalize(),0,6.8), hits=ray.intersectObject(scene,true);
    assert.ok(hits.length);
    const first=frame.worldToLocal(hits[0].point.clone());
    return {first,hits,frame};
  };
  const maps=await rayEntrance(ordinary),open=await rayEntrance(building);
  assert.ok(maps.first.z>.075,'preserve Maps door without modifying its asset');
  assert.ok(open.first.z<-1,'the review opening must reveal actual recessed depth');
  assert.ok(!open.hits.some(h=>h.object.name.startsWith('Floor_01')&&open.frame.worldToLocal(h.point.clone()).z>-2.95));
});

test('all nine marked pins are corrected without editing other arch vertices',()=>{
  const base=fs.readFileSync('public'+ordinary);
  const draft=readModel(appendMarkedEntrance(appendLintelReview(base)));
  const model=readModel(fs.readFileSync('public'+building));
  const mesh=(m,name)=>m.doc.meshes[pick(m.doc,name).mesh];
  const prim=(m,name)=>mesh(m,name).primitives[0];
  const pos=(m,i)=>{
    const a=m.doc.accessors[i],v=m.doc.bufferViews[a.bufferView];
    assert.equal(a.componentType,5126);
    return Array.from({length:a.count},(_,k)=>[0,1,2].map(j=>
      m.prefix.readFloatLE((v.byteOffset??0)+(a.byteOffset??0)+k*(v.byteStride??12)+4*j)));
  };
  const before=pos(draft,prim(draft,'HERO_voussoir_046').attributes.POSITION);
  const after=pos(model,prim(model,'HERO_voussoir_046').attributes.POSITION);
  const limits=[[9.84,10.73],[13.63,14.52],[23.09,23.98],[26.77,27.66]];
  const counts=[0,0,0,0];
  assert.equal(before.length,after.length);
  before.forEach(([x,y,z],i)=>{
    assert.equal(after[i][0],x);assert.equal(after[i][2],z);
    if(after[i][1]===y)return;
    const pin=limits.findIndex(([a,b])=>x>=a&&x<=b);
    assert.ok(pin>=0 && y>6.45 && Math.abs(after[i][1]-6.45)<.0001);
    counts[pin]++;
  });
  assert.deepEqual(counts,[12,12,12,12]);
  const ledge=model.doc.nodes.find(n=>n.extras?.barclayArchLedge);
  assert.equal(ledge.extras.barclayArchLedge.top,6.49);
  const crest=model.doc.nodes.filter(n=>n.name.startsWith('HERO_end_RB_cartouche_'));
  assert.deepEqual(crest.map(n=>n.name),['HERO_end_RB_cartouche_left','HERO_end_RB_cartouche_right']);
  const removed=(name)=>mesh(draft,name).primitives.map((p,i)=>
    draft.doc.accessors[p.indices].count-model.doc.accessors[mesh(model,name).primitives[i].indices].count);
  assert.deepEqual(removed('HERO_cornice'),[2*184*3]);
  assert.deepEqual(removed('HERO_RB_cartouche'),[3*922*3,3*18*3]);
});