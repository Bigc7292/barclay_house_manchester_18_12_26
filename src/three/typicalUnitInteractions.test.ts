import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {createG13FridgeHandle,G13_FRIDGE_OPEN_RAD} from './g13FridgeReview';
import {typicalUnitInteractionsRequested,typicalFridgeSweepBlockers,typicalFridgeWalkBoxes,typicalSeatPlan,typicalSeatJumpPlan,typicalSeatJumpRequested,typicalWalkBoxes} from './typicalUnitInteractions';
import {placementCollisionBox,circleBoxPenetration,walkMoveBlocked} from '../utils/walkCollision';
import {seatSegmentExtraClearance,SEAT_ARC_MIN_EXTRA_CLEARANCE_M} from '../utils/g13Seat';
import {MASTER_ASSET_CATALOG,TWOBED_FURNISHING_PLACEMENTS,type MasterAssetKey} from '../data/furnishingManifest';
import { authoredWardrobeLeaves,availableWardrobeAngle } from './authoredWardrobe';
import { wardrobeSweepClear,setWardrobeAngle } from './g13Wardrobe';
import { OBB } from 'three/examples/jsm/math/OBB.js';
const assetRoot=process.env.TYPICAL_ASSET_ROOT??'public';
(globalThis as any).ProgressEvent??=class {constructor(..._a:unknown[]){}};
async function donor(key:MasterAssetKey,id:string){
 const spec=MASTER_ASSET_CATALOG[key],pl=TWOBED_FURNISHING_PLACEMENTS.find(x=>x.id===id)!;
 const input=path.join(assetRoot,spec.url!.replace(/^\//,'')),bytes=await readFile(input);
 let j:any,source:string|ArrayBuffer;
 const clean=(j:any)=>{for(const m of j.materials??[]){delete m.normalTexture;delete m.occlusionTexture;delete m.emissiveTexture;if(m.pbrMetallicRoughness){delete m.pbrMetallicRoughness.baseColorTexture;delete m.pbrMetallicRoughness.metallicRoughnessTexture;}}delete j.images;delete j.textures;delete j.samplers;};
 if(spec.format==='gltf'){
  j=JSON.parse(bytes.toString());clean(j);
  for(const b of j.buffers)b.uri='data:application/octet-stream;base64,'+(await readFile(path.join(path.dirname(input),b.uri))).toString('base64');
  source=JSON.stringify(j);
 }else{
  const n=bytes.readUInt32LE(12);j=JSON.parse(bytes.subarray(20,20+n).toString());clean(j);
  const data=Buffer.from(JSON.stringify(j)),pad=Buffer.alloc((4-data.length%4)%4,32),chunk=Buffer.alloc(8),head=Buffer.from(bytes.subarray(0,12));
  chunk.writeUInt32LE(data.length+pad.length,0);chunk.writeUInt32LE(0x4e4f534a,4);const binary=bytes.subarray(20+n);
  head.writeUInt32LE(12+8+data.length+pad.length+binary.length,8);const out=Buffer.concat([head,chunk,data,pad,binary]);source=out.buffer.slice(out.byteOffset,out.byteOffset+out.byteLength) as ArrayBuffer;
 }
 const raw=(await new GLTFLoader().parseAsync(source,'')).scene;
 raw.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(raw),s=box.getSize(new THREE.Vector3()),dim=pl.targetDimsOverride??spec.targetDimsM;
 const k=spec.fitMode==='height'?dim[1]/s.y:Math.min(dim[0]/s.x,dim[1]/s.y,dim[2]/s.z);raw.scale.multiplyScalar(k);raw.updateMatrixWorld(true);
 const fitted=new THREE.Box3().setFromObject(raw),c=fitted.getCenter(new THREE.Vector3()),size=fitted.getSize(new THREE.Vector3());raw.position.set(-c.x,-fitted.min.y,-c.z);
 const slot=new THREE.Group();slot.name='AssetSlot_'+id;slot.position.fromArray(pl.position);slot.rotation.y=pl.rotY;slot.add(raw);slot.updateWorldMatrix(true,true);
 return {slot,size,box:placementCollisionBox(id,pl.position,size.toArray(),pl.rotY,1)};
}
test('typical mounted viewer shares release defaults and explicit rollback',()=>{
 for(const q of ['', '?space=interior','?space=interior&unitInteractionsReview=1','?space=lowergf&unitInteractionsReview=1'])assert.equal(typicalUnitInteractionsRequested(q),true);
 for(const q of ['?interiorRelease=0', '?space=interior&unitInteractionsReview=%31','?space=interior&unitInteractionsReview=1&unitInteractionsReview=0','?space=interior&unitInteractionsReview=0'])assert.equal(typicalUnitInteractionsRequested(q),false);
});
test('exact actual typical donor footprints: limited lower 30Â° and freezer75Â°, independent, no layout edits; lower35Â° blocked',async()=>{
 const f=await donor('fridge_freezer','tb_fridge_freezer'),sofa=await donor('sofa_main','tb_sofa'),stools=await Promise.all([donor('bar_stool','tb_bar_stool_0'),donor('bar_stool','tb_bar_stool_1')]);
 const measured=[sofa,...stools];assert.ok(stools.every(s=>s.size.x>.62&&s.size.z>.64));
 const boxes=typicalWalkBoxes().map(o=>measured.find(m=>m.box.id===o.id)?.box??o),h=createG13FridgeHandle(f.slot,()=>{},undefined,{fridge:-Math.PI/6})!;
 assert.ok(h);assert.equal(h.openingAngles.fridge,-Math.PI/6);assert.equal(h.openingAngles.freezer,G13_FRIDGE_OPEN_RAD);
 assert.deepEqual(typicalFridgeSweepBlockers(h,'fridge',boxes),[]);assert.deepEqual(typicalFridgeSweepBlockers(h,'freezer',boxes),[]);
 assert.ok(typicalFridgeSweepBlockers(h,'fridge',boxes,35).includes('tb_bar_stool_1'));
 const finish=()=>{for(let i=0;i<12;i++)h.advance(.05,null);};h.setOpen('fridge',true);assert.ok(typicalFridgeWalkBoxes(h).length);finish();
 assert.equal(h.doors.fridge.rotation.y,-Math.PI/6);assert.equal(h.doors.freezer.rotation.y,0);
 let interiorHits=0;const names=new Map<string,number>();
 for(let x=.4;x<=.8;x+=.1)for(let y=.2;y<=1.1;y+=.1)for(let z=.9;z<=1.5;z+=.2)for(let tx=-.2;tx<=.1;tx+=.1){
  const a=h.body.localToWorld(new THREE.Vector3(x,y,z)),b=h.body.localToWorld(new THREE.Vector3(tx,y,-.5));
  const ray=new THREE.Raycaster(a,b.sub(a).normalize());const name=ray.intersectObject(h.body,true)[0]?.object.name??'none';names.set(name,(names.get(name)??0)+1);if(/Liner|Shelf|Drawer|Crisper|Door bin/i.test(name))interiorHits++;
 }
 console.log('limited door interior sample rays',interiorHits,'targets',Array.from(names));assert.ok(interiorHits>0,'partial door must expose actual inside door bins or cabinet interior');
 h.setOpen('freezer',true);finish();assert.deepEqual(h.open,{fridge:true,freezer:true});assert.equal(h.doors.freezer.rotation.y,G13_FRIDGE_OPEN_RAD);
 h.setOpen('fridge',false);finish();assert.deepEqual(h.open,{fridge:false,freezer:true});assert.equal(h.doors.fridge.rotation.y,0);
 h.setOpen('freezer',false);finish();assert.equal(h.body.visible,false);assert.ok(h.original.every(m=>m.visible));assert.deepEqual(typicalFridgeWalkBoxes(h),[]);
});
test('actual measured sofa donor candidate seat contact and bidirectional guard: far/behind/coffee blocked',async()=>{
 const {slot}=await donor('sofa_main','tb_sofa'),boxes=typicalWalkBoxes();
 const from=[2.18303,1.55,-.90] as const,p=typicalSeatPlan(slot,from,boxes);assert.ok(p,'verified front-corner path');assert.ok(p[0]>2.8&&p[1]===1.18);
 for(const bad of [[.39,1.5,2.14],[3.4,1.55,-.08],[2.20,1.55,.15],[2.18,.8,-.90]] as const)assert.equal(typicalSeatPlan(slot,bad,boxes),null);
 assert.equal(typicalSeatPlan(slot,from,[...boxes,{id:'introduced-obstacle',cx:2.6,cz:-.68,hx:.1,hz:.1}]),null);
});
test('actual wardrobe donor pivots validated, static conservative typical boxes allow or reject independently',async()=>{
 for(const id of ['tb_bed1_wardrobe','tb_bed2_wardrobe']){
  const {slot}=await donor('fitted_wardrobe',id),leaves=authoredWardrobeLeaves(slot,id);assert.ok(leaves);assert.equal(leaves.length,2);
  const boxes=typicalWalkBoxes().filter(b=>b.id!==id).map(b=>{const min=b.minY??0,max=b.maxY??2.5,co=Math.cos(b.rotY??0),si=Math.sin(b.rotY??0);return new OBB(new THREE.Vector3(b.cx,(min+max)/2,b.cz),new THREE.Vector3(b.hx,(max-min)/2,b.hz),new THREE.Matrix3().set(co,0,si,0,1,0,-si,0,co));});
  for(const leaf of leaves){const a=availableWardrobeAngle(leaf,boxes,null);console.log(id,leaf.side,a*180/Math.PI);if(a>0){assert.ok(wardrobeSweepClear(leaf,a,boxes,null));setWardrobeAngle(leaf,a);assert.ok(wardrobeSweepClear(leaf,0,boxes,null));setWardrobeAngle(leaf,0);}assert.equal(leaf.angle,0);assert.ok(leaf.pivot.quaternion.equals(new THREE.Quaternion()));}
 }
});

test('typical jump is strict opt-in and disables with shared feature rollback',()=>{
 assert.equal(typicalSeatJumpRequested('?space=interior&typicalSeatJumpReview=1'),true);
 for(const search of ['', '?typicalSeatJumpReview=0','?typicalSeatJumpReview=%31','?typicalSeatJumpReview=1&typicalSeatJumpReview=1','?typicalSeatJumpReview=1&unitInteractionsReview=0'])assert.equal(typicalSeatJumpRequested(search),false);
});
test('explicit typical sofa Jump & sit: original lounge preset cannot Sit directly; measured donor supports a checked landing, strict contact and escape, blocked rays fail closed',async()=>{
 const sofa=await donor('sofa_main','tb_sofa'),boxes=typicalWalkBoxes().map(b=>b.id==='tb_sofa'?sofa.box:b);
 const start=[.39,1.5,2.14] as const;
 assert.equal(typicalSeatPlan(sofa.slot,start,boxes),null,'ordinary Sit remains strict');
 let checks=0,exitChecks=0;
 const startMs=performance.now(),result=typicalSeatJumpPlan(sofa.slot,start,boxes,()=>{checks++;return true;},(a,b)=>{exitChecks++;return !walkMoveBlocked(a[0],a[2],b[0]-a[0],b[2]-a[2],boxes,.34,0);});
 assert.ok(result,'exact donor and authored obstacle fixture yield a destination');
 assert.deepEqual(typicalSeatPlan(sofa.slot,result.entry,boxes),result.seat);
 assert.ok(boxes.every(b=>circleBoxPenetration(result.entry[0],result.entry[2],.34,b)<=0));
 assert.ok(seatSegmentExtraClearance(result.entry,result.entry,boxes,0)>=SEAT_ARC_MIN_EXTRA_CLEARANCE_M);
 assert.ok(checks>0&&exitChecks>=2);console.log('typical explicit jump fixture',result,'planner ms',performance.now()-startMs,'contact attempts',checks,'escape ray callback count',exitChecks);
 assert.equal(typicalSeatJumpPlan(sofa.slot,start,boxes,()=>false,()=>true),null,'contact ray rejection');
 assert.equal(typicalSeatJumpPlan(sofa.slot,start,boxes,()=>true,()=>false),null,'ordinary exit ray rejection');
 assert.equal(typicalSeatJumpPlan(sofa.slot,[50,1.55,50],boxes,()=>true,()=>true),null);
 assert.equal(typicalSeatJumpPlan(sofa.slot,[.39,.9,2.14],boxes,()=>true,()=>true),null);
 assert.equal(typicalSeatJumpPlan(sofa.slot,start,[...boxes,{id:'blocked-lounge',cx:2.2,cz:-.55,hx:2,hz:2}],()=>true,()=>true),null);
});
