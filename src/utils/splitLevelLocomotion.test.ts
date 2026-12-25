import test from 'node:test';
import assert from 'node:assert/strict';
import {createSplitLevelNavigator,validateSplitLevelConfig,SPLIT_WALK,type SplitLevelConfig,type SplitObstacleSet,type SplitAdvance} from './splitLevelLocomotion';
import {segmentCollisionBox} from './walkCollision';

const empty:SplitObstacleSet={walls:[],guards:[],furniture:[]};
const config:SplitLevelConfig={qualification:'illustrative-unmeasured',sourceEvidence:'Synthetic unit fixture; non-as-built step heights.',bands:[
 {id:'u',level:'upper',boundsXZ:[0,0,2,1],floorY:0},
 {id:'u-side',level:'upper',boundsXZ:[1.4,1,2,1.48],floorY:0},
 {id:'s1',level:'step1',boundsXZ:[0,1,1.4,1.24],floorY:-.175},
 {id:'s2',level:'step2',boundsXZ:[0,1.24,1.4,1.48],floorY:-.35},
 {id:'l',level:'lower',boundsXZ:[0,1.48,2,2.8],floorY:-.525}
],portals:[
 {id:'p1',levels:['upper','step1'],axis:'z',at:1,span:[0,1.4]},
 {id:'p2',levels:['step1','step2'],axis:'z',at:1.24,span:[0,1.4]},
 {id:'p3',levels:['step2','lower'],axis:'z',at:1.48,span:[0,1.4]}
]};
test('valid contract with immutable radii; planar code not altered',()=>{assert.deepEqual(validateSplitLevelConfig(config),[]);assert.equal(SPLIT_WALK.wallRadius,.36);assert.equal(SPLIT_WALK.furnitureRadius,.34);assert.equal(SPLIT_WALK.eyeM,1.55);assert.equal(SPLIT_WALK.maxInputSpeedMps,2.2);});
test('descend and ascend only through all three approved transitions, eye interpolates and settles',()=>{
 const nav=createSplitLevelNavigator(config,[.7,.65],'upper',empty);const transitions:string[]=[];let last=nav.pose(),max=0;
 function advance(z:number){const n=nav.advance([0,z],.05);assert.equal(n.blocked,null);assert.ok(n.acceptedDistanceM<=.11000001);assert.ok(Math.abs(n.pose.eyeY-last.eyeY)<=.14+1e-9);max=Math.max(max,Math.abs(n.pose.eyeY-(n.pose.floorY+1.55)));last=n.pose;transitions.push(...n.transitions.map(t=>t.portalId));}
 for(let i=0;i<13;i++)advance(1);assert.equal(nav.pose().level,'lower');assert.deepEqual(transitions,['p1','p2','p3']);assert.ok(max>0,'vertical smoothing observed rather than snap');
 for(let i=0;i<4;i++)nav.advance([0,0],.05);assert.ok(Math.abs(nav.pose().eyeY-(1.55-.525))<1e-8);
 for(let i=0;i<13;i++)advance(-1);assert.equal(nav.pose().level,'upper');assert.deepEqual(transitions,['p1','p2','p3','p3','p2','p1']);assert.ok(Math.abs(nav.pose().z-.65)<1e-7);
});
test('reject direct upper to lower edge, no teleport across floor drop',()=>{
 const nav=createSplitLevelNavigator(config,[1.72,.82],'upper',empty);let n:SplitAdvance|undefined;for(let i=0;i<12;i++)n=nav.advance([0,1],.05);assert.equal(n!.blocked,'unsafe-edge');assert.equal(nav.pose().level,'upper');assert.ok(nav.pose().z<=1.48+1e-7);
});
test('reject side of stair portal when body does not fit',()=>{const nav=createSplitLevelNavigator(config,[.2,.74],'upper',empty);let n:SplitAdvance|undefined;for(let i=0;i<4;i++)n=nav.advance([0,1],.05);assert.equal(n!.blocked,'unsafe-edge');assert.equal(nav.pose().level,'upper');});
test('unsupported tiny same-level gap cannot be skipped even if smaller than substep',()=>{
 const c:SplitLevelConfig={qualification:'illustrative-unmeasured',sourceEvidence:'test gap',bands:[{id:'a',level:'upper',boundsXZ:[0,0,1,1],floorY:0},{id:'b',level:'upper',boundsXZ:[0,1.003,1,2],floorY:0}],portals:[]};const n=createSplitLevelNavigator(c,[.5,.999],'upper',empty);assert.equal(n.advance([0,1],.02).blocked,'unsupported-floor');assert.ok(n.pose().z<1.001);
});
test('guard and dynamic door/action boxes veto movement with native radii',()=>{
 const nav=createSplitLevelNavigator(config,[.7,.55],'upper',empty);
 const g={...empty,guards:[segmentCollisionBox('guard',0,1,1.4,1,.06)]};const out=nav.advance([0,1],.05,g);assert.equal(out.blocked,'wall-or-guard');assert.ok(nav.pose().z<.62);
 const dynamic={...empty,dynamic:[segmentCollisionBox('open-door',0,.99,1.4,.99,.04)]};const r=nav.advance([0,1],.05,dynamic);assert.equal(r.blocked,'furniture-or-action');
});
test('reject invalid spawn, invalid inputs, huge frame cannot teleport',()=>{
 assert.throws(()=>createSplitLevelNavigator(config,[3,3],'upper',empty));
 assert.throws(()=>createSplitLevelNavigator(config,[.7,.5],'lower',empty));
 const nav=createSplitLevelNavigator(config,[.7,.5],'upper',empty);
 assert.equal(nav.advance([NaN,1],.05).blocked,'invalid-input');assert.equal(nav.advance([1,1],-1).blocked,'invalid-input');
 const out=nav.advance([0,999],10);assert.ok(out.acceptedDistanceM<=.11000001);assert.ok(out.pose.z<.611);
});
test('require actual mesh callback when declared; mesh veto preserves stance and support state',()=>{
 const nav=createSplitLevelNavigator({...config,requireMeshSweep:true},[.7,.7],'upper',empty);assert.equal(nav.advance([0,1],.05).blocked,'mesh-sweep-required');
 const p=nav.pose();assert.equal(nav.advance([0,1],.05,empty,()=>true).blocked,'mesh-blocked');assert.deepEqual(nav.pose(),p);
 const saw:string[]=[];for(let i=0;i<5;i++)nav.advance([0,1],.05,empty,x=>{if(x.fromLevel!==x.toLevel){saw.push(x.fromLevel+'>'+x.toLevel);assert.ok(Math.abs(x.fromFloorY-x.toFloorY)<=SPLIT_WALK.maxRiseM);}return false});assert.deepEqual(saw,['upper>step1','step1>step2']);
});
test('config fails closed on excessive riser, overlapping height bands, missing clearance, fake portal and bad evidence',()=>{
 const c=structuredClone(config);c.portals=[{id:'jump',levels:['upper','lower'],axis:'z',at:1.48,span:[1.4,2]}];assert.ok(validateSplitLevelConfig(c).length);
 const overlap=structuredClone(config);overlap.bands[2].boundsXZ=[0,.98,1.4,1.24];assert.ok(validateSplitLevelConfig(overlap).length);
 const fake=structuredClone(config);fake.portals[0].at=.9;assert.ok(validateSplitLevelConfig(fake).length);
 const narrow=structuredClone(config);narrow.portals[0].span=[0,.5];assert.ok(validateSplitLevelConfig(narrow).length);
 assert.ok(validateSplitLevelConfig({...config,sourceEvidence:''}).length);
});

test('static collision cannot vanish from a caller live list; mesh callback is coalesced and fail-closed',()=>{const fixed={...empty,walls:[segmentCollisionBox('source-wall',0,1,1.4,1,.06)]};const n=createSplitLevelNavigator(config,[.7,.55],'upper',fixed);assert.equal(n.advance([0,1],.05,empty).blocked,'wall-or-guard');const a=createSplitLevelNavigator({...config,requireMeshSweep:true},[.7,.5],'upper',empty);let calls=0;a.advance([0,1],.05,empty,()=>{calls++;return false});assert.equal(calls,1);const before=a.pose();assert.equal(a.advance([0,1],.05,empty,()=>{throw Error('mesh unavailable')}).blocked,'mesh-blocked');assert.deepEqual(a.pose(),before);});
