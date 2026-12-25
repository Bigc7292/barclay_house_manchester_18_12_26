import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { LOWER_GF_FURNITURE, lowerGfFloorYAt } from '../data/lowerGfPlan';
import { MASTER_ASSET_CATALOG, LOWER_GF_CORE_REPLACEMENTS } from '../data/furnishingManifest';
import { g12KitchenDiningRequested,g12KitchenDiningReleased, g12DiningPassageReleased, g12DiningPassagePosition,g12DiningPendantX,g12DiningPendantZ } from './g12DiningPassageReview';
import { walkMoveBlocked, circleBoxPenetration, type WalkCollisionBox } from './walkCollision';
import { resolveG12WalkClearance } from './g12BedroomPassage';
const rawAsset=(key:'dining_table'|'dining_chair')=>readFileSync(path.join(process.env.BH_DINING_ASSET_ROOT??'public',MASTER_ASSET_CATALOG[key].url!.slice(1)));
test('literal isolated review only; previous default and independent rollback preserved',()=>{
 assert.equal(g12KitchenDiningRequested('?space=lowergf&g12KitchenDiningReview=1'),true);
 for(const q of ['','?space=lowergf','?space=lowergf&g12KitchenDiningReview=0','?space=lowergf&g12KitchenDiningReview=%31','?space=lowergf&g12KitchenDiningReview=1&g12KitchenDiningReview=1','?space=interior&g12KitchenDiningReview=1','?space=lowergf&space=lowergf&g12KitchenDiningReview=1'])assert.equal(g12KitchenDiningRequested(q),false,q);
 assert.deepEqual(g12DiningPassagePosition('g12_dining',true),[2.98,-.7,1.22]);assert.deepEqual(g12DiningPassagePosition('g12_dining',true,true),[3.6,-.7,.8]);assert.equal(g12DiningPassagePosition('g12_dining',false,true),null);
 assert.equal(g12DiningPassagePosition('g13_dining',true,true),null);assert.equal(g12DiningPassagePosition('g11_dining',true,true),null);assert.equal(g12DiningPassagePosition('g12_tv',true,true),null);
 assert.equal(g12DiningPendantX(true,true),3.6);assert.equal(g12DiningPendantZ(true,true),.8);assert.equal(g12DiningPendantX(true),2.98);assert.equal(g12DiningPendantZ(true),1.22);
 assert.equal(g12DiningPassageReleased('?g12DiningPassageReview=0'),false);
 assert.equal(LOWER_GF_FURNITURE.find(f=>f.id==='g12_dining')?.rotY,0);
});
test('exact donor envelope, real native blocked step, translated table and all four chair footprints',()=>{
 const tableRaw=rawAsset('dining_table'); assert.equal(createHash('sha256').update(tableRaw).digest('hex'),'39a3f02e829b35ebabbb167151741a436425faba033f88c8dc110ce44902e283');assert.deepEqual(MASTER_ASSET_CATALOG.dining_table.targetDimsM,[1.34,.75,.84]);
 const raw=rawAsset('dining_chair'),j=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)).toString());
 assert.equal(j.nodes[0].name,'Dining_Chair');assert.equal(j.nodes.length,1);assert.equal(j.meshes[0].primitives.length,2);
 const bounds=j.meshes[0].primitives.map((p:any)=>j.accessors[p.attributes.POSITION]);const min=[0,1,2].map(i=>Math.min(...bounds.map((b:any)=>b.min[i]))),max=[0,1,2].map(i=>Math.max(...bounds.map((b:any)=>b.max[i])));const dims=max.map((v,i)=>v-min[i]);const fit=Math.min(...MASTER_ASSET_CATALOG.dining_chair.targetDimsM!.map((v,i)=>v/dims[i]));
 assert.equal(MASTER_ASSET_CATALOG.dining_chair.fitMode,'uniform_box');assert.ok(Math.abs(dims[0]*fit-.4328)<.002);assert.ok(Math.abs(dims[2]*fit-.52)<1e-7);
 const prior:WalkCollisionBox={id:'Dining_Table_1',cx:2.98,cz:1.22,hx:.67,hz:.42,minY:-.7,maxY:.05};
 const moved={...prior,cx:3.6,cz:.8};
 const a:[number,number]=[1.918739642923366,1.208569571725668],dx=.11128158085516324;
 assert.equal(walkMoveBlocked(...a,dx,0,[prior],.34,-.7),true);assert.equal(walkMoveBlocked(...a,dx,0,[moved],.34,-.7),false);
 const chairs=LOWER_GF_CORE_REPLACEMENTS.dining_set.decorProps!.filter(d=>d.assetKey==='dining_chair').map(d=>({id:'actual source chair envelope',cx:moved.cx+d.localOffset[0],cz:moved.cz+d.localOffset[2],hx:dims[0]*fit/2,hz:dims[2]*fit/2,minY:-.7,maxY:-.7+dims[1]*fit}));
 assert.equal(chairs.length,4);
 // Exact prior live critical wall/sofa/fridge/console boxes, not a full live scene claim.
 const walls:WalkCollisionBox[]=[{id:'g12_entry_east_stair-0.00',cx:2.15,cz:3.2249999999999996,hx:1.575,hz:.096,rotY:-Math.PI/2},{id:'party_g12_g11-0.00',cx:4.325,cz:-.4498630499999994,hx:5.314290831687263,hz:.096,rotY:-1.414924124896406}];
 const other:WalkCollisionBox[]=[{id:'Sofa_01',cx:3.653,cz:-1.047,hx:.828630145506085,hz:.34696909317244173,rotY:-1.4149,minY:-.7,maxY:.14},{id:'ClassicConsole_01',cx:1.351,cz:-.55,hx:.22000211602545638,hz:.5760718090650856,minY:-.7,maxY:.00865236606264308},{id:'Fridge_Freezer_2',cx:4.305596995454296,cz:2.4237627356793343,hx:.3447850323050474,hz:.35988044481413306,minY:-.645609,maxY:.931728}];
 for(const group of [moved,...chairs])for(const x of [-1,1])for(const z of [-1,1])for(const b of [...walls,...other])assert.ok(circleBoxPenetration(group.cx+x*group.hx,group.cz+z*group.hz,.02,b)<=0,group.id+' overlaps '+b.id);
 const route:[number,number][]=[a,[2.1,1.2],[2.25,1.2],[2.4,1.2],[2.55,1.35],[2.7,1.5],[2.7,1.65],[2.7,1.8],[2.7,1.95],[2.85,2.1],[3,2.25],[3.15,2.4],[3.15,2.55],[3.3,2.7]];
 for(const seq of [route,route.slice().reverse()])for(let i=1;i<seq.length;i++){const p=seq[i-1],q=seq[i],dx=q[0]-p[0],dz=q[1]-p[1],r=resolveG12WalkClearance(true,'g12_lounge',...p,dx,dz);assert.equal(walkMoveBlocked(...p,dx,dz,walls,r.wallRadius,lowerGfFloorYAt(...p)),false);assert.equal(walkMoveBlocked(...p,dx,dz,[moved,...chairs,...other],r.furnitureRadius,lowerGfFloorYAt(...p)),false);}
});

