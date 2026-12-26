import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GALLERY_CATEGORIES,galleryLayouts} from './guidedGalleryCatalogue';
import {isLocalMuseReview,museCatalogueSource,museCatalogueSheet,museModelSheet,MUSE_PUBLIC_RIGHTS_CLEARED} from './musePresentationPlans';
test('all 30 source layouts mapped without category or ordinal substitution',()=>{
 const slots=GALLERY_CATEGORIES.flatMap(c=>galleryLayouts(c.id).map((v,i)=>({category:c.id,v,i,src:museCatalogueSource(c.id,i)})));
 assert.equal(slots.length,30);assert.equal(new Set(slots.map(s=>s.src!.file)).size,30);
 assert.deepEqual(galleryLayouts('gold').map(x=>x.sourceLayout),['1','2','3','5']);
 assert.deepEqual(galleryLayouts('gold-plus').map(x=>x.sourceLayout),['2','3','4']);
 assert.deepEqual(galleryLayouts('one-bedroom').map(x=>x.sourceLayout),['1-1','2','3','4','5','6','7','9']);
 for(const s of slots){
   assert.equal(s.v.sourceId,s.src!.sourceId);assert.equal(museCatalogueSheet(s.category,s.i,false),null);
   assert.equal(museCatalogueSheet(s.category,s.i,true)!.src,'/muse-presentation-plans/'+s.src!.file);
 }
});
test('private localhost development only and no ambiguous physical model plan',()=>{
 assert.equal(MUSE_PUBLIC_RIGHTS_CLEARED,false);
 for(const id of ['all','g11','g12','g13','apt_02']as const)assert.equal(museModelSheet(id),null);
 assert.equal(isLocalMuseReview(true,true,'localhost'),true);assert.equal(isLocalMuseReview(true,true,'127.0.0.1'),true);
 assert.equal(isLocalMuseReview(true,true,'example.com'),false);assert.equal(isLocalMuseReview(false,true,'localhost'),false);assert.equal(isLocalMuseReview(true,false,'localhost'),false);
});
