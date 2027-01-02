import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {publicLowerGfRealismProfile} from './publicLowerGfRealismProfile';
import {planScannedTvWallFace,completeScannedTvWallBindings,setScannedTvWallFace,createScannedTvWallMapGate,type ScannedTvWallUnit} from './lgfScannedTvWallReview';
import {LGF_CURTAIN_COHORT,lgfCurtainCohortValid,createLgfCurtainLinenGate} from './lgfCurtainLinenReview';
import {g12QuiltNormalUrl,G11_QUILT_NORMAL,G12_BED2_QUILT_NORMAL,configureG12CottonNormal,cloneG12CottonRoughness,G12_BED2_QUILT_REPEATS} from './g11CottonQuiltReview';
const profile=publicLowerGfRealismProfile(true);
const fixture={
 g12:{name:'Wall_g12_lounge_tv_screen',x:1.05,z:-1.55,ry:-Math.PI/2,boxes:[[0,1.95,-.7,2.45]]},
 g13:{name:'Wall_g13_bed1_north',x:-10.2,z:1.85,ry:0,boxes:[[0,3.95*.745,-.7,2.45],[3.95*.745,3.95*.968,1.45,2.45],[3.95*.968,3.95,-.7,2.45]]},
} as const;
function wall(u:ScannedTvWallUnit,stock:T.MeshStandardMaterial){
 const f=fixture[u],g=new T.Group();g.name=f.name;g.position.set(f.x,0,f.z);g.rotation.y=f.ry;
 const meshes=f.boxes.map(([x0,x1,y0,y1])=>{const m=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,.132),stock);m.position.set((x0+x1)/2,(y0+y1)/2,0);g.add(m);return m});
 return {g,meshes};
}
function texture(w:number,h:number){return new T.Texture({width:w,height:h} as any);}
test('simultaneous two independent TV-wall cohorts: actual Three geometry, exact target faces, overlay inverse',()=>{
 const stock=new T.MeshStandardMaterial({color:0xe6ddd0}),models=profile.scannedTvWallUnits.map(unit=>({unit,...wall(unit,stock)}));
 let count=0;
 for(const {unit,g,meshes} of models){
  const bindings=meshes.map(m=>planScannedTvWallFace(unit,g,'type1',m,stock));assert.ok(completeScannedTvWallBindings(unit,bindings));const snapshots=meshes.map(m=>({p:Array.from(m.geometry.attributes.position.array),n:Array.from(m.geometry.attributes.normal.array),uv:Array.from(m.geometry.attributes.uv.array),indices:Array.from(m.geometry.index!.array)}));
  assert.ok(meshes.every(m=>!planScannedTvWallFace(unit==='g12'?'g13':'g12',g,'type1',m,stock)));
  const candidate=stock.clone(),gate=createScannedTvWallMapGate(()=>{for(const b of bindings)setScannedTvWallFace(b,candidate)},()=>false);
  gate.accept('color',texture(1024,512));gate.accept('normal',texture(1024,512));assert.ok(meshes.every(m=>m.material===stock));gate.accept('roughness',texture(1024,512));
  for(const [i,m] of meshes.entries()){
   const face=Array.isArray(m.material)?m.material:[];assert.equal(face.length,6);assert.ok(face.slice(0,5).every(a=>a===stock));assert.equal(face[5],candidate);count++;
   assert.deepEqual(Array.from(m.geometry.attributes.position.array),snapshots[i].p);assert.deepEqual(Array.from(m.geometry.attributes.normal.array),snapshots[i].n);assert.deepEqual(Array.from(m.geometry.index!.array),snapshots[i].indices);
  }
  for(const b of bindings)setScannedTvWallFace(b,null);assert.ok(meshes.every(m=>m.material===stock));for(const [i,m] of meshes.entries())assert.deepEqual(Array.from(m.geometry.attributes.uv.array),snapshots[i].uv);
 }
 assert.equal(count,4);
});
test('eight exact curtains use distinct metric clones atomically and leave stock diffuse/geometry alone',()=>{
 const stock=new T.MeshStandardMaterial({map:texture(64,64),roughness:.92,side:T.DoubleSide,opacity:1});const bindings=LGF_CURTAIN_COHORT.map(x=>({...x,material:stock.clone()}));
 assert.ok(lgfCurtainCohortValid(bindings));let ready=0;
 const gate=createLgfCurtainLinenGate(bindings,stock,[.2707081392676629,.27129998803138733],8,t=>t,()=>{},()=>false,()=>{ready++});
 gate.loaded('normal',texture(512,513));assert.equal(ready,0);gate.loaded('roughness',texture(512,513));assert.equal(ready,1);
 assert.equal(new Set(bindings.map(b=>b.material.normalMap)).size,8);
 for(const b of bindings){assert.equal(b.material.map,stock.map);assert.equal(b.material.opacity,1);assert.equal(b.material.side,T.DoubleSide);assert.equal(b.material.normalMap?.repeat.x,b.panelWidth/.2707081392676629);assert.equal(b.material.normalMap?.repeat.y,b.panelHeight/.27129998803138733);}
 assert.equal(stock.normalMap,null);assert.equal(stock.roughnessMap,null);
});
test('owner-specific G12 quilt source and nonuniform repeat calibration remain distinct',()=>{
 assert.equal(g12QuiltNormalUrl('g12_bed1'),G11_QUILT_NORMAL);assert.equal(g12QuiltNormalUrl('g12_bed2'),G12_BED2_QUILT_NORMAL);
 const a=texture(1024,1024),b=texture(1024,1024);configureG12CottonNormal(a,8,'g12_bed1');configureG12CottonNormal(b,8,'g12_bed2');
 // The normal atlas contains the calibrated scanner frequency baked into it; both
 // normal maps share the original macro UV crop. Roughness remains a tiled map.
 assert.deepEqual(a.repeat.toArray(),b.repeat.toArray());
 assert.equal(a.userData.g12CottonQuiltOwner,'g12_bed1');assert.equal(b.userData.g12CottonQuiltOwner,'g12_bed2');
 const ar=cloneG12CottonRoughness(texture(512,494),8,'g12_bed1')!,br=cloneG12CottonRoughness(texture(512,494),8,'g12_bed2')!;
 assert.deepEqual(br.repeat.toArray(),Array.from(G12_BED2_QUILT_REPEATS));assert.notDeepEqual(ar.repeat.toArray(),br.repeat.toArray());
});
