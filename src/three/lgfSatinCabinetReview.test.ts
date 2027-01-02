import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
import {lgfSatinCabinetQuery,useLgfSatinCabinet} from './lgfSatinCabinetReview';
import {createG11SatinCabinetGate,validCabinetFrontMetricUv} from './g11SatinCabinetReview';
const all='?space=lowergf&unit=all&preset=lgf_all&walk=0&model=project&lgfSatinCabinetReview=1';
test('only exact initial route, no legacy collision or hidden default',()=>{
 assert.deepEqual(lgfSatinCabinetQuery(all,'lgf_all'),{scope:'all',blockLegacy:true});
 for (const s of [all+'&g11SatinCabinetReview=1',all+'&lgfSatinCabinetReview=1',all.replace('lgfSatinCabinetReview=1','lgfSatinCabinetReview=0'),all.replace('walk=0','walk=1'),all.replace('space=lowergf','space=interior'),all.replace('unit=all','unit=%61ll'),all.replace('model=project','model=google')])assert.equal(lgfSatinCabinetQuery(s,'lgf_all').scope,null);
 assert.deepEqual(lgfSatinCabinetQuery('?g11SatinCabinetReview=1','g11_lounge'),{scope:null,blockLegacy:false});
 for (const u of ['g11','g12','g13'])assert.equal(lgfSatinCabinetQuery('?space=lowergf&model=project&unit='+u+'&preset='+u+'_kitchen&walk=1&lgfSatinCabinetReview=1',u+'_kitchen').scope,u);
});
test('all and individual admission exact source-defined kitchen owners only',()=>{
 const owners=LOWER_GF_FURNITURE.filter(f=>useLgfSatinCabinet('all',f.id));
 assert.equal(owners.length,5);assert.ok(owners.every(f=>f.kind==='kitchen_counter'));
 assert.deepEqual(owners.map(f=>f.id).sort(),['g11_kitchen_east','g11_kitchen_south','g12_kitchen_east','g12_kitchen_south','g13_kitchen']);
 for(const u of ['g11','g12','g13'] as const)assert.ok(LOWER_GF_FURNITURE.every(f=>useLgfSatinCabinet(u,f.id)===(f.kind==='kitchen_counter'&&f.id.startsWith(u+'_'))));
 assert.ok(!useLgfSatinCabinet(null,'g13_kitchen'));
 assert.ok(!useLgfSatinCabinet('all','g11_kitchen_south_parapet'));
});
function makeSourceDoor(w:number) {
  const h=.74,d=.022,r=.005,bev=.003;
  const bevel=Math.min(bev,w*.15,h*.25,d*.15);
  const innerW=Math.max(.01,w-bevel*2),innerD=Math.max(.01,d-bevel*2);
  const rr=Math.min(Math.max(.002,r-bevel),innerW*.45,innerD*.45);
  const hw=innerW/2,hd=innerD/2,rad=Math.min(rr,hw*.48,hd*.48);
  const s=new THREE.Shape();
  s.moveTo(-hw+rad,-hd);s.lineTo(hw-rad,-hd);
  s.quadraticCurveTo(hw,-hd,hw,-hd+rad);s.lineTo(hw,hd-rad);
  s.quadraticCurveTo(hw,hd,hw-rad,hd);s.lineTo(-hw+rad,hd);
  s.quadraticCurveTo(-hw,hd,-hw,hd-rad);s.lineTo(-hw,-hd+rad);
  s.quadraticCurveTo(-hw,-hd,-hw+rad,-hd);
  const geo=new THREE.ExtrudeGeometry(s,{depth:Math.max(.004,h-bevel*2),bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:6});
  geo.rotateX(-Math.PI/2);geo.translate(0,bevel-h/2,0);
  return geo;
}

test('actual five stock counter runs, exact builder span/door geometry, protected arrays intact',()=>{
 const eligible:Record<string,number>={};
 for(const f of LOWER_GF_FURNITURE.filter(f=>useLgfSatinCabinet('all',f.id))){
  const half=(f.lengthM??(f.scale?f.scale[0]:1))/2;
  let spans:Array<[number,number]>=[[-half,half]];
  for(const sl of f.openSlots??[]){
   const cutA=Math.max(-half,sl.lx-sl.width/2),cutB=Math.min(half,sl.lx+sl.width/2);
   const next:Array<[number,number]>=[];
   for(const [a,b] of spans){
    if(cutB<=a+.005||cutA>=b-.005)next.push([a,b]);
    else{if(cutA-a>=.04)next.push([a,cutA]);if(b-cutB>=.04)next.push([cutB,b]);}
   }
   spans=next;
  }
  let count=0;
  for(const [a,b] of spans){
   const seg=b-a;if(seg<.26)continue;
   const n=Math.max(1,Math.round(seg/.52)),w=(seg-.03)/n-.008;
   const geo=makeSourceDoor(w);
   const before=['position','normal','uv'].map(k=>Array.from(geo.getAttribute(k).array));
   if(validCabinetFrontMetricUv(geo))count+=n;
   assert.deepEqual(['position','normal','uv'].map(k=>Array.from(geo.getAttribute(k).array)),before);
   geo.dispose();
  }
  eligible[f.id]=count;
 }
 assert.equal(eligible.g11_kitchen_south,2);
 assert.ok(Object.values(eligible).every(n=>n>0),JSON.stringify(eligible));
 assert.equal(validCabinetFrontMetricUv(new THREE.BoxGeometry(.56,.74,.022)),false);
 console.log('Geometry-qualified existing doors by fixture',JSON.stringify(eligible));
});
test('shared clone uses same stock tint, exact data-map gate atomic, does not change source',()=>{
 const stock=new THREE.MeshStandardMaterial({color:0x2a2f36,roughness:.4,metalness:.1}),candidate=stock.clone();
 let ready=0;const gate=createG11SatinCabinetGate(candidate,8,()=>false,()=>{ready++});
 const n=new THREE.Texture({width:512,height:512}),r=new THREE.Texture({width:512,height:512});
 gate.loaded('normal',n);assert.equal(ready,0);assert.equal(candidate.normalMap,null);
 gate.loaded('roughness',r);assert.equal(ready,1);assert.equal(candidate.normalMap,n);assert.equal(candidate.roughnessMap,r);assert.equal(candidate.color.getHex(),stock.color.getHex());assert.equal(candidate.roughness,.58);assert.equal(candidate.metalness,0);
 assert.equal(stock.normalMap,null);assert.equal(stock.roughness,.4);assert.equal(stock.metalness,.1);
});
