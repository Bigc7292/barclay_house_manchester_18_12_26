import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compositeHybridPixel as f} from './hybrid-fallback-contract.mjs';
const mesh=[.25,.5,.75];
const base={mesh,meshClass:'static-opaque-shell',meshDepthM:2,planeId:'bath-north-inward-face',viewIncidenceCos:.75,calibrated:true,fragments:[]};
const frag=(patch={})=>({rgb:[.9,.4,.2],alpha:1,depthM:2,planeId:base.planeId,sourcePlaneVerified:true,normalDistanceM:0,...patch});
const p=(patch)=>f({...base,...patch});
const near=(a,b)=>assert.ok(a.every((v,i)=>Math.abs(v-b[i])<1e-12));
test('no support -> exact mesh; transparent/dynamic/furniture/unknown/background are mesh-only',()=>{
 near(p({}).rgb,mesh);for(const meshClass of ['glass','dynamic','furniture','unknown','background'])near(p({meshClass,fragments:[frag()]}).rgb,mesh);
});
test('unmatched color/depth calibration and grazing incidence -> mesh-only',()=>{
 near(p({calibrated:false,fragments:[frag()]}).rgb,mesh);near(p({viewIncidenceCos:.15,fragments:[frag()]}).rgb,mesh);
});
test('opaque agreeing splat remains exact at full confidence',()=>{
 const x=p({fragments:[frag()]});near(x.rgb,[.9,.4,.2]);assert.equal(x.splatWeight,1);assert.equal(x.meshWeight,0);
});
test('premultiplication correct for alpha .8 and full confidence',()=>{
 const x=p({fragments:[frag({alpha:.8})]});near(x.rgb,[.77,.42,.31]);assert.ok(Math.abs(x.meshWeight-.2)<1e-12);
});
test('low alpha leaves mesh exact; middle confidence continuous and bounded',()=>{
 near(p({fragments:[frag({alpha:.05})]}).rgb,mesh);
 const x=p({fragments:[frag({alpha:.45})]});assert.ok(x.splatWeight>0&&x.splatWeight<.45);assert.ok(Math.abs(x.splatWeight+x.meshWeight-1)<1e-12);
});
test('behind wall, wrong plane or invalid signed normal distance rejected',()=>{
 for(const patch of [{depthM:2.15},{planeId:'other'},{normalDistanceM:.04},{sourcePlaneVerified:false}])near(p({fragments:[frag(patch)]}).rgb,mesh);
});
test('unmatched foreground defaults to mesh rather than hiding occlusion',()=>{
 const x=p({fragments:[frag(),frag({depthM:1,planeId:'proxy'})]});near(x.rgb,mesh);assert.match(x.reason,/foreground/);
});
test('depth ordering and front-to-back transparent weights independent of input order',()=>{
 const front=frag({depthM:1.99,alpha:.6,rgb:[1,0,0]}),back=frag({depthM:2.01,alpha:.5,rgb:[0,1,0]});
 const expected=[.65,.3,.15];near(p({fragments:[back,front]}).rgb,expected);near(p({fragments:[front,back]}).rgb,expected);
});
test('bad fragment channels do not introduce NaN; bad mesh input fails closed',()=>{
 near(p({fragments:[frag({rgb:[NaN,0,0]})]}).rgb,mesh);assert.throws(()=>p({mesh:[NaN,0,0]}));
});
test('no exact plane identity means exact mesh, not a hard-coded screen rectangle',()=>{
 near(p({planeId:null,fragments:[frag()]}).rgb,mesh);
});
