import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makeTailoredPillow,makeTailoredQuilt,g13TailoredBeddingRequested,useG13TailoredBedding,runnerHead,fitTailoredPillow,quiltSurface,buildTailoredBedding} from './g13TailoredBedding';
import {makeG13BedroomStyle} from './g13BedroomStyleReview';
import {makeFluffyFootRunner,existingDuvetMeshHeight} from './g13BedroomSoftReview';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
const ids=['g13_bed1','g13_bed2'];
const query='?space=lowergf&unit=g13&preset=g13_bed1&g13TailoredBeddingReview=1';
test('exact G13 scope and literal opt in; no other units or malformed duplicates',()=>{
 assert.equal(g13TailoredBeddingRequested(query,'g13_bed1'),true);
 for(const x of ['',query.replace('=1','=%31'),query+'&g13TailoredBeddingReview=1',query.replace('unit=g13','unit=g12'),query.replace('space=lowergf','space=building'),query.replace('preset=g13_bed1','preset=g13_bed2')])assert.equal(g13TailoredBeddingRequested(x,'g13_bed1'),false);
 for(const f of LOWER_GF_FURNITURE)assert.equal(useG13TailoredBedding(f.id,true),ids.includes(f.id));
});
function checkClosed(g:T.BufferGeometry){
 const p=g.getAttribute('position'),ix=g.index!,edges=new Map<string,number>(),orient=new Map<string,number>();const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();let min=Infinity,vol=0;
 for(let i=0;i<ix.count;i+=3){const v=[ix.getX(i),ix.getX(i+1),ix.getX(i+2)];a.fromBufferAttribute(p,v[0]);b.fromBufferAttribute(p,v[1]);c.fromBufferAttribute(p,v[2]);vol+=a.dot(b.clone().cross(c))/6;min=Math.min(min,b.clone().sub(a).cross(c.clone().sub(a)).length()/2);
  for(let j=0;j<3;j++){const a=v[j],b=v[(j+1)%3],key=a<b?`${a}:${b}`:`${b}:${a}`;edges.set(key,(edges.get(key)??0)+1);orient.set(key,(orient.get(key)??0)+(a<b?1:-1));}}
 assert.ok(min>1e-10,`degenerate triangle ${min}`);assert.ok(vol>0,`negative volume ${vol}`);assert.ok([...edges.values()].every(n=>n===2));assert.ok([...orient.values()].every(n=>n===0));return vol;
}
test('actual quilt/pillow closed oriented manifold, nonzero thickness, asymmetric loft',()=>{for(const id of ids){const q=makeTailoredQuilt(id);assert.ok(checkClosed(q)>.02);const p=q.getAttribute('position');for(let i=0;i<p.count/2;i++)assert.ok(p.getY(i+p.count/2)-p.getY(i)>.0119);q.dispose();}const a=makeTailoredPillow(.5,.15,.34,1),b=makeTailoredPillow(.5,.15,.34,2);assert.ok(checkClosed(a)>.004);assert.ok(checkClosed(b)>.004);assert.notDeepEqual(a.getAttribute('position').array,b.getAttribute('position').array);a.dispose();b.dispose();});
test('dense actual quilt surface samples beneath locked runner, positive clearance and no old-layer duplicates',()=>{
 for(const id of ids){const q=makeTailoredQuilt(id),m=new T.Mesh(q,new T.MeshBasicMaterial({side:T.DoubleSide}));m.updateMatrixWorld(true);const ray=new T.Raycaster();let max=-Infinity,min=Infinity,near=0,miss=0,count=0;
  // Sample entire plan area including visible overhang; raycast actual indexed
  // triangles rather than comparing analytic target alone.
  for(let j=0;j<=28;j++)for(let i=0;i<=32;i++){
   const x=-.665+1.33*(i+.14)/32.3,z=-.425+1.34*(j+.15)/28.3;
   ray.set(new T.Vector3(x,1.2,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(m,false);const ys=[...new Set(hit.map(h=>h.point.y.toFixed(7)))].map(Number);
   if(!ys.length){miss++;continue;}assert.equal(ys.length,2,`surface pair at ${x},${z}`);const sep=ys[0]-ys[1];min=Math.min(min,sep);if(sep<.008)near++;
   if(z>=runnerHead(x,id)+.004){max=Math.max(max,ys[0]-existingDuvetMeshHeight(x,z));count++;}
  }
  console.log(id,{maxOverOld:max,minPair:min,near,miss,underRunner:count});assert.ok(miss===0);assert.ok(near===0);assert.ok(max<.010,`quilt under runner ${max}`);q.dispose();(m.material as T.Material).dispose();
 }
});
test('protected visible mesh exact attributes, original collider unchanged, only six pillows and quilt replaced',()=>{
 for(const id of ids){const a=makeG13BedroomStyle(id,true)!,base=makeG13BedroomStyle(id,true)!,parent=new T.Group();parent.add(a.mesh);const original=a.mesh.geometry,positions=Array.from(original.getAttribute('position').array),groups=JSON.stringify(original.groups),mats=a.mesh.material as T.Material[];const before=new T.Raycaster(new T.Vector3(.10,1.8,.05),new T.Vector3(0,-1,0));a.mesh.updateMatrixWorld(true);const rayHits=before.intersectObject(a.mesh,false).map(x=>x.distance);
  const next=a.applyTailoredBedding!();assert.ok(next,`exact fit ${id}`);assert.equal(a.mesh.geometry,original);assert.equal(JSON.stringify(original.groups),groups);assert.deepEqual(Array.from(original.getAttribute('position').array),positions);assert.deepEqual((a.mesh.material as T.Material[]).map(x=>x.side),mats.map(x=>x.side));assert.deepEqual(before.intersectObject(a.mesh,false).map(x=>x.distance),rayHits);
  const kept=next.group.getObjectByName('G13_Approved_Frame_Mattress_And_Throw') as T.Mesh;for(const key of ['position','normal','uv'])assert.deepEqual(kept.geometry.getAttribute(key).array,base.mesh.geometry.getAttribute(key).array);
  const km=kept.material as T.Material[];assert.ok(km.every((x,i)=>x===mats[i]));
  for(const name of ['G13_Original_Navy_Upholstery','G13_Original_Dark_Foot']){const i=mats.findIndex(x=>x.name===name),g=original.groups.find(x=>x.materialIndex===i)!,k=kept.geometry.groups.find(x=>x.materialIndex===i)!;assert.equal(g.count,k.count);assert.deepEqual(Array.from(kept.geometry.index!.array.slice(k.start,k.start+k.count)),Array.from({length:g.count},(_,i)=>g.start+i));}
  // The exact runner follows the former navy pillow in its material batch; all
  // retained indices are original indices, no fit or texture mutation.
  const i=mats.findIndex(x=>x.name==='G13_Original_Navy_Throw'),g=original.groups.find(x=>x.materialIndex===i)!,k=kept.geometry.groups.find(x=>x.materialIndex===i)!;const runner=makeFluffyFootRunner(id==='g13_bed1'?1.2:2.8);assert.equal(k.count,runner.index!.count);assert.deepEqual(Array.from(kept.geometry.index!.array.slice(k.start,k.start+k.count)),Array.from({length:k.count},(_,i)=>g.start+g.count-k.count+i));runner.dispose();
  assert.equal(a.applyTailoredBedding!(),null);for(const r of [...a.resources,...base.resources,...next.resources])r.dispose();
 }
});
test('locked exact runner underside vs new visible quilt by vertical ray pairs',()=>{for(const id of ids){const q=makeTailoredQuilt(id),r=makeFluffyFootRunner(id==='g13_bed1'?1.2:2.8),mat=new T.MeshBasicMaterial({side:T.DoubleSide});const qm=new T.Mesh(q,mat),rm=new T.Mesh(r,mat);qm.updateMatrixWorld();rm.updateMatrixWorld();const ray=new T.Raycaster();let clearance=Infinity,count=0;for(let j=0;j<20;j++)for(let i=0;i<34;i++){const x=-.669+(i+.5)*1.338/34,head=runnerHead(x,id),z=head+.005+(j+.5)*(.915-head)/20;ray.set(new T.Vector3(x,1.2,z),new T.Vector3(0,-1,0));const a=ray.intersectObject(qm,false),b=ray.intersectObject(rm,false);if(!a.length||!b.length)continue;clearance=Math.min(clearance,b.at(-1)!.point.y-a[0].point.y);count++;}console.log(id,{runnerActualClearance:clearance,checked:count});assert.ok(count>650);assert.ok(clearance>.0015);q.dispose();r.dispose();mat.dispose();}});
