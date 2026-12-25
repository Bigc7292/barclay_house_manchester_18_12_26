import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {LAMP_POSITIONS} from '../data/barclayGeo';
import {authoredTypicalPointReservationIds,createTypicalPointReservation,typicalPointReservationRequested} from './typicalPointReservation';
import {typicalShowerPrefetchRequested} from './typicalShowerPrefetch';

const url='http://127.0.0.1:5487/?space=interior&preset=i_bath&walk=1&model=project&tod=noon&typicalShowerPrefetch=1&typicalPointReservation=1',cap={preset:'i_bath',walk:true,isMobile:false,isSoftwareGl:false};
test('strict direct local Bath prefetch plus point reservation only; ordinary and all other view/capability/extra flag reject',()=>{
 assert.equal(typicalPointReservationRequested(url,cap),true);assert.equal(typicalShowerPrefetchRequested(url,cap),true);
 for(const x of [url.replace('&typicalPointReservation=1',''),url.replace('&typicalShowerPrefetch=1',''),url+'&typicalPointReservation=1',url.replace('Reservation=1','Reservation=%31'),url.replace('127.0.0.1','example.com'),url.replace('i_bath','i_living'),url.replace('space=interior','space=lowergf'),url+'&typicalFourStaticScreenCompile=1'])assert.equal(typicalPointReservationRequested(x,cap),false,x);
 for(const opt of [{isMobile:true},{isSoftwareGl:true},{saveData:true},{effectiveType:'2g'},{walk:false}])assert.equal(typicalPointReservationRequested(url,{...cap,...opt}),false);
 assert.deepEqual(authoredTypicalPointReservationIds(),['tb_bed1_lamp_0','tb_bed1_lamp_1','tb_bed2_lamp_0','tb_bed2_lamp_1','tb_dining_pendant','tb_floor_lamp','tb_tv_display']);
});
function sceneFixture(){
 const scene=new T.Scene(),root=new T.Group();scene.add(root);
 const hemi=new T.HemisphereLight(),sun=new T.DirectionalLight();sun.castShadow=true;scene.add(hemi,sun);
 const exterior=LAMP_POSITIONS.map(([x,y,z])=>{const l=new T.PointLight(0xffaa44,0,22,1.45);l.position.set(x,y-.15,z);scene.add(l);return l;});
 const points=()=>{const out:T.PointLight[]=[];scene.traverse(o=>{if((o as T.PointLight).isPointLight)out.push(o as T.PointLight)});return out};
 const makeReal=(id:string,on=0)=>{const owner=new T.Group();owner.name='AssetSlot_'+id;owner.userData.slotId=id;owner.userData.assetKey=id==='tb_tv_display'?'tv_display':id==='tb_floor_lamp'?'floor_lamp':id==='tb_dining_pendant'?'dining_pendant':'bedside_lamp';root.add(owner);const light=new T.PointLight(0xffbe76,on,id==='tb_tv_display'?3.2:4.2,2);light.userData.interactiveLampLight=id!=='tb_tv_display';owner.add(light);return{owner,light};};
 return{scene,root,exterior,hemi,sun,points,makeReal};
}
test('exact seven reserved zero-energy non-shadow point lights, each verified atomically replaced and final stock scene has exactly original sources only',()=>{
 const {scene,root,exterior,hemi,sun,points,makeReal}=sceneFixture(),events:string[]=[];
 const r=createTypicalPointReservation(scene,root,exterior,[],s=>events.push(s))!;assert.ok(r?.enabled);assert.equal(r.pending,7);assert.equal(points().length,13);
 const placeholders=points().filter(p=>p.userData.pendingPointReservation);assert.equal(placeholders.length,7);for(const l of placeholders){assert.equal(l.intensity,0);assert.equal(l.color.getHex(),0);assert.equal(l.castShadow,false);assert.equal(l.layers.mask,1);assert.deepEqual(l.getWorldPosition(new T.Vector3()).toArray(),[0,10000,0]);}
 const real:T.PointLight[]=[];for(const id of authoredTypicalPointReservationIds()!){const {owner,light}=makeReal(id,id==='tb_dining_pendant'?4.6:0),snapshot=light.toJSON();assert.equal(points().length,14);assert.equal(r.replace(id,light,owner),true);assert.equal(points().length,13);assert.deepEqual(light.toJSON(),snapshot);real.push(light);}
 assert.equal(r.enabled,false);assert.equal(r.pending,0);assert.equal(r.arrived,7);assert.deepEqual(events,['reserved','progress','progress','progress','progress','progress','progress','complete']);assert.ok(placeholders.every(p=>!p.parent));assert.equal(root.getObjectByName('TypicalPendingPointReservation'),undefined);assert.ok(points().every(p=>exterior.includes(p)||real.includes(p)));assert.equal(sun.castShadow,true);assert.equal(hemi.castShadow,false);
});
test('unknown light or source geometry/identity causes stock-only fallback; actual lights untouched',()=>{
 for(const invalid of ['extra','authored','exterior-color','nonpoint','root-detached'] as const){
  const x=sceneFixture();if(invalid==='extra')x.scene.add(new T.PointLight());if(invalid==='nonpoint')x.scene.add(new T.DirectionalLight());if(invalid==='exterior-color')x.exterior[0].color.setHex(0x111111);if(invalid==='root-detached')x.root.removeFromParent();const count=x.points().length;
  assert.equal(createTypicalPointReservation(x.scene,x.root,x.exterior,invalid==='authored'?[new T.PointLight()]:[]),null);assert.equal(x.points().length,count);
 }
 const x=sceneFixture(),r=createTypicalPointReservation(x.scene,x.root,x.exterior,[])!,real=x.makeReal('tb_floor_lamp');real.light.castShadow=true;assert.equal(r.replace('tb_floor_lamp',real.light,real.owner),false);assert.equal(r.enabled,false);assert.equal(real.light.parent,real.owner);assert.equal(real.light.castShadow,true);assert.equal(x.points().length,7);
});
test('zero reservation drift fails closed and disposal/departure/expiry never remove any real point source',()=>{
 for(const mode of ['departed','expired','invalid'] as const){
  const x=sceneFixture(),events:string[]=[],r=createTypicalPointReservation(x.scene,x.root,x.exterior,[],s=>events.push(s))!,real=x.makeReal('tb_tv_display');assert.equal(r.replace('tb_tv_display',real.light,real.owner),true);
  if(mode==='invalid'){x.points().find(p=>p.userData.pendingPointReservation)!.intensity=1;assert.equal(r.validate(),false);}else r.dispose(mode);
  assert.equal(r.enabled,false);assert.equal(x.points().length,7);assert.equal(real.light.parent,real.owner);assert.equal(events.at(-1),mode);r.dispose();assert.equal(events.at(-1),mode);
 }
});
