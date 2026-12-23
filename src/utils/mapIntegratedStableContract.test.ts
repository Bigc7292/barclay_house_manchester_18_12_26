import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {routeViewUrl, type RouteQueryState} from './routeQueryState';
import {standaloneQueryHygiene} from './standaloneQueryHygiene';
const base='https://example.test/?space=building&preset=canal&water=1&frontTwinOrielReview=0&zoomControls=0&twoBedDock=0';
const state:RouteQueryState={space:'building',custom:true,professional:true,touring:false,tod:'noon',preset:'canal',unit:'g13',walk:true,walls:true,cut:1.23,sun:12,destination:null,travel:'walk',camera:null,labels:false,pin:true};
test('integrated standalone shared path retains B8 hygiene and independent rollback switches',()=>{
 for(const space of ['building','interior','lowergf'] as const){
  for(const touring of [false,true]){
   const q=new URL(routeViewUrl(base,{...state,space,touring})).searchParams;
   const after=standaloneQueryHygiene(q,space,touring);
   assert.equal(q.toString(),after.toString(),'route serializer and stable B8 hygiene agree');
   assert.equal(after.has('mode'),!touring);
   assert.equal(after.has('water'),space==='building');
   for(const key of ['frontTwinOrielReview','zoomControls','twoBedDock'])assert.equal(after.get(key),'0');
  }
 }
});
test('actual App retains Professional state on entering Presentation and routes standalone through stable helper',()=>{
 const app=readFileSync('src/App.tsx','utf8'); const begin=app.indexOf('const present = () => {'); const end=app.indexOf('  useEffect(',begin);
 assert.ok(begin>=0&&end>begin); assert.doesNotMatch(app.slice(begin,end),/setProfessional\s*\(/);
 assert.match(app,/setTourActive\(true\)/);
 assert.match(app,/if\(space==='map3d'\) return href;/);
 assert.match(app,/standaloneQueryHygiene\(url\.searchParams,space,tourActive\)/);
});
test('no native r4 review flag or changed default route in this controls-only candidate',()=>{
 const source=readFileSync('src/utils/nativeReplacement.ts','utf8');
 assert.match(source,/canonicalNativeProjectAsset = '\/hybrid\/canonical-review\/native-scene-v3-packed\.glb'/);
 assert.match(source,/bytes:22511836,rangeBytes:196608/);
 assert.doesNotMatch(source,/nativeCombinedReview|eed6a92ae115|34277192/);
});
