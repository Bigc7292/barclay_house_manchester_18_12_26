import test from 'node:test';
import assert from 'node:assert/strict';
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { lowerGfPerfMode, isAncestorVisible, visibleWalkColliders, createLowerGfPerfTrace } from './lowerGfPerf';

test('LowerGF trial only accepts single exact allowlisted flag', () => {
  assert.equal(lowerGfPerfMode('?lowerGfPerf=trace'), 'trace');
  assert.equal(lowerGfPerfMode('?lowerGfPerf=mount'), 'mount');
  assert.equal(lowerGfPerfMode('?lowerGfPerf=lights'), 'lights');
  assert.equal(lowerGfPerfMode('?space=lowergf&lowerGfPerf=visible'), 'visible');
  for (const q of ['', '?lowerGfPerf=1', '?lowerGfPerf=VISIBLE', '?lowerGfPerf=trace&lowerGfPerf=visible']) assert.equal(lowerGfPerfMode(q), null);
});
test('visible prefilter preserves existing post-hit collision decisions, dynamic parents and input order', () => {
  const root = new Group(), hidden = new Group(), visible = new Group();root.add(hidden,visible);
  const g=new BoxGeometry(1,1,1), m=new MeshBasicMaterial();
  const front=new Mesh(g,m), back=new Mesh(g,m), door=new Mesh(g,m), invisible=new Mesh(g,m);
  front.position.z=-2; back.position.z=-4;door.position.set(1,0,-2);invisible.position.z=-1;
  hidden.add(front);visible.add(back,door,invisible); invisible.visible=false;hidden.visible=false;
  const candidates=[front,back,invisible,door]; root.updateMatrixWorld(true);
  const ray=new Raycaster();
  for(const parentVisible of [false,true,false]) {
    hidden.visible=parentVisible;
    for(const childVisible of [false,true]) {
      door.visible=childVisible;
      const filtered=visibleWalkColliders(candidates);
      assert.deepEqual(filtered,candidates.filter(isAncestorVisible));
      for(const x of [-.16,0,.16,1]) for(const y of [-.2,.2]) for(const far of [1.2,3,6]) {
        ray.set(new Vector3(x,y,0),new Vector3(0,0,-1));ray.far=far;
        const old=ray.intersectObjects(candidates,false).filter(i=>isAncestorVisible(i.object));
        const next=ray.intersectObjects(filtered,false);
        assert.deepEqual(next.map(i=>[i.object.uuid,i.distance]),old.map(i=>[i.object.uuid,i.distance]));
      }
    }
  }
  assert.deepEqual(candidates,[front,back,invisible,door]);g.dispose();m.dispose();
});
test('trace is bounded while preserving event/frame total and maximum scheduling wait',()=>{
  let now=0; const t=createLowerGfPerfTrace('trace',()=>++now);
  for(let i=0;i<350;i++){t.event('test');t.frame({at:i,scheduledWaitMs:i,walk:false,flying:false,cpuTickMs:0,cpuRenderMs:0,cpuCollisionMs:0,colliders:5,testedColliders:5,rayQueries:0,drawCallsLastCounter:0,trianglesLastCounter:0,textures:0,geometries:0,programs:0});}
  assert.equal(t.events.length,192);assert.equal(t.frames.length,300);assert.equal(t.counts.test,350);assert.equal(t.counts.frames,350);assert.equal(t.maxScheduledWaitMs,349);
});
