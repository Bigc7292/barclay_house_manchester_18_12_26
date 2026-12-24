import {describe,it} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {LOWER_GF_WALLS} from '../data/lowerGfPlan';
import {G13_PLASTER_FACE,G13_PLASTER_SEGMENTS,G13_PLASTER_TILE_M,G13_PLASTER_URLS,G13_PLASTER_WALL,g13PlasterRequested,configureG13PlasterTexture,createG13PlasterMapGate,planG13PlasterFace,setG13PlasterFace} from './g13PlasterReview';

describe('G13 lounge plaster isolated face review',()=>{
 it('strict raw opt-in and selected G13 only',()=>{
  assert.equal(g13PlasterRequested('?space=lowergf&unit=g13&g13PlasterReview=1','g13_lounge'),true);
  for(const q of ['', '?g13PlasterReview=0','?g13PlasterReview=true','?g13PlasterReview=%31','?g13PlasterReview=1&g13PlasterReview=1','?g13PlasterReview=1&g13PlasterReview=0']){
   assert.equal(g13PlasterRequested(q,'g13_lounge'),false,q);
  }
  for(const key of ['lgf_all','g12_lounge','g11_bed','interior','front','g13_fake'])assert.equal(g13PlasterRequested('?g13PlasterReview=1',key),false,key);
 });
 it('only explicit wall name/type and box face -Z; no bedroom/exterior face or other group',()=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(3,3,.132),new THREE.MeshStandardMaterial());
  for(const [group,type] of [['Wall_g13_bed1_east','type1'],['Wall_ext_west_wall','type4'],['Wall_g12_bed1_north','type1'],[G13_PLASTER_WALL,'type2']]){
   assert.equal(planG13PlasterFace(m,group,type),null);
  }
  const b=planG13PlasterFace(m,G13_PLASTER_WALL,'type1')!;
  assert.equal(b.vertices.length,4);
  const n=m.geometry.getAttribute('normal');
  for(const v of b.vertices)assert.equal(n.getZ(v.id),-1);
 });
 it('actual 3.95m partition has three scoped box segments, meter phase continuous across door header edges',()=>{
  const wall=LOWER_GF_WALLS.find(w=>'Wall_'+w.id===G13_PLASTER_WALL)!;
  const l=Math.hypot(wall.end[0]-wall.start[0],wall.end[1]-wall.start[1]);assert.ok(Math.abs(l-3.95)<1e-6);
  const op=wall.openings![0];const x0=l*op.t0,x1=l*op.t1;
  const boxes=[[0,x0,wall.baseY,wall.topY],[x0,x1,op.topY,wall.topY],[x1,l,wall.baseY,wall.topY]];
  assert.equal(boxes.length,G13_PLASTER_SEGMENTS);
  const bindings=boxes.map(([a,b,y0,y1])=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(b-a,y1-y0,.132),new THREE.MeshStandardMaterial());mesh.position.set((a+b)/2,(y0+y1)/2,0);return planG13PlasterFace(mesh,G13_PLASTER_WALL,'type1')!;});
  for(const [i,j] of [[0,1],[1,2]]){
   const a=bindings[i].vertices,b=bindings[j].vertices;
   const ux=-([x0,x1][i===0?0:1])/G13_PLASTER_TILE_M;
   const v=wall.topY/G13_PLASTER_TILE_M;
   const av=a.find(p=>Math.abs(p.u-ux)<1e-6&&Math.abs(p.v-v)<1e-6);
   const bv=b.find(p=>Math.abs(p.u-ux)<1e-6&&Math.abs(p.v-v)<1e-6);
   assert.ok(av&&bv);assert.ok(Math.abs(av.u-bv.u)<1e-6&&Math.abs(av.v-bv.v)<1e-6);
  }
 });
 it('applies only four UV vertices of -Z, retains positions/index, other five face materials, reversible overlay',()=>{
  const original=new THREE.MeshStandardMaterial(),candidate=new THREE.MeshStandardMaterial();
  const m=new THREE.Mesh(new THREE.BoxGeometry(3,2,.132),original);m.position.set(1.5,.8,0);
  const g=m.geometry, pos=Array.from(g.getAttribute('position').array), norm=Array.from(g.getAttribute('normal').array), ix=Array.from(g.index!.array),groups=JSON.stringify(g.groups),uv=Array.from(g.getAttribute('uv').array);
  const b=planG13PlasterFace(m,G13_PLASTER_WALL,'type1')!;
  setG13PlasterFace(b,candidate);
  assert.deepEqual(Array.from(g.getAttribute('position').array),pos);assert.deepEqual(Array.from(g.getAttribute('normal').array),norm);assert.deepEqual(Array.from(g.index!.array),ix);assert.equal(JSON.stringify(g.groups),groups);
  const u=g.getAttribute('uv'),selected=new Set(b.vertices.map(v=>v.id));
  for(let i=0;i<u.count;i++)if(!selected.has(i)){assert.equal(u.getX(i),uv[i*2]);assert.equal(u.getY(i),uv[i*2+1]);}
  const material=m.material as unknown as THREE.Material[];assert.equal(material.length,6);for(let i=0;i<6;i++)assert.equal(material[i],i===G13_PLASTER_FACE?candidate:original);
  setG13PlasterFace(b,null);assert.equal(m.material,original);assert.deepEqual(Array.from(u.array),uv);
 });
 it('atomic all valid maps only; missing, invalid or failed maps never commit',()=>{
  const mk=(width=1024,height=1024)=>{const t=new THREE.Texture();t.image={width,height};return t};
  let calls=0;const valid=createG13PlasterMapGate(()=>calls++);
  assert.equal(valid.accept('diffuse',mk()),false);assert.equal(valid.accept('roughness',mk()),false);assert.equal(calls,0);
  assert.equal(valid.accept('normal',mk()),true);assert.equal(calls,1);assert.equal(valid.accept('normal',mk()),false);assert.equal(calls,1);
  const failed=createG13PlasterMapGate(()=>calls++);failed.accept('diffuse',mk());failed.fail();failed.accept('roughness',mk());failed.accept('normal',mk());assert.equal(calls,1);
  const bad=createG13PlasterMapGate(()=>calls++);bad.accept('diffuse',mk(512,1024));bad.accept('roughness',mk());bad.accept('normal',mk());bad.accept('diffuse',mk());assert.equal(calls,1);
 });
 it('local self-hosted maps, correct GL color spaces and meter repeat; no displacement',()=>{
  const d=new THREE.Texture(),n=new THREE.Texture(),r=new THREE.Texture();
  configureG13PlasterTexture(d,'diffuse',8);configureG13PlasterTexture(n,'normal',8);configureG13PlasterTexture(r,'roughness',1);
  assert.equal(d.colorSpace,THREE.SRGBColorSpace);assert.equal(n.colorSpace,THREE.NoColorSpace);assert.equal(r.colorSpace,THREE.NoColorSpace);
  for(const tex of [d,n,r]){assert.equal(tex.wrapS,THREE.RepeatWrapping);assert.deepEqual(tex.repeat.toArray(),[1,1]);assert.equal(tex.flipY,true);}
  assert.ok(Object.values(G13_PLASTER_URLS).every(x=>x.startsWith('/review-g13-plaster/')&&x.endsWith('.jpg')));
 });
});
