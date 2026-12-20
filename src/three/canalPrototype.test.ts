import test from 'node:test';
import assert from 'node:assert/strict';
import {canalPreviewLocation, readCanalPreview,canalPrototypeLayout,usePlanarCanalReflection} from './canalPrototype';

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
