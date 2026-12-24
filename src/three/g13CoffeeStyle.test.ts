import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {LOWER_GF_FURNITURE} from '../data/lowerGfPlan';
import {groundG13VisibleBase} from './g13Grounding';
import {G13_COFFEE_ENVELOPE, G13_COFFEE_MAPS, g13CoffeeStyleRequested, useG13CoffeeStyle, makeG13CoffeeStyle, coffeeMapGate, configureCoffeeTexture, type CoffeeMaps} from './g13CoffeeStyle';
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
test('only exact G13 direct selected route and unique raw flag activate',()=>{
  const flag='?space=lowergf&unit=g13&g13CoffeeStyleReview=1';
  assert.equal(g13CoffeeStyleRequested(flag,'g13_lounge'),true);
  for(const q of ['', '?g13CoffeeStyleReview=0','?g13CoffeeStyleReview=%31','?%6713CoffeeStyleReview=1',flag+'&g13CoffeeStyleReview=1',flag+'&g13CoffeeStyleReview=0']) assert.equal(g13CoffeeStyleRequested(q,'g13_lounge'),false);
  for(const p of ['g11_lounge','g12_lounge','lgf_all','front','interior','g13_fake'])assert.equal(g13CoffeeStyleRequested(flag,p),false);
  for(const id of ['g11_ctable','g12_ctable','g13_tv','g13_dining'])assert.equal(useG13CoffeeStyle(id,true),false);
  assert.equal(useG13CoffeeStyle('g13_ctable',false),false);
});
test('envelope, thin top, slim four legs, physical UV and shadow geometry',()=>{
  const p=makeG13CoffeeStyle(),bounds=new THREE.Box3().setFromObject(p.group);
  bounds.getSize(new THREE.Vector3()).toArray().forEach((x,i)=>close(x,G13_COFFEE_ENVELOPE[i]));close(bounds.min.y,0);
  close(bounds.min.x+bounds.max.x,0);close(bounds.min.z+bounds.max.z,0);
  assert.equal(p.group.children.filter(o=>o.name==='Coffee_Black_Leg').length,4);
  assert.equal(p.uvReady,true);
  const uv=p.top.geometry.getAttribute('uv'),g=p.top.geometry.groups[2];
  const us=[],vs=[];for(let i=g.start;i<g.start+g.count;i++){us.push(uv.getX(i));vs.push(uv.getY(i));}
  close(Math.max(...us)-Math.min(...us),G13_COFFEE_ENVELOPE[0]);
  close(Math.max(...vs)-Math.min(...vs),G13_COFFEE_ENVELOPE[2]);
  for(const o of p.group.children){assert.equal(o.castShadow,true);assert.equal(o.receiveShadow,true);}
  p.resources.forEach(r=>r.dispose());
});
test('unchanged authored placement and true rug contact exactly once',()=>{
  const table=LOWER_GF_FURNITURE.find(f=>f.id==='g13_ctable')!, rug=LOWER_GF_FURNITURE.find(f=>f.id==='g13_rug')!;
  assert.deepEqual(table.position,[-8.65,-.7,-.55]);assert.equal(table.rotY,rug.rotY);assert.ok(!table.collidable);
  const root=new THREE.Group(), outer=new THREE.Group(), receiver=new THREE.Group();
  outer.name='Furn_g13_ctable';outer.position.set(table.position[0],table.position[1],table.position[2]);outer.rotation.y=table.rotY;
  receiver.name='Furn_g13_rug';receiver.position.set(rug.position[0],rug.position[1],rug.position[2]);receiver.rotation.y=rug.rotY;receiver.scale.set(rug.scale![0],rug.scale![1],rug.scale![2]);
  const slab=new THREE.Mesh(new THREE.BoxGeometry(1,.014,1),new THREE.MeshBasicMaterial());slab.position.y=.008;receiver.add(slab);
  const p=makeG13CoffeeStyle();outer.add(p.group);root.add(receiver,outer);root.updateMatrixWorld(true);
  close(groundG13VisibleBase(outer,receiver)!, .015);
  close(groundG13VisibleBase(outer,receiver)!,0);
  close(outer.position.y,-.685);
  const top=new THREE.Box3().setFromObject(p.top);assert.ok(top.max.y>table.position[1]+.22);
  // The full-footprint top intersects the deliberate seat height filter.
  assert.equal(new THREE.Box3().setFromObject(outer).min.y>=-.685-1e-6,true);
  p.resources.forEach(r=>r.dispose());slab.geometry.dispose();slab.material.dispose();
});
test('map gate is atomic and failed/invalid texture leaves illustrative scalar fallback',()=>{
  const mk=()=>new THREE.Texture({width:1024,height:1024} as HTMLImageElement);
  const maps:CoffeeMaps={diffuse:mk(),normal:mk(),roughness:mk()};
  const p=makeG13CoffeeStyle(), mat=p.top.material as THREE.MeshStandardMaterial;
  const gate=coffeeMapGate(m=>p.apply(m));
  gate.accept('diffuse',maps.diffuse);gate.accept('normal',maps.normal);assert.equal(mat.map,null);
  assert.equal(gate.accept('roughness',maps.roughness),true);assert.equal(mat.map,maps.diffuse);assert.equal(mat.color.getHex(),0xffffff);assert.equal(p.group.userData.surfaceStatus,'cc0-oak-veneer03');
  assert.equal(gate.accept('roughness',maps.roughness),false);
  const fallback=makeG13CoffeeStyle(), bad=coffeeMapGate(m=>fallback.apply(m));bad.fail();
  for(const role of ['diffuse','normal','roughness'] as const)assert.equal(bad.accept(role,maps[role]),false);
  assert.equal((fallback.top.material as THREE.MeshStandardMaterial).map,null);
  assert.equal(fallback.group.userData.surfaceStatus,'scalar-prototype');
  const badSize=coffeeMapGate(()=>assert.fail());assert.equal(badSize.accept('diffuse',new THREE.Texture()),false);assert.equal(badSize.accept('normal',maps.normal),false);
  assert.equal(configureCoffeeTexture(maps.diffuse,'diffuse',2).colorSpace,THREE.SRGBColorSpace);
  assert.equal(configureCoffeeTexture(maps.normal,'normal',2).colorSpace,THREE.NoColorSpace);
  p.resources.forEach(r=>r.dispose());fallback.resources.forEach(r=>r.dispose());
});
test('verified asset bytes and source integration narrowly gates original donor',()=>{
  const hashes=['5107c0400b3ceb551b2d9d3200460efc0509b543dca04be891a49869795d6ed7','f933166a6a3d3dff1dc671b4b93a3a19598c798b621f65bfe5d9bb37ab437ee4','a681ab188a9066528dce5003dd5ddd00070f762101719aefa2172ee7f8a124d0'];
  const sizes=[577314,278961,789620];
  Object.values(G13_COFFEE_MAPS).forEach((url,i)=>{const b=readFileSync(new URL('../../public'+url,import.meta.url));assert.equal(b.length,sizes[i]);assert.equal(createHash('sha256').update(b).digest('hex'),hashes[i]);});
  const scene=readFileSync(new URL('./buildLowerGfScene.ts',import.meta.url),'utf8');
  const viewer=readFileSync(new URL('../components/ThreeLowerGfViewer.tsx',import.meta.url),'utf8');
  assert.match(scene,/g13CoffeeStyleReview = false/);
  assert.match(scene,/if \(useG13CoffeeStyle\(f.id, g13CoffeeStyleReview\)\)/);
  assert.match(scene,/coreRule && !useG13ModernSofa\(furn.id, g13ModernSofaReview\) && !useG13CoffeeStyle\(furn.id, g13CoffeeStyleReview\)/);
  assert.match(viewer,/g13CoffeeStyleRequested\(window.location.search, activePresetRef.current\)/);
  assert.ok(viewer.includes("obj.name.startsWith('Furn_'+unit+'_')||obj.name.startsWith('AssetSlot_'+unit+'_')"));
});
