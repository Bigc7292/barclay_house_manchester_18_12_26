// Offline diagnostic only: inspect installed public API declaration, never import SDK or fetch models.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {createNativeReadinessGate} from '../../src/utils/nativeStartup.ts';
const root='https://example.invalid/';
const oldUrl=root+'native-scene-v2-packed.glb', dayUrl=root+'native-day-glass-v2-proof.glb';
const oldBytes=22419144,dayBytes=22419140;
const timing=(name:string,decodedBodySize:number,responseEnd:number,responseStatus=200)=>({name,decodedBodySize,responseEnd,responseStatus,initiatorType:'fetch'});
test('installed Model3DElement contract exposes URL swap, but no material mutation or dedicated load event',()=>{
 const path=process.env.BH_GOOGLE_TYPES;assert.ok(path,'pass exact installed declaration path');
 const bytes=fs.readFileSync(path);assert.equal(createHash('sha256').update(bytes).digest('hex'),'285b3e1a98d72b475b2ecbaeff13415d3f7f4d21da0f8841e63a979fffebe984');
 const s=bytes.toString(),klass=s.slice(s.indexOf('export class Model3DElement extends'),s.indexOf('export interface Model3DElementEventMap'));
 const setters=[...klass.matchAll(/set (\w+)\(/g)].map(m=>m[1]);assert.deepEqual(setters,['altitudeMode','orientation','position','scale','src']);
 assert.match(s,/export interface Model3DElementEventMap extends HTMLElementEventMap \{\s*\}/);
});
test('readiness must not be reused from old URL, range preflight, or pre-install cache record',()=>{
 const gate=createNativeReadinessGate(dayUrl,100,dayBytes);
 gate.observeSteady(true,110);
 assert.equal(gate.observeTransfer(timing(oldUrl,oldBytes,101)),false);
 assert.equal(gate.observeTransfer(timing(dayUrl,196608,102,206)),false);
 assert.equal(gate.observeTransfer(timing(dayUrl,dayBytes,90)),false);
 assert.equal(gate.hasTransfer(),false);
});
test('even full transfer requires later steady; old gate must not certify a newly requested URL',()=>{
 const gate=createNativeReadinessGate(dayUrl,100,dayBytes);
 gate.observeSteady(true,102);
 assert.equal(gate.observeTransfer(timing(dayUrl,dayBytes,110)),false);
 assert.equal(gate.observeSteady(true,111),true);
 const night=createNativeReadinessGate(oldUrl,200,oldBytes);
 assert.equal(night.observeTransfer(timing(dayUrl,dayBytes,203)),false);
 assert.equal(night.observeSteady(true,205),false);
});
test('two separate immutable assets would require 44.8MB uncached identity payload; actual cache/SDK decode not established',()=>{
 assert.equal(oldBytes+dayBytes,44838284);
 assert.equal(oldBytes-dayBytes,4);
});
