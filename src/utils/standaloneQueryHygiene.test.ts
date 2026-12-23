import test from 'node:test';
import assert from 'node:assert/strict';
import {standaloneQueryHygiene} from './standaloneQueryHygiene';
const source=()=>new URLSearchParams('space=building&water=1&walk=1&unit=g13&walls=1&cut=1.2&sun=9&mode=pro&model=project&frontTwinOrielReview=0&zoomControls=0&canonicalOriginal=1');
test('Building retains legitimate water, strips interior-only fields, leaves rollback switches',()=>{
 const raw=source(),result=standaloneQueryHygiene(raw,'building',false);
 assert.equal(result.get('water'),'1'); for(const k of ['walk','unit','walls','cut','sun'])assert.equal(result.has(k),false,k);
 assert.equal(result.get('mode'),'pro');for(const k of ['frontTwinOrielReview','zoomControls','canonicalOriginal'])assert.equal(result.get(k),raw.get(k));assert.equal(raw.get('walk'),'1');
});
test('Leaving Building clears water, retains actual G13 walk and owned LGF fields',()=>{
 const raw=source(),result=standaloneQueryHygiene(raw,'lowergf',false);
 assert.equal(result.has('water'),false);assert.equal(result.get('walk'),'1');assert.equal(result.get('unit'),'g13');assert.equal(result.get('walls'),'1');assert.equal(result.get('cut'),'1.2');assert.equal(raw.get('water'),'1');
});
test('Typical retains current walk or orbit, only Lower GF owns unit and walls',()=>{
 for(const walk of ['0','1']){const raw=source();raw.set('walk',walk);const q=standaloneQueryHygiene(raw,'interior',false);assert.equal(q.get('walk'),walk);for(const k of ['water','unit','walls'])assert.equal(q.has(k),false,k);assert.equal(q.get('sun'),'9');}
 const bad=source();bad.set('walk','stale');assert.equal(standaloneQueryHygiene(bad,'interior',false).has('walk'),false);
});
test('Presentation share view cannot advertise Professional or stale tools',()=>{
 for(const viewer of ['building','lowergf','interior'] as const){const raw=source(),tour=standaloneQueryHygiene(raw,viewer,true);for(const k of ['mode','walls','cut','sun'])assert.equal(tour.has(k),false,k);assert.equal(raw.get('mode'),'pro');assert.equal(tour.get('frontTwinOrielReview'),'0');}
});
test('pure idempotent helper; unknown flags and repeated rollback values remain exact',()=>{
 const q=source();q.append('zoomControls','1');q.set('unknown','future');const a=standaloneQueryHygiene(q,'lowergf',false),b=standaloneQueryHygiene(a,'lowergf',false);assert.equal(a.toString(),b.toString());assert.deepEqual(a.getAll('zoomControls'),['0','1']);assert.equal(a.get('unknown'),'future');
});