test('ordinary mounted LowerGF releases only the proven final group; explicit rollback and malformed values fail closed',()=>{
 for(const q of ['', '?space=lowergf', '?space=building', '?space=lowergf&g12KitchenDiningReview=1'])assert.equal(g12KitchenDiningReleased(q),true,q);
 for(const q of ['?space=lowergf&g12KitchenDiningReview=0','?space=lowergf&g12KitchenDiningReview=%31','?space=lowergf&g12KitchenDiningReview=1&g12KitchenDiningReview=1','?space=lowergf&g12KitchenDiningReview=1&g12KitchenDiningReview=0','?space=interior&g12KitchenDiningReview=1','?space=lowergf&%6712KitchenDiningReview=1'])assert.equal(g12KitchenDiningReleased(q),false,q);
 assert.deepEqual(g12DiningPassagePosition('g12_dining',true,g12KitchenDiningReleased('?space=lowergf')),[3.6,-.7,.8]);
 assert.deepEqual(g12DiningPassagePosition('g12_dining',true,g12KitchenDiningReleased('?space=lowergf&g12KitchenDiningReview=0')),[2.98,-.7,1.22]);
 assert.equal(g12DiningPassagePosition('g12_dining',g12DiningPassageReleased('?g12DiningPassageReview=0'),g12KitchenDiningReleased('')),null);
});
