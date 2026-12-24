import test from 'node:test';
import assert from 'node:assert/strict';
import {PointLight} from 'three';
import {createLowerGfLightBatch} from './lowerGfLightBatch';
import {registerLampInteractiveGroup,syncLampCircuits,applyLampState} from './interactivePropsThree';
import {Group} from 'three';

test('same authored lamps, nested settle, one atomic visibility restore',()=>{
 let n=0;
 const batch=createLowerGfLightBatch(()=>n++);
 const parent=batch.begin(), a=new PointLight(0xffcc88,0,3.2,2), b=new PointLight(0xffffff,0,4,2);
 b.visible=false;
 batch.seal();
 const inner=batch.begin();
 batch.stage(a);batch.stage(b);parent();parent();
 assert.equal(a.visible,false); assert.equal(n,0); assert.equal(batch.pending,1);
 inner(); assert.equal(a.visible,true);assert.equal(b.visible,false);assert.equal(n,1);
 assert.equal(a.intensity,0);assert.equal(a.distance,3.2);assert.equal(b.castShadow,false);
});
test('early user main and accent action opens gate, preserves actual chandelier circuit and late lamp',()=>{
 let n=0;
 const batch=createLowerGfLightBatch(()=>n++);
 const done=batch.begin(), make=(id:string,on:boolean)=>registerLampInteractiveGroup({id,unitId:'g13',label:id,group:new Group(),bulbLocalPos:[0,0,0],initialOn:on,lightIntensityOn:4.6});
 const accent=make('g13_floor_lamp',false), pendant=make('g13_dining_pendant',true);
 batch.stage(accent.light);batch.seal();
 batch.flush(); // viewer explicitly does this before handling controls
 accent.manualOverride=true;applyLampState(accent,true);
 syncLampCircuits([accent,pendant],false,false);
 const late=make('g13_bedside_lamp',false);batch.stage(late.light);done();
 assert.equal(n,1);assert.equal(accent.light.visible,true);assert.equal(accent.on,true);assert.equal(pendant.on,false);
 assert.equal(late.light.visible,true);assert.equal(late.on,false);
 syncLampCircuits([accent,pendant,late],true,false);
 assert.equal(pendant.on,true);assert.equal(pendant.light.intensity,4.6);assert.equal(accent.on,true);
});
