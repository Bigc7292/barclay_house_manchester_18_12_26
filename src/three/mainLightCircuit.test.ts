import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {registerLampInteractiveGroup,applyLampState,accentLampHandles,isMainCeilingLamp,syncLampCircuits} from './interactivePropsThree';

test('all four ceiling pendants follow Main Light, not the independent Lamp switch',()=>{
 const make=(id:string,unitId:'g13'|'g12'|'g11'|'twobed',on:boolean)=>{
   const group=new THREE.Group();
   const metal=new THREE.MeshStandardMaterial({name:'basecolor_classic_chandelier_1'});
   const globe=new THREE.MeshStandardMaterial({name:'lamps_classic_chandelier_1'});
   const frame=new THREE.Mesh(new THREE.BoxGeometry(),metal),bulb=new THREE.Mesh(new THREE.SphereGeometry(),globe);
   group.add(frame,bulb);
   const handle=registerLampInteractiveGroup({id,unitId,label:id,group,bulbLocalPos:[0,0,0],initialOn:on,lightIntensityOn:4.6});
   return {handle,frame,metal,bulb,globe};
 };
 const mains=(['g13','g12','g11','twobed'] as const).map(u=>make((u==='twobed'?'tb':u)+'_dining_pendant',u,false));
 const accent=make('g12_floor_lamp','g12',true).handle;accent.manualOverride=true;
 const handles=[...mains.map(x=>x.handle),accent];
 assert.deepEqual(accentLampHandles(handles),[accent]);
 syncLampCircuits(handles,true,false);
 for(const x of mains){assert.equal(isMainCeilingLamp(x.handle),true);assert.equal(x.handle.light.intensity,4.6);assert.equal(x.bulb.material.emissiveIntensity,2.4);assert.equal(x.frame.material,x.metal);assert.equal(x.metal.emissive.getHex(),0);assert.equal(x.globe.emissive.getHex(),0)}
 syncLampCircuits(handles,false,true);
 for(const x of mains){assert.equal(x.handle.light.intensity,0);assert.equal(x.bulb.material.emissiveIntensity,0)}
 assert.equal(accent.on,true);applyLampState(accent,false);syncLampCircuits(handles,true,true);assert.equal(accent.on,false);
});
