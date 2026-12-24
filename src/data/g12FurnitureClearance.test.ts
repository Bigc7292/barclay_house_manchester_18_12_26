import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LOWER_GF_FURNITURE,LOWER_GF_PRESETS,lowerGfFloorYAt} from './lowerGfPlan';
import {LOWER_GF_EXTRA_PLACEMENTS} from './furnishingManifest';
test('G12 TV and plant relocation retain original assets, wall and floor placement',()=>{
 const tv=LOWER_GF_FURNITURE.find(x=>x.id==='g12_tv')!;
 const plant=LOWER_GF_EXTRA_PLACEMENTS.find(x=>x.id==='g12_plant_lounge')!;
 assert.deepEqual(tv.position,[1.351,-.7,-.55]);assert.equal(tv.kind,'tv_console');assert.equal(tv.rotY,1.5708);assert.equal(tv.collidable,true);
 assert.deepEqual(plant.position,[4.10,-.7,1.45]);assert.equal(plant.assetKey,'plant_floor_medium');
 assert.equal(lowerGfFloorYAt(plant.position[0],plant.position[2]),-.7);
 assert.deepEqual(LOWER_GF_PRESETS.g12_lounge.p,[1.95,.85,-.10]);
 assert.equal(lowerGfFloorYAt(1.95,-.10),-.7);
});
