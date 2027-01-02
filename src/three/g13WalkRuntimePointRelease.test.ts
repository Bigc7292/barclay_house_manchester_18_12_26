import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {g13WalkRuntimePointReleased as admit,createG13FreshGalleryEntry,createG13WalkRuntimePointLease as lease} from './g13WalkRuntimePointRelease';
import {resolveLowerGfRendererRelease} from './lowerGfRendererReleasePolicy';
const gpu='ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0)';
const cap={isMobile:false,isSoftwareGl:false,uniformVectors:1024,overview:false,buildAvailable:true,gpuName:gpu,parallelShaderCompile:true,revision:'187'};
const q=(p='g13_lounge')=>'??'.slice(1)+'space=lowergf&unit=g13&preset='+p+'&walk=1&model=project&tod=noon';
const h='https://barclayhousemanchestergf.vercel.app/';
test('canonical direct public and ordinary loopback same scope, no private flags',()=>{
 for(const p of ['g13_lounge','g13_kitchen','g13_bed1','g13_bed2'])for(const url of [h,'http://127.0.0.1:55000/','http://localhost:55000/']){
  assert.equal(admit(url+q(p),q(p),cap,p,true,true,true,false),true);
  assert.equal(admit(url+q(p)+'&g13WalkRuntimePointReview=1',q(p)+'&g13WalkRuntimePointReview=1',cap,p,true,true,true,false),false);
 }
 assert.deepEqual(resolveLowerGfRendererRelease(q(),cap),{runtimePoints:false,unifiedOutput:false,reason:'unverified renderer or initial view'});
 const overview={...cap,overview:true};assert.equal(resolveLowerGfRendererRelease('',overview).runtimePoints,true);
 assert.equal(admit(h+'?space=lowergf',undefined,overview,'g13_lounge',true,true,true,false),false);
});
test('App one-shot fresh trusted bare Building gallery entry, exact preset, no mid-scene promotion',()=>{
 const token=createG13FreshGalleryEntry();assert.equal(token.consume('g13_lounge'),false);
 token.offer(true,true,'','g13','g13_lounge');assert.equal(token.consume('g13_lounge'),true);assert.equal(token.consume('g13_lounge'),false);
 token.offer(true,true,'','g13','g13_lounge');assert.equal(token.consume('g13_bed1'),false);assert.equal(token.consume('g13_lounge'),false);
 for(const [fromBuilding,project,raw,unit,preset] of [[false,true,'','g13','g13_lounge'],[true,false,'','g13','g13_lounge'],[true,true,'?interiorRelease=0','g13','g13_lounge'],[true,true,'','g12','g12_lounge'],[true,true,'','g13','g13_overview']] as const){
  token.offer(fromBuilding,project,raw,unit,preset);assert.equal(token.consume(preset),false);
 }
 token.offer(true,true,'','g13','g13_lounge');token.clear();assert.equal(token.consume('g13_lounge'),false);
 assert.equal(admit(h+'?space=building','',cap,'g13_lounge',true,true,true,true),true);
 assert.equal(admit(h,'',cap,'g13_lounge',true,true,true,false),false);
});
test('raw malformed/rollback/other routes, unsupported hardware, tools and non-noon contexts remain stock',()=>{
 for(const raw of [q()+'&interiorRelease=0',q()+'&lgfRuntimePoints=0',q()+'&lgfUnifiedOutput=0',q()+'&tod=noon',q().replace('tod=noon','tod=%6Eoon'),q().replace('unit=g13','unit=g12'),q().replace('model=project','model=google'),q().replace('tod=noon','tod=night'),q()+'&walls=1',q()+'&sun=12']){
  assert.equal(admit(h+raw,raw,cap,'g13_lounge',true,true,true,false),false);
  assert.equal(admit(h+raw,raw,cap,'g13_lounge',true,true,true,true),false);
 }
 for(const c of [{...cap,isMobile:true},{...cap,isSoftwareGl:true},{...cap,uniformVectors:1023},{...cap,parallelShaderCompile:false},{...cap,gpuName:'SwiftShader'},{...cap,gpuName:'ANGLE NVIDIA D3D11'},{...cap,buildAvailable:false},{...cap,revision:'188'}])assert.equal(admit(h+q(),q(),c,'g13_lounge',true,true,true,false),false);
 for(const [p,walk,project,context] of [['g11_lounge',true,true,true],['g13_overview',true,true,true],['g13_lounge',false,true,true],['g13_lounge',true,false,true],['g13_lounge',true,true,false]] as const)assert.equal(admit(h+q(),q(),cap,p,walk,project,context,false),false);
 assert.equal(admit('http://remote.example/'+q(),q(),cap,'g13_lounge',true,true,true,false),false);
});
test('lease retires permanently on other unit, walk exit, disposal or unproved scene context',()=>{
 for(const args of [['g12_lounge','g13_lounge',true,false,true],['g13_lounge','g11_lounge',true,false,true],['g13_lounge','g13_lounge',false,false,true],['g13_lounge','g13_lounge',true,true,true],['g13_lounge','g13_lounge',true,false,false]] as const){
  let n=0;const a=lease(true,()=>n++);assert.equal(a.admitDraw('g13_lounge','g13_bed1',true,false,true),true);assert.equal(a.admitDraw(args[0],args[1],args[2],args[3],args[4]),false);assert.equal(n,1);assert.equal(a.admitDraw('g13_lounge','g13_bed1',true,false,true),false);assert.equal(n,1);
 }
});
test('source only: gallery callback offers at fresh mount; viewer consumes once and preserves existing overview',()=>{
 const a=readFileSync(new URL('../App.tsx',import.meta.url),'utf8'),v=readFileSync(new URL('../components/ThreeLowerGfViewer.tsx',import.meta.url),'utf8');
 assert.match(a,/g13FreshGalleryEntry.offer\(exterior,custom,rendererReleaseSearch,resolvedUnit,presetKey\)/);
 assert.match(a,/consumeG13FreshGalleryEntry=\{g13FreshGalleryEntry.consume\}/);
 assert.match(v,/const g13FirstScene=!g13SceneAttempted.current/);
 assert.match(v,/const runtimePointsTrial=rendererRelease.runtimePoints\|\|g13WalkPointReview/);
 assert.match(v,/rendererRelease.runtimePoints\|\|g13WalkLease.admitDraw/);
 assert.match(v,/const unifiedOutputTrial=!!runtimePointSession&&rendererRelease.unifiedOutput/);
});
