import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { g11CurtainLinenRequested, createG11CurtainLinenGate, G11_CURTAIN_LINEN_MAPS } from './g11CurtainLinenReview';
import { G13_LINEN_TILE_M } from './g13ScannedLinen';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

test('exact single opt-in and G11 preset only', () => {
  assert.equal(g11CurtainLinenRequested('?g11CurtainLinenReview=1', 'g11_bed'), true);
  for(const preset of ['g12_bed','g13_lounge','all','g11']) assert.equal(g11CurtainLinenRequested('?g11CurtainLinenReview=1',preset),false);
  for(const query of ['', '?g11CurtainLinenReview=0','?g11CurtainLinenReview=1&g11CurtainLinenReview=1','?g11CurtainLinenReview=%31','?g11CurtainLinenReview=','?g11CurtainLinenReview=true']) assert.equal(g11CurtainLinenRequested(query,'g11_bed'),false);
});

test('loads new normal and linear roughness atomically on a G11 clone only; keeps diffuse opacity/clipping and no geometry mutation API',()=> {
  const diffuse=new THREE.Texture();
  const stock=new THREE.MeshStandardMaterial({map:diffuse,color:0xefe9dd,roughness:.92,metalness:0,opacity:1,transparent:false,depthWrite:true,side:THREE.DoubleSide});
  const clone=stock.clone(); const clip=new THREE.Plane(); clone.clippingPlanes=[clip];
  const normal=new THREE.Texture();const roughness=new THREE.Texture();let ready=0;
  const gate=createG11CurtainLinenGate(clone,1.66,2.3,1,()=>false,()=>ready++);
  gate.loaded('roughness',roughness);
  assert.equal(clone.normalMap,null); assert.equal(clone.roughnessMap,null); assert.equal(ready,0);
  gate.loaded('normal',normal); gate.loaded('normal',normal);
  assert.equal(ready,1);assert.equal(clone.normalMap,normal);assert.equal(clone.roughnessMap,roughness);
  assert.equal(clone.userData.g11CurtainLinenStatus,'ready');assert.equal(stock.userData.g11CurtainLinenStatus,undefined);
  assert.equal(stock.normalMap,null);assert.equal(stock.roughnessMap,null);
  for(const key of ['map','roughness','metalness','opacity','transparent','depthWrite','side'] as const) assert.equal(clone[key],stock[key]);
  assert(clone.color.equals(stock.color));assert.equal(clone.clippingPlanes![0],clip);
  for(const tex of [normal,roughness]) {
    assert.equal(tex.colorSpace,THREE.NoColorSpace); assert.equal(tex.wrapS,THREE.RepeatWrapping);assert.equal(tex.wrapT,THREE.RepeatWrapping);
    assert.equal(tex.repeat.x,1.66/G13_LINEN_TILE_M[0]);assert.equal(tex.repeat.y,2.3/G13_LINEN_TILE_M[1]);assert.equal(tex.anisotropy,1);
  }
});

test('failed pair, disposal and viewer disposal leave stock finish',()=>{
  for(const reason of ['failed','disposed','viewer'] as const){
    const material=new THREE.MeshStandardMaterial();let ready=0;let viewerDisposed=false;
    const g=createG11CurtainLinenGate(material,1,2,2,()=>viewerDisposed,()=>ready++);
    g.loaded('normal',new THREE.Texture());
    if(reason==='failed')g.failed();else if(reason==='disposed')g.dispose();else viewerDisposed=true;
    g.loaded('roughness',new THREE.Texture());
    assert.equal(material.normalMap,null);assert.equal(material.roughnessMap,null);assert.equal(ready,0);
  }
});

test('exact local derivative bytes match manifest and paths are local only',()=>{
  const manifest=JSON.parse(readFileSync('public/review-g11-curtain-linen/manifest.json','utf8'));
  for(const map of manifest.maps) {
    const bytes=readFileSync(map.output);assert.equal(bytes.length,map.outputBytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),map.outputSHA256);
    assert.equal('public'+G11_CURTAIN_LINEN_MAPS[map.role as keyof typeof G11_CURTAIN_LINEN_MAPS],map.output);
    assert.equal(createHash('sha256').update(readFileSync(map.input)).digest('hex'),map.inputSHA256);
  }
});

test('native curtain state and panel transform functions unchanged for material-only candidate',async()=>{
  const { applyCurtainState, animateCurtains } = await import('./interactivePropsThree');
  const geometry = new THREE.PlaneGeometry(1.66,2.3,48,10);
  const stock = new THREE.MeshStandardMaterial();const trial=stock.clone();
  const gate=createG11CurtainLinenGate(trial,1.66,2.3,1,()=>false,()=>{});
  gate.loaded('normal',new THREE.Texture());gate.loaded('roughness',new THREE.Texture());
  const handles=[stock,trial].map(material=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.position.x=1.5;mesh.scale.x=.22;
    return {id:'curtain',unitId:'g11' as const,label:'Window Curtains',open:true,panels:[{mesh,closedX:.5,openX:1.5,curFactor:1}]};
  });
  const snap=()=>handles.map(h=>[h.open,h.panels[0].mesh.position.x,h.panels[0].mesh.scale.x,h.panels[0].curFactor]);
  for(const open of [false,true]){
    handles.forEach(h=>applyCurtainState(h,open));
    for(let i=0;i<120;i++){animateCurtains(handles,1/60);const [before,after]=snap();assert.deepEqual(before,after)}
    assert.equal(handles[1].panels[0].mesh.geometry,geometry);
  }
});
