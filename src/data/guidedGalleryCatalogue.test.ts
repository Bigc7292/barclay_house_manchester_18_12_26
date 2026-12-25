import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GALLERY_CATEGORIES,GALLERY_LAYOUT_COUNT,GALLERY_LIVE_MODELS,galleryLayouts} from './guidedGalleryCatalogue';
test('approved counts are nine categories and 30 unique catalogue slots, not listings',()=>{
 assert.equal(GALLERY_CATEGORIES.length,9);
 assert.equal(GALLERY_LAYOUT_COUNT,30);
 const slots=GALLERY_CATEGORIES.flatMap(c=>galleryLayouts(c.id));
 assert.equal(new Set(slots.map(s=>s.id)).size,30);
 assert.equal(slots.filter(s=>s.status==='Prototype in private review').length,1);
 for(const slot of slots){assert.ok(!('areaSqm' in slot));assert.ok(!('viewpoints' in slot));assert.ok(!('url' in slot));}
});
test('catalogue existing models route only exact native available overview and walk presets',()=>{
 assert.deepEqual(GALLERY_LIVE_MODELS.map(m=>m.unit.id),['apt_02','g13','g12','g11']);
 for(const model of GALLERY_LIVE_MODELS){
  assert.equal(model.overview.cameraMode,'orbit');
  assert.equal(model.overview.spaceId,model.spaceId);
  assert.equal(model.overview.unitId,model.unit.id);
  assert.ok(model.walk);
  assert.equal(model.walk?.cameraMode,'walk');
  assert.equal(model.walk?.unitId,model.unit.id);
 }
});
