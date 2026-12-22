import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {refurbish} from './refurbishment';
import {finishExteriorPane,exteriorPaneVariant,glazingFinishes,isExteriorGlazing,isRearReviewGlass,lightExteriorPane} from './exteriorGlazing';

test('only exact rear review glazing materials join the existing exterior pipeline',()=>{
  const scene = new T.Group();
  const geo = new T.BoxGeometry();
  const good = ['Glass','Glass_dark','Rear review E9 glass','Rear review E10 glass'];
  const bad = ['Rear review E9 wall','Rear review E10 sill','Rear review E9 frame','Rear review E90 glass','Rear review E9 glass-copy','Other Glass'];
  const mats = [...good,...bad].map((name)=>new T.MeshStandardMaterial({name}));
  mats.forEach(m=>scene.add(new T.Mesh(geo,m)));
  const accepted = refurbish(scene);
  good.forEach((name,i)=> {
    assert.ok(isExteriorGlazing(name));
    assert.ok(accepted.has(mats[i]));
  });
  bad.forEach((name,i)=> {
    assert.equal(isExteriorGlazing(name),false);
    assert.equal(accepted.has(mats[i+good.length]),false);
  });
  assert.equal(isRearReviewGlass('Glass_dark'),false);
  assert.equal(accepted.size,4);
});

test('rear review glass moderates albedo and restores warm light without changing UV/normal/roughness/AO',()=>{
  for(const name of ['Rear review E9 glass','Rear review E10 glass']) {
    const map=new T.Texture(),normalMap=new T.Texture(),roughnessMap=new T.Texture(),aoMap=new T.Texture();
    const m=new T.MeshStandardMaterial({name,map,normalMap,roughnessMap,aoMap,roughness:0.24,metalness:0.11,envMapIntensity:0.9});
    const geo=new T.BoxGeometry(), uv=geo.getAttribute('uv');
    const uvBefore=Array.from(uv.array);
    const normal=geo.getAttribute('normal'), normalBefore=Array.from(normal.array);
    finishExteriorPane(m,2);
    assert.equal(m.map,map);
    assert.equal(m.normalMap,normalMap);
    assert.equal(m.roughnessMap,roughnessMap);
    assert.equal(m.aoMap,aoMap);
    assert.equal(m.roughness,0.24);
    assert.equal(m.metalness,0.11);
    assert.equal(m.envMapIntensity,0.9);
    assert.equal(m.emissiveMap,null);
    assert.equal(geo.getAttribute('uv'),uv);
    assert.deepEqual(Array.from(geo.getAttribute('uv').array),uvBefore);
    assert.equal(geo.getAttribute('normal'),normal);
    assert.deepEqual(Array.from(geo.getAttribute('normal').array),normalBefore);
    assert.equal(m.transparent,false);
    const shader={
      uniforms:{},vertexShader:'',
      fragmentShader:'#include <color_fragment>\n#include <emissivemap_fragment>',
    };
    m.onBeforeCompile(shader as Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0],{} as T.WebGLRenderer);
    assert.match(shader.fragmentShader,/reviewRearLuma/);
    assert.match(shader.fragmentShader,/mix\(reviewRearNeutral/);
    assert.match(shader.fragmentShader,/totalEmissiveRadiance \*= mix\(0.16, 0.24/);
    assert.doesNotMatch(shader.fragmentShader,/paneTexture.r - paneTexture.b/);
    assert.equal(m.customProgramCacheKey(),'barclay-exterior-rear-review-glass-v1');
    lightExteriorPane(m,'night');
    assert.equal(m.emissiveIntensity,glazingFinishes[2].night);
    assert.equal(m.emissive.getHex(),0xffbd78);
    lightExteriorPane(m,'noon');
    assert.equal(m.emissiveIntensity,0);
    assert.equal(m.emissive.getHex(),0);
  }
});

test('baseline glass retains its exact original lighting path',()=>{
  const map = new T.Texture();
  const m = new T.MeshStandardMaterial({name:'Glass_dark',map,roughness:0.24,metalness:0.11});
  finishExteriorPane(m,1);
  assert.equal(m.customProgramCacheKey(),'barclay-exterior-glass-v1');
  assert.equal(m.map,map);
  assert.equal(m.emissiveMap,map);
  assert.equal(m.roughness,glazingFinishes[1].roughness);
  assert.equal(m.metalness,0);
  const shader={uniforms:{},vertexShader:'',fragmentShader:'#include <color_fragment>\n#include <emissivemap_fragment>'};
  m.onBeforeCompile(shader as Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0],{} as T.WebGLRenderer);
  assert.match(shader.fragmentShader,/paneTexture.r - paneTexture.b/);
  assert.doesNotMatch(shader.fragmentShader,/reviewRearLuma/);
});
 
test('actual standard shader chunk ordering and cloned rear variants are independent',()=>{
  const map = new T.Texture();
  const source = new T.MeshStandardMaterial({name:'Rear review E10 glass',map,roughness:0.24});
  const variants=[source,source.clone(),source.clone()];
  variants.forEach(finishExteriorPane);
  variants.forEach((m,i)=>{
    assert.equal(m.name,source.name);
    assert.equal(m.map,map);
    assert.equal(m.roughness,source.roughness);
    assert.equal(m.userData.lightLevel,glazingFinishes[i].night);
    lightExteriorPane(m,'night');
    assert.equal(m.emissiveIntensity,glazingFinishes[i].night);
    const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
    m.onBeforeCompile(shader as Parameters<T.MeshStandardMaterial['onBeforeCompile']>[0],{} as T.WebGLRenderer);
    const declared=shader.fragmentShader.indexOf('float reviewRearLuma');
    const referenced=shader.fragmentShader.indexOf('totalEmissiveRadiance *= mix(0.16, 0.24');
    assert.ok(declared>0 && referenced>declared);
  });
  assert.notEqual(variants[1].userData,variants[2].userData);
  lightExteriorPane(variants[0],'noon');
  assert.equal(variants[0].emissiveIntensity,0);
  assert.equal(variants[1].emissiveIntensity,glazingFinishes[1].night);
});

test('rear-only hashed lighting variants avoid sequential diagonal repetition while baseline hash is exact',()=>{
  const oldVariant=(name:string)=>Array.from(name).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0)%3;
  const names=[];
  for(let floor=1;floor<=4;floor++){
    for(let bay=1;bay<=6;bay++) {
      const edge=bay<=2?9:10;
      names.push({materialName:'Rear review E'+edge+' glass',meshName:'Rear_E'+edge+'_glass_bay_F'+floor+'_B0'+bay});
    }
  }
  const variants=names.map(n=>exteriorPaneVariant(n.materialName,n.meshName));
  assert.deepEqual(variants,names.map(n=>exteriorPaneVariant(n.materialName,n.meshName)));
  assert.deepEqual([0,1,2].map(i=>variants.filter(x=>x===i).length),[9,9,6]);
  assert.deepEqual(variants.slice(0,6),[2,1,0,2,1,2]);
  assert.notDeepEqual(variants,names.map(n=>oldVariant(n.meshName)));
  for(const n of names) {
    assert.equal(exteriorPaneVariant('Glass_dark',n.meshName),oldVariant(n.meshName));
    assert.equal(exteriorPaneVariant('Rear review E9 frame',n.meshName),oldVariant(n.meshName));
  }
  for(const n of ['','Glass_01_Ground','arch_3','éclairage','🏠']) assert.equal(exteriorPaneVariant('Glass',n),oldVariant(n));
});
