import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {route,roomAt,sourceEdge,insideShell} from './standaloneWalkPlanner';
import {typicalWalkBoxes} from '../three/typicalUnitInteractions';
import {INTERIOR_PRESETS,APARTMENT_DOORS} from '../data/barclayGeo';
import {TWO_BED_ROOMS} from '../data/twoBedPlan';
import {instrumentStandaloneWalk} from '../../scripts/standalone-walk-qa-transform.mjs';
test('exact standalone inventory and room origin, no exterior candidate',()=>{
 assert.deepEqual(TWO_BED_ROOMS.map(r=>r.id),['bed1','bed2','living','kitchen','hall','store','bath']);assert.equal(APARTMENT_DOORS.length,3);
 assert.equal(roomAt([INTERIOR_PRESETS.i_hall.p[0],INTERIOR_PRESETS.i_hall.p[2]]),'hall');assert.equal(insideShell([0,5]),false);
});
test('QA source routes have every segment exact existing circle-vs-OBB, not a live pass',()=>{
 const w={boxes:typicalWalkBoxes()};
 for(const id of ['bed1','living','hall','store','bath']){
 const path=route([-.75,3.95],id,w)?.path;assert.ok(path);assert.equal(roomAt(path.at(-1)!),id);
 for(let i=1;i<path.length;i++)assert.ok(sourceEdge(path[i-1],path[i],w));
 }
 // The current source planner cannot produce candidates for these rooms.
 // Record the negative result, do not lower the .34m radius or call these actual blockers.
 assert.equal(route([-.75,3.95],'bed2',w),null);assert.equal(route([-.75,3.95],'kitchen',w),null);
});
test('hash-pinned observer transform fails closed to unknown source',()=>{
 const source=readFileSync(new URL('../components/ThreeBarclayViewer.tsx',import.meta.url),'utf8');
 assert.ok(instrumentStandaloneWalk(source).includes('createStandaloneWalkObserver'));
 assert.throws(()=>instrumentStandaloneWalk(source+'\n// unknown change'),/Unexpected standalone viewer/);
});
