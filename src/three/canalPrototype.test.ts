import test from 'node:test';
import assert from 'node:assert/strict';
import {canalPreviewLocation, readCanalPreview,canalPreviewForView,scopeCanalPreview,canalPrototypeLayout,usePlanarCanalReflection} from './canalPrototype';

test('water study is opt-in and retains all other share parameters',()=>{
 const root='https://example.test/?space=building&preset=canal&tod=noon#view';
 assert.equal(readCanalPreview(new URL(root).search),false);
 assert.equal(readCanalPreview('?water=0'),false);
 const url=canalPreviewLocation(root,true);
 assert.ok(readCanalPreview(url.search));
 assert.equal(url.searchParams.get('preset'),'canal');
 assert.equal(url.hash,'#view');
 assert.equal(canalPreviewLocation(url.href,false).href,root);
});
test('illustrative water stays away from the model and below banks',()=>{
 const s=canalPrototypeLayout(-27,21,-18);
 assert.ok(s.near<-18 && s.far<s.near && s.waterY<s.deckY);
 assert.equal(s.width,59);
 assert.equal(s.span,12);
});
test('small, touch and reduced-motion viewers skip a live reflection pass',()=>{
 assert.equal(usePlanarCanalReflection(1160,false,false),true);
 assert.equal(usePlanarCanalReflection(790,false,false),false);
 assert.equal(usePlanarCanalReflection(1160,true,false),false);
 assert.equal(usePlanarCanalReflection(1160,false,true),false);
});

test('water is scoped to actual standalone Canal view and all unrelated URL params survive',()=>{
 const u=new URL('https://example.test/?space=building&preset=canal&water=1&tod=night&model=project&westCornerReview=0&unit=g13#view');
 assert.equal(canalPreviewForView(u.search,true),true);
 assert.equal(canalPreviewForView(u.search,false),false);
 scopeCanalPreview(u.searchParams,true); assert.equal(u.searchParams.get('water'),'1');
 // State is authoritative even during a transition with stale canal URL.
 scopeCanalPreview(u.searchParams,false);assert.equal(u.searchParams.has('water'),false);
 for(const [k,v] of [['space','building'],['preset','canal'],['tod','night'],['model','project'],['westCornerReview','0'],['unit','g13']]) assert.equal(u.searchParams.get(k),v);
 assert.equal(u.hash,'#view');
 for(const view of ['interior','lowergf','map3d','building']){
   const params=new URLSearchParams(`space=${view}&water=1&tod=noon&preset=front`);
   scopeCanalPreview(params,false);assert.equal(params.has('water'),false);assert.equal(params.get('space'),view);assert.equal(params.get('tod'),'noon');
 }
 // Returning to Canal after leaving has no stale opt-in.
 u.searchParams.set('preset','canal');scopeCanalPreview(u.searchParams,true);assert.equal(canalPreviewForView(u.search,true),false);
});
test('malformed, duplicate and non-opt-in water flags are removed even on Canal',()=>{
 for(const q of ['water=0','water=true','water=1&water=0','water=1&water=1','water']){
   const params=new URLSearchParams(q+'&model=project');scopeCanalPreview(params,true);
   assert.equal(params.has('water'),false,q);assert.equal(params.get('model'),'project');
 }
});
