import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { G13_MEDIA_ENVELOPE, g13MediaStyleRequested, useG13MediaStyle, makeG13MediaStyle, createG13MediaChoice, createG13SceneOakCache } from './g13MediaStyle';
import { type CoffeeMaps, type CoffeeRole } from './g13CoffeeStyle';
import { LOWER_GF_FURNITURE } from '../data/lowerGfPlan';
import { LOWER_GF_CORE_REPLACEMENTS } from '../data/furnishingManifest';
import { attachClipPlaneToRoot } from './viewerHelpers';
import { mountFurnishingSlot } from './barclayAssetLoader';
import { applyTvChannelState, type InteractiveTvHandle } from './interactivePropsThree';

const tex = () => new THREE.Texture({ width: 1024, height: 1024 } as HTMLImageElement);
const maps = (): CoffeeMaps => ({ diffuse: tex(), normal: tex(), roughness: tex() });
const close = (a: number, b: number, eps = 1e-5) => assert.ok(Math.abs(a-b)<eps, a+' != '+b);

test('strict selected G.13 flag and only exact TV-console id', () => {
  const query = '?space=lowergf&unit=g13&g13MediaStyleReview=1&g13CoffeeStyleReview=1';
  assert.equal(g13MediaStyleRequested(query, 'g13_lounge'), true);
  assert.equal(g13MediaStyleRequested(query, 'g13_overview'), true);
  for (const q of [
    query.replace('unit=g13','unit=g12'), query.replace('space=lowergf','space=building'),
    query.replace('g13MediaStyleReview=1','g13MediaStyleReview=0'),
    query.replace('g13MediaStyleReview=1','g13MediaStyleReview=%31'),
    query+'&g13MediaStyleReview=1', query.replace('&g13MediaStyleReview=1',''),
  ]) assert.equal(g13MediaStyleRequested(q,'g13_lounge'),false);
  assert.equal(g13MediaStyleRequested(query,'g12_lounge'),false);
  assert.equal(g13MediaStyleRequested(query,'lgf_all'),false);
  assert.equal(useG13MediaStyle('g13_tv',true),true);
  assert.equal(useG13MediaStyle('g13_tv',false),false);
  for (const id of ['g12_tv','g11_tv','tb_tv_console','g13_ctable','g13_hall_console']) assert.equal(useG13MediaStyle(id,true),false);
});

test('exact grounded cabinet envelope, metric wood, structural clips and current wall gap', () => {
  const m = maps(), p = makeG13MediaStyle(m)!;
  assert.ok(p);
  const [w,h,d] = G13_MEDIA_ENVELOPE;
  const box = new THREE.Box3().setFromObject(p.group), size = box.getSize(new THREE.Vector3());
  close(size.x,w);close(size.y,h);close(size.z,d);close(box.min.y,0);close(box.max.y,h);
  assert.equal(p.group.name,'AssetSlot_g13_tv');assert.equal(p.group.userData.assetKey,'tv_console');
  assert.equal(p.group.userData.provisionalModernMedia,true);
  assert.equal(p.colliders.length,8);
  for(const mesh of p.colliders) {
    assert.ok(mesh.visible&&mesh.castShadow&&mesh.receiveShadow);
    assert.ok(box.containsBox(new THREE.Box3().setFromObject(mesh)));
  }
  const plane=new THREE.Plane(new THREE.Vector3(0,-1,0),2);
  attachClipPlaneToRoot(p.group,plane);
  for(const mesh of p.colliders) assert.ok((mesh.material as THREE.Material).clippingPlanes?.includes(plane));
  const wood=p.top.material as THREE.MeshStandardMaterial;
  assert.equal(wood.map,m.diffuse);assert.equal(wood.normalMap,m.normal);assert.equal(wood.roughnessMap,m.roughness);
  assert.equal(wood.color.getHex(),0xffffff);
  const f=LOWER_GF_FURNITURE.find(x=>x.id==='g13_tv')!;
  assert.deepEqual(f.position,[-8.45,-.7,1.549]);close(Math.abs(f.rotY),Math.PI);assert.equal(f.collidable,true);
  p.group.position.set(f.position[0],f.position[1],f.position[2]);p.group.rotation.y=f.rotY;
  const world=new THREE.Box3().setFromObject(p.group);
  close(world.min.y,-.7);close(world.max.y,-.7+h);
  close((1.85-.132/2)-world.max.z,.015);
  p.dispose();
});

test('shared cache lazy, exactly 3 map loads, no duplicate or partial subscriptions', () => {
  const m=maps(), pending=new Map<CoffeeRole,{ready:(t:THREE.Texture)=>void;failed:()=>void}>();
  let calls=0;const received:CoffeeMaps[]=[];
  const cache=createG13SceneOakCache((role,ready,failed)=>{calls++;pending.set(role,{ready,failed});},()=>false);
  assert.equal(calls,0);
  for(let i=0;i<2;i++)cache.subscribe({ready:x=>received.push(x),failed:()=>assert.fail('unexpected failure')});
  assert.equal(calls,3);
  pending.get('diffuse')!.ready(m.diffuse);pending.get('normal')!.ready(m.normal);
  assert.equal(received.length,0);
  pending.get('roughness')!.ready(m.roughness);
  assert.equal(received.length,2);assert.equal(received[0],received[1]);
  assert.equal(received[0].normal,m.normal);
  cache.subscribe({ready:x=>received.push(x),failed:()=>assert.fail()});
  assert.equal(received[2],received[0]);assert.equal(calls,3);
  cache.dispose();cache.subscribe({ready:()=>assert.fail(),failed:()=>assert.fail()});
});

