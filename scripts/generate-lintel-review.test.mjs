import fs from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {appendLintelReview} from './generate-lintel-review.mjs';
import {appendMarkedEntrance,readModel,withBakedCounts} from './entrance-marked.mjs';
import {read} from './bake-visibility.mjs';

const ordinary='/hybrid/heritage-depth.glb';
const url=historical=>historical?'/hybrid/heritage-lintel-historic.glb':'/hybrid/heritage-lintel.glb';
const pick=(doc,name)=>doc.nodes.find(n=>n.name===name);
for(const historic of [false,true])test('doorway review keeps original glTF assets and glyphs intact ('+(historic?'historic':'closed')+')',()=>{
  const a=fs.readFileSync('public'+ordinary),b=fs.readFileSync('public'+url(historic));
  const original=readModel(a), next=readModel(b), newScene=next.doc.scenes[next.doc.scene??0];
  assert.equal(b.readUInt32LE(8),b.length);
  assert.ok(next.prefix.subarray(0,original.prefix.length).equals(original.prefix));
  assert.deepEqual(next.doc.meshes.slice(0,original.doc.meshes.length),original.doc.meshes,'original mesh definitions');
  assert.deepEqual(next.doc.materials.slice(0,original.doc.materials.length),original.doc.materials,'original materials');
  assert.equal(pick(next.doc,'HERO_entrance_lettering').mesh,pick(original.doc,'HERO_entrance_lettering').mesh);
  assert.ok(pick(next.doc,'HERO_entrance_lettering').translation[1]>3.4 &&
    pick(next.doc,'HERO_entrance_lettering').translation[1]<3.7);
  const originNodes=original.doc.nodes, nextNodes=next.doc.nodes;
  const permitted=new Set([...newScene.extras.localPortalChanges,'HERO_entrance_lettering','HERO_entrance_sign']);
  for(let i=0;i<originNodes.length;i++)if(!permitted.has(originNodes[i].name)) {
    assert.deepEqual(nextNodes[i],originNodes[i],originNodes[i].name+' changed outside entrance');
  }
  assert.equal(newScene.extras.barclayMarkedEntrance,historic?'historic':'current');
  if(historic)assert.ok(newScene.extras.localPortalChanges.includes('Floor_01'));
  else assert.ok(!newScene.extras.localPortalChanges.includes('Floor_01'));
  const {entranceAoCounts}=newScene.extras;
  const slice=fs.readFileSync('public'+url(historic).replace('.glb','-visibility.bin'));
  assert.equal(slice.length,entranceAoCounts.reduce((sum,n)=>sum+n,0));
  assert.ok(slice.length<fs.statSync('public/finish/visibility.bin').size);
  const rebuilt=withBakedCounts(appendMarkedEntrance(appendLintelReview(a),historic),entranceAoCounts);
  assert.deepEqual(rebuilt,b,'exact deterministic candidate');
});

test('historical aperture clears the inherited indoor slab while keeping the ordinary closed variant',async()=>{
  const rayPhoto=async(historic)=>{
    const scene=await read(url(historic)); scene.updateMatrixWorld(true);
    const frame=scene.getObjectByName('HERO_front_frame');
    assert.ok(frame);
    const a=new Vector3(18.55,1.98,2.8).applyMatrix4(frame.matrixWorld);
    const b=new Vector3(18.55,1.98,-4).applyMatrix4(frame.matrixWorld);
    const ray=new Raycaster(a,b.sub(a).normalize(),0,6.8);
    const hits=ray.intersectObject(scene,true);
    assert.ok(hits.length);
    const first=frame.worldToLocal(hits[0].point.clone());
    return {first,hits,frame};
  };
  const closed=await rayPhoto(false),historic=await rayPhoto(true);
  assert.ok(closed.first.z>.075,'closed historic proxy must not replace current leaves');
  assert.ok(historic.first.z<-1.0,'old front wall/floor must not cross the recessed historic opening');
  assert.ok(!historic.hits.some(h=>h.object.name.startsWith('Floor_01')&&historic.frame.worldToLocal(h.point.clone()).z>-2.95));
});
