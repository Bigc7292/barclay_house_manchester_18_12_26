import test from 'node:test';
import assert from 'node:assert/strict';
import {routeViewUrl,routeHistoryAction,scopeRouteQuery,type RouteQueryState} from './routeQueryState';
const base='https://example.test/?space=building&water=1&walk=1&unit=g11&mode=pro&cut=1&sun=9&walls=1&camera=old&destination=x&travel=drive&labels=1&pin=0&frontTwinOrielReview=1';
const state:RouteQueryState={space:'lowergf',custom:true,tod:'noon',preset:'g13_lounge',professional:false,touring:false,walk:true,unit:'g13',walls:false,cut:null,sun:null,destination:null,travel:'walk',camera:null,labels:false,pin:true};
const params=(patch:Partial<RouteQueryState>={})=>new URL(routeViewUrl(base,{...state,...patch})).searchParams;
test('scope initial input by actual viewer, preserve unknown review flags',()=>{
 const q=scopeRouteQuery(new URL(base).search,'lowergf');for(const k of ['water','destination','travel','camera','labels','pin']) assert.equal(q.has(k),false,k);
 assert.equal(q.get('frontTwinOrielReview'),'1');assert.equal(q.get('walk'),'1');
 const map=scopeRouteQuery(new URL(base).search,'map3d');for(const k of ['water','unit','walk','walls','cut','sun'])assert.equal(map.has(k),false,k);
 const typical=scopeRouteQuery(new URL(base).search,'interior');assert.equal(typical.has('unit'),false);assert.equal(typical.has('walls'),false);assert.equal(typical.get('cut'),'1');
});
test('G13 current state overwrites stale Building water and old route/tool flags',()=>{
 const q=params();assert.equal(q.get('space'),'lowergf');assert.equal(q.get('unit'),'g13');assert.equal(q.get('walk'),'1');for(const k of ['water','camera','mode','destination','travel','walls','cut','sun','labels','pin'])assert.equal(q.has(k),false,k);
 assert.equal(q.get('frontTwinOrielReview'),'1');
});
test('Building retains own water, never inherits walk, unit, wall or section state',()=>{
 const q=params({space:'building',preset:'canal'});assert.equal(q.get('water'),'1');for(const k of ['walk','unit','walls','cut','sun','camera','labels','pin'])assert.equal(q.has(k),false,k);
});
test('Maps canonical route and labels/pin are current, and drop on interior transfer',()=>{
 const q=params({space:'map3d',preset:'eye',destination:'gym',travel:'drive',camera:'validated',labels:true,pin:false});assert.equal(q.get('destination'),'gym');assert.equal(q.get('travel'),'drive');assert.equal(q.get('camera'),'validated');assert.equal(q.get('labels'),'1');assert.equal(q.get('pin'),'0');assert.equal(q.has('water'),false);assert.equal(q.has('walk'),false);
 const cleared=params({space:'map3d',preset:'street'});assert.equal(cleared.has('destination'),false);assert.equal(cleared.has('travel'),false);assert.equal(cleared.has('camera'),false);
});
test('Presentation static share view excludes professional and tools; normal pro retains supported tools',()=>{
 const t=params({professional:true,touring:true,walls:true,cut:1,sun:10});for(const k of ['mode','walls','cut','sun'])assert.equal(t.has(k),false,k);
 const p=params({professional:true,walls:true,cut:1,sun:10});assert.equal(p.get('mode'),'pro');assert.equal(p.get('walls'),'1');assert.equal(p.get('cut'),'1.00');assert.equal(p.get('sun'),'10.00');
});
test('semantic navigation pushes; initialization, popstate, ongoing tour and camera/slider movement replace',()=>{
 const next=routeViewUrl(base,state);assert.equal(routeHistoryAction(base,next,false,false,false,false),'push');assert.equal(routeHistoryAction(base,next,true,false,false,false),'replace');assert.equal(routeHistoryAction(base,next,false,true,false,false),'replace');assert.equal(routeHistoryAction(base,next,false,false,true,true),'replace');assert.equal(routeHistoryAction(base,next,false,false,true,false),'push');
 const map=routeViewUrl(base,{...state,space:'map3d',preset:'eye',camera:'one'}),moved=routeViewUrl(map,{...state,space:'map3d',preset:'eye',camera:'two'});assert.equal(routeHistoryAction(map,moved,false,false,false,false),'replace');
 const changed=routeViewUrl(next,{...state,cut:1.23});assert.equal(routeHistoryAction(next,changed,false,false,false,false),'replace');
 const labels=routeViewUrl(map,{...state,space:'map3d',preset:'eye',camera:'two',labels:true});assert.equal(routeHistoryAction(map,labels,false,false,false,false),'push');
});
test('serialized URL idempotent on same semantic state and preserves hash',()=>{
 const a=routeViewUrl(base+'#room',state);assert.equal(routeViewUrl(a,state),a);assert.equal(new URL(a).hash,'#room');
});
