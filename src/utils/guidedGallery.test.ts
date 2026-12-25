import {test} from 'node:test';
import assert from 'node:assert/strict';
import {galleryDestination,guidedGalleryRequested} from './guidedGallery';
test('default candidate, explicit legacy and ambiguous flags fail closed',()=>{
 for(const q of ['?guidedGallery=0','?guidedGallery=true','?guidedGallery=1&guidedGallery=0','?guidedGallery=1&guidedGallery=1','?guidedGallery=%31'])assert.equal(guidedGalleryRequested(q),false,q);
 assert.equal(guidedGalleryRequested(''),true);
 assert.equal(guidedGalleryRequested('?space=building&tod=noon'),true);
 assert.equal(guidedGalleryRequested('?space=building&guidedGallery=1&tod=noon'),true);
});
test('gallery destinations describe existing view modes, never a new renderer',()=>{
 assert.equal(galleryDestination('map3d',true),'building');
 assert.equal(galleryDestination('map3d',false),'area');
 assert.equal(galleryDestination('interior',false),'apartments');
 assert.equal(galleryDestination('lowergf',false),'apartments');
});
