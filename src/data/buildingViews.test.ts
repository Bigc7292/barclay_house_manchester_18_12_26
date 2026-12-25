import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingView, initialBuildingFirst,initialBuildingView,initialStandaloneBuilding, views} from './buildingViews';
test('standalone links open known cameras and reject inherited keys',()=>{
  for(const key of Object.keys(views)) assert.equal(buildingView(key),key);
  for(const key of [null,'constructor','__proto__','bad']) assert.equal(buildingView(key),'building');
});
test('bare no-view-intent links choose Building Front, not Maps; exact legacy rollback',()=>{
 for(const search of ['', 'tod=night','utm_source=sales&model=project','guidedGallery=0&lq=1','buildingFirst=1','gclid=test']){
  const params=new URLSearchParams(search);assert.equal(initialBuildingFirst(params),true,search);assert.equal(initialStandaloneBuilding(params),true,search);assert.equal(initialBuildingView(params),'front',search);assert.equal(params.toString(),new URLSearchParams(search).toString());
 }
 for(const search of ['buildingFirst=0','buildingFirst=2','buildingFirst=1&buildingFirst=1','buildingFirst=1&buildingFirst=0']){assert.equal(initialStandaloneBuilding(new URLSearchParams(search)),false,search)}
});
test('explicit Google, shared camera/destination, rooms, prior legacy presets, homes and map flags unchanged',()=>{
 for (const search of ['model=google','camera=shared','destination=station','preset=entrance','homes=1','yard=off','north=short','unknown=legacy','space=map3d','space=map3d&preset=street','space=map3d&preset=canal&model=google','space=map3d&preset=entrance&camera=shared','space=map3d&preset=canal&destination=station','space=lowergf&preset=g13_lounge','space=interior&preset=interior','space=bad']) {
  const params=new URLSearchParams(search);assert.equal(initialBuildingFirst(params),false,search);assert.equal(initialStandaloneBuilding(params),false,search);assert.equal(params.toString(),new URLSearchParams(search).toString(),search);
 }
});
test('explicit standalone Gallery canonical and prior legacy detail links still select original Building views',()=>{
 for (const [search,view] of [['space=building','building'],['space=building&tod=night&preset=front','front'],['space=building&preset=roof','roof'],['space=map3d&preset=entrance','entrance'],['space=map3d&preset=facade&model=project','front'],['space=map3d&preset=canal&model=project','canal']]){
  const params=new URLSearchParams(search);assert.equal(initialBuildingFirst(params),false);assert.equal(initialStandaloneBuilding(params),true,search);assert.equal(initialBuildingView(params),view);
 }
});