test('shared map failure is atomic; no partial material or late callback after disposal', () => {
  const p=new Map<CoffeeRole,{ready:(t:THREE.Texture)=>void;failed:()=>void}>();let failures=0;
  const cache=createG13SceneOakCache((role,ready,failed)=>p.set(role,{ready,failed}),()=>false);
  for(let i=0;i<2;i++)cache.subscribe({ready:()=>assert.fail(),failed:()=>failures++});
  p.get('diffuse')!.ready(tex());p.get('normal')!.ready(new THREE.Texture());p.get('roughness')!.ready(tex());
  assert.equal(failures,2);cache.subscribe({ready:()=>assert.fail(),failed:()=>failures++});assert.equal(failures,3);
  cache.dispose();p.get('normal')!.ready(tex());assert.equal(failures,3);
  const incomplete={diffuse:tex(),normal:tex()} as CoffeeMaps;
  assert.equal(makeG13MediaStyle(incomplete),null);
});

test('one selection and shared decor finish; donor on map/prepare/attach failure, no duplicate late callback', () => {
  for(const scenario of ['success','map','prepare','attach','disposed'] as const){
    let mounts=0,decor=0,donors=0,prepared=0;
    const m=maps();const choice=createG13MediaChoice({
      isDisposed:()=>scenario==='disposed',
      prepare:x=>{prepared++;return scenario==='prepare'?null:makeG13MediaStyle(x)},
      attach:()=>{mounts++;return scenario!=='attach'},
      finish:p=>{decor++;p.dispose()},
      donor:()=>{donors++},
    });
    if(scenario==='map')choice.failed();else choice.ready(m);
    choice.ready(m);choice.failed();
    assert.equal(donors, ['map','prepare','attach'].includes(scenario)?1:0);
    assert.equal(decor,scenario==='success'?1:0);
    assert.equal(mounts,['success','attach'].includes(scenario)?1:0);
    assert.equal(prepared,['success','prepare','attach'].includes(scenario)?1:0);
  }
});

test('existing nested TV mount keeps actual support, id and interactive material/off-state', () => {
  const p=makeG13MediaStyle(maps())!, defs=LOWER_GF_CORE_REPLACEMENTS.tv_console.decorProps!;
  assert.deepEqual(defs.map(x=>x.assetKey),['tv_display','soundbar']);
  const mountedY=(d:typeof defs[number])=>Number((p.size.y+(d.topSurfaceOffsetY??0)).toFixed(4));
  close(mountedY(defs[0]),.6967,1e-7);close(mountedY(defs[1]),.6967,1e-7);
  let calls=0;const spec=defs[0];
  const slot=mountFurnishingSlot({
    slotId:'g13_tv_prop_0',assetKey:'tv_display',parent:p.group,
    position:[spec.localOffset[0],mountedY(spec),spec.localOffset[2]],rotY:spec.localRotY??0,
    roomLabel:'g13_living',onLoaded:prop=>{
      calls++;
      const tv:InteractiveTvHandle={id:'g13_tv_prop_0',unitId:'g13',label:'G13 Lounge TV',
        screenMat:prop.userData.tvScreenMat,ledMat:prop.userData.tvLedMat,
        bounceLight:new THREE.PointLight(),channel:'off'};
      applyTvChannelState(tv,'off');assert.equal(tv.channel,'off');assert.equal(tv.bounceLight.intensity,0);
      assert.ok(prop.userData.tvScreenMat);
    }
  });
  assert.equal(calls,1);assert.equal(slot.name,'AssetSlot_g13_tv_prop_0');
  assert.equal(slot.parent,p.group);assert.deepEqual(slot.position.toArray(),[0,.6967,-.02]);
  assert.equal(slot.userData.interactiveKind,'tv');assert.equal(slot.userData.interactiveId,'g13_tv_prop_0');
  const stand=slot.getObjectByName('Modern4KFlatscreenTV') as THREE.Group;
  assert.ok(stand);
  const support=new THREE.Box3().setFromObject(stand.children[0]);
  assert.ok(support.min.x>=-G13_MEDIA_ENVELOPE[0]/2&&support.max.x<=G13_MEDIA_ENVELOPE[0]/2);
  assert.ok(support.min.z>=-G13_MEDIA_ENVELOPE[2]/2&&support.max.z<=G13_MEDIA_ENVELOPE[2]/2);
  slot.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();(o.material as THREE.Material).dispose()}});
  p.dispose();
});

test('scene source shares one decor path, clip/colliders, honest inspect and lazy selected route', () => {
  const scene=readFileSync(new URL('./buildLowerGfScene.ts',import.meta.url),'utf8');
  const viewer=readFileSync(new URL('../components/ThreeLowerGfViewer.tsx',import.meta.url),'utf8');
  const inspect=readFileSync(new URL('./inspectSpecs.ts',import.meta.url),'utf8');
  assert.match(scene,/g13MediaStyleReview = false/);
  assert.match(scene,/const finishCorePlacement = \(slotGroup: THREE.Group, fittedSize: THREE.Vector3\)/);
  assert.match(scene,/onLoaded: \(slotGroup, _spec, fittedSize\) => finishCorePlacement\(slotGroup, fittedSize\)/);
  assert.match(scene,/finish: prototype => finishCorePlacement\(prototype.group, prototype.size\)/);
  assert.equal((scene.match(/const mountedY = dp.groundOnParentTop/g)??[]).length,1);
  assert.match(scene,/attachClipPlaneToRoot\(prototype.group, clipPlane\)/);
  assert.match(scene,/collidableMeshes.push\(\.\.\.prototype.colliders\)/);
  assert.match(scene,/furnGroup.visible = oldVisible/);
  assert.match(viewer,/g13MediaStyleRequested\(window.location.search, activePresetRef.current\)/);
  assert.match(inspect,/slotId === 'g13_tv' && slotAncestor.userData.provisionalModernMedia === true/);
});
