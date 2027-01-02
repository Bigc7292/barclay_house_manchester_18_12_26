import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
import {woolRugQuery,planRugBinding,completeRugBindings,makeRugReviewMaterial} from './lgfWoolRugReview';
const route='?space=lowergf&unit=all&preset=lgf_all&walk=0&model=project&lgfWoolRugReview=1';
test('strict route and no legacy collisions',()=>{
 assert.deepEqual(woolRugQuery(route,'lgf_all'),{scope:'all',blockLegacy:true});
 for(const s of [route+'&lgfWoolRugReview=1',route+'&sozaiRugReview=1',route.replace('walk=0','walk=1'),route.replace('unit=all','unit=g11'),route.replace('space=lowergf','space=interior')])assert.equal(woolRugQuery(s,'lgf_all').scope,null);
 assert.deepEqual(woolRugQuery('?sozaiRugReview=1','g11_lounge'),{scope:null,blockLegacy:false});
});
function fixture(){
 const stock=new THREE.MeshStandardMaterial({color:0xd8cfc0,roughness:.96,map:new THREE.Texture()});
 stock.clippingPlanes=[new THREE.Plane()];
 const shape=new THREE.Shape();shape.moveTo(-.5,-.5);shape.lineTo(.5,-.5);shape.lineTo(.5,.5);shape.lineTo(-.5,.5);shape.closePath();
 const geo=new THREE.ExtrudeGeometry(shape,{depth:.014,bevelEnabled:false});
 const plan=LOWER_GF_FURNITURE.filter(f=>f.kind==='rug');
 const bindings=plan.map(f=>planRugBinding('all',f,new THREE.Mesh(geo,stock),stock)!);
 assert.equal(bindings.length,3);assert.ok(bindings.every(Boolean));
 return{stock,geo,plan,bindings};
}
test('three exact source rug owners with their distinct plan dimensions, no wrong scale or room',()=>{
 const {stock,geo,plan,bindings}=fixture();
 assert.equal(completeRugBindings('all',bindings),true);
 assert.equal(completeRugBindings('all',[bindings[0],bindings[0],bindings[1]]),false);
 assert.equal(completeRugBindings('all',bindings.slice(0,2)),false);
 for(const f of plan){assert.equal(planRugBinding('all',{...f,scale:[1,1,1]},new THREE.Mesh(geo,stock),stock),null);
 assert.equal(planRugBinding('all',{...f,roomId:'wrong'},new THREE.Mesh(geo,stock),stock),null);}
});
test('shared image sources, per-owner metric UV repeat, untouched original diffuse/geometries',()=>{
 const{stock,geo,bindings}=fixture();
 const maps={normal:new THREE.Texture({width:1024,height:1269}),roughness:new THREE.Texture({width:1024,height:1269})};
 const before=['position','normal','uv'].map(k=>Array.from(geo.getAttribute(k).array));
 const c=bindings.map(b=>makeRugReviewMaterial(b,maps,8)!);
 assert.equal(new Set(c.map(x=>x.normal)).size,3);
 for(const x of c){
  assert.equal(x.normal.source,maps.normal.source);assert.equal(x.roughness.source,maps.roughness.source);
  assert.equal(x.normal.repeat.x,x.binding.x/.3148);assert.equal(x.normal.repeat.y,x.binding.z/.3901);
  assert.equal(x.material.map,stock.map);assert.equal(x.material.color.getHex(),stock.color.getHex());
  assert.equal(x.material.clippingPlanes,stock.clippingPlanes);assert.equal(x.binding.mesh.geometry,geo);
  assert.equal(x.binding.mesh.material,stock);
 }
 assert.equal(stock.normalMap,null);assert.equal(stock.roughnessMap,null);
 assert.equal(maps.normal.repeat.x,1);assert.deepEqual(['position','normal','uv'].map(k=>Array.from(geo.getAttribute(k).array)),before);
 assert.equal(makeRugReviewMaterial(bindings[0],{normal:new THREE.Texture({width:1,height:1}),roughness:maps.roughness},8),null);
});
