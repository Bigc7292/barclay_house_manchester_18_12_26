import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
import {useWorktopClearcoat,worktopClearcoatScope,makeWorktopClearcoat} from './lgfWorktopClearcoatReview';
const q='?unit=all&space=lowergf&preset=lgf_all&walk=0&model=project&lgfWorktopClearcoatReview=1';
test('strict flag, exact five kitchen owners, mobile/software retains stock',()=>{
 assert.equal(worktopClearcoatScope(q,'lgf_all'),'all');
 for(const s of [q+'&lgfWorktopClearcoatReview=1',q.replace('=1','=0'),q.replace('walk=0','walk=1'),q.replace('space=lowergf','space=interior')])assert.equal(worktopClearcoatScope(s,'lgf_all'),null);
 const f=LOWER_GF_FURNITURE.filter(f=>useWorktopClearcoat('all',f.id,false,false));assert.equal(f.length,5);assert.ok(f.every(f=>f.kind==='kitchen_counter'));
 for(const x of f){assert.ok(!useWorktopClearcoat('all',x.id,true,false));assert.ok(!useWorktopClearcoat('all',x.id,false,true));}
});
test('actual Three Physical clearcoat copy preserves exact base properties and map, no source mutation',()=>{
 const stock=new THREE.MeshStandardMaterial({map:new THREE.Texture(),color:0xe6e1d8,roughness:.26,metalness:.04,envMapIntensity:1.1});stock.clippingPlanes=[new THREE.Plane()];
 const c=makeWorktopClearcoat(stock)!;assert.ok(c);assert.ok(c.isMeshPhysicalMaterial);assert.deepEqual(c.defines,{STANDARD:'',PHYSICAL:''});
 assert.equal(c.map,stock.map);assert.equal(c.color.getHex(),stock.color.getHex());assert.equal(c.roughness,stock.roughness);assert.equal(c.metalness,stock.metalness);assert.equal(c.envMapIntensity,1.1);assert.equal(c.clippingPlanes,stock.clippingPlanes);
 assert.equal(c.clearcoat,.15);assert.equal(c.clearcoatRoughness,.18);assert.equal((stock as THREE.MeshPhysicalMaterial).clearcoat,undefined);
 assert.equal(makeWorktopClearcoat(c),null);assert.equal(makeWorktopClearcoat(new THREE.MeshStandardMaterial()),null);
});
