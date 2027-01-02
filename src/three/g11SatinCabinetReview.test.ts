import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {g11SatinCabinetRequested,useG11SatinCabinet,validCabinetFrontMetricUv,createG11SatinCabinetGate,G11_SATIN_CABINET_MAPS} from './g11SatinCabinetReview';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';

test('strict raw single query and exact south owner',()=>{
  assert(g11SatinCabinetRequested('?g11SatinCabinetReview=1','g11_kitchen'));
  for(const preset of ['g12_kitchen','g13_lounge','all','g11'])assert.equal(g11SatinCabinetRequested('?g11SatinCabinetReview=1',preset),false);
  for(const s of ['', '?g11SatinCabinetReview=0','?g11SatinCabinetReview=1&g11SatinCabinetReview=1','?g11SatinCabinetReview=%31','?g11SatinCabinetReview='])assert.equal(g11SatinCabinetRequested(s,'g11_kitchen'),false);
  assert(useG11SatinCabinet(true,'g11_kitchen_south'));
  for(const f of LOWER_GF_FURNITURE)assert.equal(useG11SatinCabinet(true,f.id),f.id==='g11_kitchen_south');
  assert.equal(useG11SatinCabinet(false,'g11_kitchen_south'),false);
});

/** Exact stock front construction constants and path from
 * buildLowerGfScene.ts's createBevelBoxGeo(doorW,.74,.022,.005,.003).
 * Test uses the actual Three WorldUVGenerator, no synthetic substituted UV. */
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

test('two stock doors around cooker; real metric front UVs admitted without mutating arrays',()=>{
  const f=LOWER_GF_FURNITURE.find(x=>x.id==='g11_kitchen_south')!;
  assert.equal(f.lengthM,1.8);assert.deepEqual(f.openSlots,[{lx:0,width:.6,mode:'full'}]);
  const span=(f.lengthM!-f.openSlots![0].width)/2;
  const count=Math.max(1,Math.round(span/.52));assert.equal(count,1);
  const doorW=(span-.03)/count-.008;assert.ok(Math.abs(doorW-.562)<1e-10);
  const geo=makeSourceDoor(doorW);
  const p=geo.getAttribute('position').array.slice(),u=geo.getAttribute('uv').array.slice(),n=geo.getAttribute('normal').array.slice();
  assert.equal(validCabinetFrontMetricUv(geo),true);
  assert.deepEqual(geo.getAttribute('position').array,p);assert.deepEqual(geo.getAttribute('uv').array,u);assert.deepEqual(geo.getAttribute('normal').array,n);
  const uv=geo.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*2);
  assert.equal(validCabinetFrontMetricUv(geo),false);
  assert.equal(validCabinetFrontMetricUv(new THREE.BoxGeometry(doorW,.74,.022)),false);
});

const texture=()=>new THREE.Texture({width:512,height:512});
test('atomically apply clean satin response only to owned clone; color, map, clipping and other properties unchanged',()=>{
  const stock=new THREE.MeshStandardMaterial({color:0x2a2f36,roughness:.4,metalness:.1});
  const trial=stock.clone();const clip=new THREE.Plane();trial.clippingPlanes=[clip];
  let notifications=0;const gate=createG11SatinCabinetGate(trial,1,()=>false,()=>notifications++);
  const normal=texture(),rough=texture();
  gate.loaded('normal',normal);assert.equal(trial.normalMap,null);assert.equal(trial.metalness,.1);assert.equal(trial.roughness,.4);
  gate.loaded('roughness',rough);gate.loaded('roughness',rough);
  assert.equal(trial.normalMap,normal);assert.equal(trial.roughnessMap,rough);assert.equal(trial.metalness,0);assert.equal(trial.roughness,.58);assert.equal(notifications,1);
  assert.equal(trial.color.getHex(),stock.color.getHex());assert.equal(trial.map,stock.map);assert.equal(trial.clippingPlanes![0],clip);
  for(const k of ['opacity','transparent','depthWrite','side'] as const)assert.equal(trial[k],stock[k]);
  assert.equal(stock.normalMap,null);assert.equal(stock.roughnessMap,null);assert.equal(stock.roughness,.4);assert.equal(stock.metalness,.1);
  for(const t of [normal,rough]){assert.equal(t.colorSpace,THREE.NoColorSpace);assert.equal(t.repeat.x,1);assert.equal(t.repeat.y,1);assert.equal(t.wrapS,THREE.RepeatWrapping);assert.equal(t.wrapT,THREE.RepeatWrapping);}
});

test('failed, invalid size, gate disposal or viewer disposal keep exact stock response',()=>{
  for(const why of ['invalid','failure','dispose','viewer']){
    const m=new THREE.MeshStandardMaterial({roughness:.4,metalness:.1});let called=0,ended=false;
    const gate=createG11SatinCabinetGate(m,1,()=>ended,()=>called++);
    gate.loaded('normal',texture());
    if(why==='invalid')gate.loaded('roughness',new THREE.Texture({width:1,height:1}));
    else if(why==='failure')gate.fail();
    else if(why==='dispose')gate.dispose();
    else ended=true;
    gate.loaded('roughness',texture());assert.equal(m.normalMap,null);assert.equal(m.roughnessMap,null);assert.equal(m.roughness,.4);assert.equal(m.metalness,.1);assert.equal(called,0);
  }
});

test('exact existing publicly licensed donor and local maps match bytes and expected paths',()=>{
  const manifest=JSON.parse(readFileSync('public/review-g11-satin-cabinet/manifest.json','utf8'));
  const sha=(p:string)=>createHash('sha256').update(readFileSync(p)).digest('hex');
  for(const row of manifest.maps){
    assert.equal(sha(row.input),row.inputSha256);assert.equal(sha(row.output),row.outputSha256);
    assert.equal(readFileSync(row.output).length,row.outputBytes);
    assert.equal('public'+G11_SATIN_CABINET_MAPS[row.role as keyof typeof G11_SATIN_CABINET_MAPS],row.output);
  }
});
