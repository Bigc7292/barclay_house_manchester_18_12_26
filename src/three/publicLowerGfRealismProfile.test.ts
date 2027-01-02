import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {publicLowerGfRealismProfile} from './publicLowerGfRealismProfile';
import {LOWER_GF_PRESETS} from '../data/lowerGfPlan';
import {useLgfSatinCabinet} from './lgfSatinCabinetReview';
import {useWorktopClearcoat} from './lgfWorktopClearcoatReview';
import {LGF_CURTAIN_COHORT} from './lgfCurtainLinenReview';
test('profile all exact owner lanes is entry-route and query independent',()=>{
 const baseline=publicLowerGfRealismProfile(true);
 for(const preset of Object.keys(LOWER_GF_PRESETS)){
  // Entry and later same mounted scene transitions use one object.
  for(const _query of ['', '?preset='+preset, '?lgfCurtainLinenReview=0&g13PlasterReview=1', '?g12CottonQuiltReview=0&g12CottonQuiltReview=1']){
   assert.deepEqual(publicLowerGfRealismProfile(true),baseline);
  }
 }
 assert.deepEqual(baseline.scannedTvWallUnits,['g12','g13']);assert.equal(baseline.g13PlasterReview,false);
 assert.equal(baseline.lgfCurtainLinenReview,true);assert.equal(LGF_CURTAIN_COHORT.length,8);
 for(const owner of ['g11_kitchen_south','g11_kitchen_east','g12_kitchen_south','g12_kitchen_east','g13_kitchen']){
  assert.ok(useLgfSatinCabinet(baseline.lgfSatinCabinetScope,owner));
  assert.ok(useWorktopClearcoat(baseline.lgfWorktopClearcoatScope,owner,false,false));
  assert.equal(useWorktopClearcoat(baseline.lgfWorktopClearcoatScope,owner,true,false),false);
  assert.equal(useWorktopClearcoat(baseline.lgfWorktopClearcoatScope,owner,false,true),false);
 }
 assert.equal(useLgfSatinCabinet(baseline.lgfSatinCabinetScope,'other-unit'),false);
 assert.equal(baseline.lgfWoolRugScope,'all');assert.equal(baseline.lgfSkirtingEdgeScope,'all');
 assert.equal(baseline.g11SofaNormalReview,true);assert.equal(baseline.g12SofaNormalReview,true);
 assert.equal(baseline.g11CottonQuiltReview,true);assert.equal(baseline.g12CottonQuiltReview,true);
});
test('preserves existing original-duvet rollback and does not override G13 bedding',()=>{
 const on=publicLowerGfRealismProfile(true),off=publicLowerGfRealismProfile(false);
 assert.deepEqual({...on,g11CottonQuiltReview:false,g12CottonQuiltReview:false},off);
 assert.equal('g13PaddedBeddingRelease' in on,false);
});
test('only LowerGF viewer consumes this profile once at scene build; preset transition remains separate',()=>{
 const s=readFileSync(new URL('../components/ThreeLowerGfViewer.tsx',import.meta.url),'utf8');
 assert.equal((s.match(/\.\.\.publicLowerGfRealismProfile\(originalDuvetPillowsRelease\)/g)||[]).length,1);
 assert.match(s,/}, \[isMobile, retryNonce,welcomeTvEnabled\]\);/);assert.match(s,/}, \[activePreset, presetNonce\]\);/);
 const b=readFileSync(new URL('buildLowerGfScene.ts',import.meta.url),'utf8');
 assert.match(b,/for\(const unit of scannedTvWallAllowed\)if\(scannedTvWallGroupMatches\(unit,segGroup\)\)/);
 assert.match(b,/completeScannedTvWallBindings\(unit,scannedTvWallBindings\[unit\]\)/);
 assert.match(b,/for\(const binding of bindings\)setScannedTvWallFace\(binding,enabled\?null:material\)/);
});
