import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sharedUnitInteractionsRequested,lowerGfSeatUnit,lowerGfKitchenUnit,sofaSlotNames} from './sharedUnitInteractions';
test('shared interaction release defaults, strict override and safe room scoping',()=>{
 for(const q of ['', '?space=lowergf','?unitInteractionsReview=1','?interiorRelease=0&unitInteractionsReview=1']) assert.equal(sharedUnitInteractionsRequested(q),true);
 for(const q of ['?interiorRelease=0', '?unitInteractionsReview=0','?unitInteractionsReview=%31','?unitInteractionsReview=1&unitInteractionsReview=1'])assert.equal(sharedUnitInteractionsRequested(q),false);
 for(const u of ['g13','g12','g11'] as const){
   assert.equal(lowerGfSeatUnit(u+'_lounge',true,true,false,false),u);
   assert.equal(lowerGfSeatUnit(u+'_lounge',false,true,false,false),u==='g13'?'g13':null);
   assert.equal(lowerGfSeatUnit(u+'_lounge',true,false,false,false),null);
   assert.equal(lowerGfSeatUnit(u+'_lounge',true,true,true,false),null);
   assert.equal(lowerGfSeatUnit(u+'_lounge',true,true,false,true),null);
   assert.equal(lowerGfKitchenUnit(u+'_kitchen'),u);
   assert.deepEqual(sofaSlotNames(u),['Furn_'+u+'_sofa','AssetSlot_'+u+'_sofa']);
 }
 assert.equal(lowerGfSeatUnit('lgf_all',true,true,false,false),null);
 assert.equal(lowerGfKitchenUnit('g12_bed1'),null);
});
