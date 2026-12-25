import test from 'node:test';import assert from 'node:assert/strict';
import {validateIndependentLayout,parseIndependentLayout,type IndependentLayoutV1,type XZ} from './independentLayout';
import {createIndependentSceneRecipe,fingerprintIndependentLayout,type ExactLayoutApproval} from './independentSceneRecipe';
const px=(v:XZ):XZ=>[10+v[0]*100,20+v[1]*100];
const p=(quality:'dimensioned'|'traced'|'estimated'|'unknown'='traced')=>({quality,sourceIds:['source-demo'],note:'Synthetic evidence only',uncertaintyM:quality==='estimated'?.02:null});
const outline:readonly XZ[]=[[0,0],[5,0],[5,4],[0,4]];
const polygon=(id:string,polygonXZ:readonly XZ[])=>({id,polygonXZ,sourcePolygonPx:polygonXZ.map(px),provenance:p()});
function fixture():IndependentLayoutV1{return {schemaVersion:1,layoutId:'synthetic-test-layout',revision:'r1',status:'draft',
sources:[{id:'source-demo',kind:'synthetic',sha256:'0'.repeat(64),widthPx:600,heightPx:500}],
frame:{axis:'x-right-z-down-y-up',unit:'m',sourceId:'source-demo',originPixel:[10,20],metersPerPixel:.01,scaleUncertaintyMPerPixel:null},
perimeter:polygon('perimeter-demo',outline),
walls:outline.map((startXZ,i)=>({id:'wall-'+i,role:'perimeter',referenceLine:'unknown',startXZ,endXZ:outline[(i+1)%4],sourceStartPx:px(startXZ),sourceEndPx:px(outline[(i+1)%4]),thicknessM:null,baseY:null,topY:null,provenance:p()})),
rooms:[{...polygon('open-zone',outline),kind:'functional-zone',floorY:null}],
openings:[{id:'entry-door',wallId:'wall-0',kind:'door',t0:.1,t1:.3,bottomY:null,topY:null,connects:null,hinge:'unknown',swingRad:null,provenance:p()}],
fixtures:[{id:'desk-test',roomId:'open-zone',kind:'furniture',assetId:null,positionXZ:[2,2],floorOffsetM:null,rotYRad:null,dimensionsM:null,collidable:null,provenance:p()}],
uncertainties:[{id:'unknown-height',path:'walls',question:'Height not in synthetic 2D trace',blockingStage:'3d'}]};}
function ready():IndependentLayoutV1{const r=fixture();return {...r,status:'accepted2d',frame:{...r.frame,scaleUncertaintyMPerPixel:.0001},walls:r.walls.map(w=>({...w,referenceLine:'exterior-face',baseY:0,topY:2.5,thicknessM:.1})),rooms:r.rooms.map(x=>({...x,floorY:0,ceilingY:2.5})),openings:r.openings.map(x=>({...x,bottomY:0,topY:2.1,connects:['open-zone','outside'],hinge:'start',swingRad:1.4})),fixtures:r.fixtures.map(x=>({...x,assetId:'synthetic-desk',floorOffsetM:0,rotYRad:0,dimensionsM:[1,.75,.5],collidable:true})),uncertainties:[]};}
const catalog={revision:'synthetic-catalog-v1',approvedAssetIds:new Set(['synthetic-desk'])};
const approve=async(v:IndependentLayoutV1):Promise<ExactLayoutApproval>=>({stage:'3d-inputs-approved',layoutId:v.layoutId,revision:v.revision,sha256:await fingerprintIndependentLayout(v),receiptId:'synthetic-test-approval'});
test('draft accepts unknown 3D dimensions without inventing geometry or a floor assignment',()=>{const f=fixture(),x=parseIndependentLayout(JSON.stringify(f));assert.ok(x.ok);assert.equal(x.areaM2,20);assert.equal(x.value.walls[0].thicknessM,null);assert.equal(x.value.rooms[0].floorY,null);assert.equal(x.value.fixtures[0].assetId,null);const bad=validateIndependentLayout({...f,floorId:'invented'});assert.equal(bad.ok,false);assert.equal(parseIndependentLayout('bad JSON').ok,false);});
test('reject wrong transform, source hash, polygon topology and unknown references',()=>{const f=fixture();
 for(const bad of [
 {...f,frame:{...f.frame,metersPerPixel:.02}},
 {...f,sources:[{...f.sources[0],sha256:'wrong'}]},
 {...f,perimeter:{...f.perimeter,polygonXZ:[[0,0],[5,4],[5,0],[0,4]]}},
 {...f,rooms:[{...f.rooms[0],polygonXZ:[[0,0],[6,0],[6,1],[0,1]],sourcePolygonPx:null}]},
 {...f,openings:[{...f.openings[0],wallId:'wall-missing'}]},
 {...f,fixtures:[{...f.fixtures[0],roomId:'room-missing'}]},
 {...f,walls:[...f.walls,{...f.walls[0]}]},
 {...f,openings:[...f.openings,{...f.openings[0],id:'door-other',t0:.2,t1:.4}]},
 {...f,perimeter:{...f.perimeter,provenance:{...f.perimeter.provenance,sourceIds:['absent']}}}
 ])assert.equal(validateIndependentLayout(bad).ok,false,JSON.stringify(bad));
});
test('functional zones may overlap but enclosed rooms cannot; no invented wall',()=>{const f=fixture(),q={...f.rooms[0],id:'work-zone'};assert.ok(validateIndependentLayout({...f,rooms:[f.rooms[0],q]}).ok);assert.equal(validateIndependentLayout({...f,rooms:[{...q,kind:'enclosed'},{...f.rooms[0],kind:'enclosed'}]}).ok,false);});
test('separate exact approval and complete construction inputs required; no draft or missing height recipe',async()=>{const f=fixture(),r=ready();assert.equal((await createIndependentSceneRecipe(f,await approve(f),catalog)).ok,false);assert.equal((await createIndependentSceneRecipe(r,null,catalog)).ok,false);const unknown={...r,walls:r.walls.map((w,i)=>i? w:{...w,topY:null})};assert.equal((await createIndependentSceneRecipe(unknown,await approve(unknown),catalog)).ok,false);const missingRef={...r,walls:r.walls.map((w,i)=>i?w:{...w,referenceLine:'unknown' as const})};assert.equal((await createIndependentSceneRecipe(missingRef,await approve(missingRef),catalog)).ok,false);assert.equal((await createIndependentSceneRecipe(r,await approve(r),{revision:'empty',approvedAssetIds:new Set()})).ok,false);});
test('stage1 blockers and physical link constraints fail closed; unknown estimates not accepted',async()=>{const r=ready();const x={...r,uncertainties:[{id:'unknown-scale',path:'frame',question:'resolve calibration',blockingStage:'2d' as const}]};assert.equal(validateIndependentLayout(x).ok,false);const y={...r,openings:[{...r.openings[0],connects:null}]};assert.equal((await createIndependentSceneRecipe(y,await approve(y),catalog)).ok,false);const z={...r,fixtures:[{...r.fixtures[0],collidable:false}]};assert.equal((await createIndependentSceneRecipe(z,await approve(z),catalog)).ok,false);const e={...r,walls:r.walls.map((w,i)=>i?w:{...w,provenance:{...w.provenance,quality:'estimated' as const,uncertaintyM:null}})};assert.equal((await createIndependentSceneRecipe(e,await approve(e),catalog)).ok,false);});
test('exact synthetic recipe deterministic, immutable, no scene or light allocation, revision invalidates approval',async()=>{const r=ready(),a=await approve(r);const result=await createIndependentSceneRecipe(r,a,catalog);assert.ok(result.ok);assert.equal(result.recipe.layoutSha256,a.sha256);assert.deepEqual(result.recipe.assets[0].positionM,[2,0,2]);assert.equal(result.recipe.lighting,'not-authored');assert.equal(result.recipe.materials,'not-authored');assert.ok(Object.isFrozen(result.recipe.assets[0]));assert.equal((await createIndependentSceneRecipe({...r,revision:'r2'},a,catalog)).ok,false);const split={...r,walls:r.walls.slice(0,-1)};assert.equal((await createIndependentSceneRecipe(split,await approve(split),catalog)).ok,false);assert.equal(await fingerprintIndependentLayout(JSON.parse(JSON.stringify(r))),a.sha256);});

test('draft measured footprint stays available even when height is unknown; no source projection mismatch',()=>{const f=fixture(),q:readonly XZ[]=[[1.5,1.5],[2.5,1.5],[2.5,2.5],[1.5,2.5]],x={...f,fixtures:[{...f.fixtures[0],footprintXZ:q,sourceFootprintPx:q.map(px)}]};const ok=validateIndependentLayout(x);assert.ok(ok.ok);assert.equal(ok.value.fixtures[0].dimensionsM,null);assert.deepEqual(ok.value.fixtures[0].footprintXZ,q);assert.equal(validateIndependentLayout({...x,fixtures:[{...x.fixtures[0],sourceFootprintPx:[[0,0],[1,0],[1,1],[0,1]]}]}).ok,false);});
