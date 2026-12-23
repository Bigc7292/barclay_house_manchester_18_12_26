/** Additional source-only fidelity study, layered on exact first visual PASS adapter. */
import assert from 'node:assert/strict';
import {fidelityTransform,fitOriginalParts,strictFidelityFetch} from './g13-rights-fidelity-policy.mjs';
export {strictFidelityFetch};
const once=(src,marker,replacement)=>{
 assert.equal(src.split(marker).length,2,'Fidelity 2 source changed: '+marker);
 return src.replace(marker,replacement);
};
export function buildDetailedExistingSlot(THREE,slot,opts,spec,dims) {
 const types={g13_dining_pendant:'dining_pendant',g13_floor_lamp:'floor_lamp',g13_ctable:'coffee_table',g13_tv:'tv_console',g13_ctable_prop_0:'coffee_table_bowl',g13_ctable_prop_1:'coffee_table_bowl_small',g13_ctable_prop_2:'coffee_table_candles',g13_kettle:'kitchen_kettle',g13_toaster:'toaster',g13_espresso:'espresso_machine'};
 const type=types[opts.slotId]; if(!type)return false;
 if(type!==opts.assetKey||spec.anchorMode!==(type==='dining_pendant'?'top_center':'bottom_center'))throw Error('Unexpected fidelity2 slot');
 const [w,h,d]=dims,offset=type==='dining_pendant'?-h:0;
 const oak=0x997143,walnut=0x62442e,black=0x27292b,brass=0xa48750,steel=0x8b8e8d,ivory=0xcdbfa8;
 const add=(name,geo,x,y,z,color,metal=.05,rough=.68,scale=null)=>{
   const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough,side:THREE.DoubleSide}));
   m.name='RightsVariant2_'+name;m.position.set(x,y+offset,z);if(scale)m.scale.set(...scale);
   m.castShadow=true;m.receiveShadow=true;m.userData.captureSource='new original unbranded parametric detail';
   m.updateMatrixWorld(true);geo.computeBoundingBox();const box=geo.boundingBox.clone().applyMatrix4(m.matrixWorld);
   const e=1e-6;if(box.min.x< -w/2-e||box.max.x>w/2+e||box.min.z< -d/2-e||box.max.z>d/2+e||box.min.y<offset-e||box.max.y>offset+h+e)throw Error('Fidelity2 envelope '+opts.slotId+' '+name);
   slot.add(m);if(opts.collidable&&opts.collidableTargets)opts.collidableTargets.push(m);return m;
 };
 const box=(n,x,y,z,ww,hh,dd,c,metal=.05)=>add(n,new THREE.BoxGeometry(ww,hh,dd),x,y,z,c,metal);
 const cyl=(n,x,y,z,rt,rb,hh,c,metal=.05,s=null)=>add(n,new THREE.CylinderGeometry(rt,rb,hh,32),x,y,z,c,metal,.62,s);
 const lathe=(n,x,y,z,pts,c,metal=.05,s=null)=>add(n,new THREE.LatheGeometry(pts.map(([r,v])=>new THREE.Vector2(r,v)),32),x,y,z,c,metal,.58,s);
 const r=Math.min(w,d);
 switch(type){
 case 'dining_pendant':
   // Lamp registration remains the original onLoaded callback; no extra light source.
   cyl('CeilingCanopy',0,h*.97,0,r*.125,r*.14,h*.055,brass,.55);
   cyl('Suspension',0,h*.765,0,r*.012,r*.012,h*.36,black);
   lathe('OpenDomeShade',0,h*.22,0,[[r*.40,0],[r*.41,h*.013],[r*.40,h*.17],[r*.29,h*.31],[r*.095,h*.37],[r*.08,h*.35],[r*.27,h*.30],[r*.38,h*.17],[r*.38,h*.012],[r*.40,0]],ivory,.05);
   cyl('ShadeCap',0,h*.60,0,r*.10,r*.10,h*.045,brass,.55);
   break;
 case 'floor_lamp':
   cyl('WeightedBase',0,h*.025,0,r*.40,r*.43,h*.05,black);
   cyl('SlimStem',0,h*.43,0,r*.023,r*.023,h*.80,brass,.55);
   lathe('OpenLinenShade',0,h*.78,0,[[r*.43,0],[r*.44,h*.008],[r*.31,h*.20],[r*.29,h*.20],[r*.42,h*.012],[r*.43,0]],ivory);
   cyl('ShadeSocket',0,h*.80,0,r*.055,r*.07,h*.06,brass,.55);
   break;
 case 'coffee_table':
   // Elliptical timber top, fluted base, open floor around pedestal.
   cyl('Base',0,h*.034,0,r*.26,r*.28,h*.065,black);
   lathe('TurnedPedestal',0,h*.065,0,[[r*.22,0],[r*.25,h*.04],[r*.16,h*.29],[r*.14,h*.48],[r*.23,h*.80]],walnut);
   lathe('BullnoseTop',0,h*.88,0,[[0,0],[r*.46,0],[r*.485,h*.025],[r*.48,h*.085],[r*.45,h*.12],[0,h*.12]],oak,0,[w/d,1,1]);
   break;
 case 'tv_console':
   // Retain original exact TV+soundbar callbacks and top anchor; no second display.
   box('RecessedCarcass',0,h*.55,-d*.015,w*.95,h*.73,d*.87,walnut);
   box('OakTop',0,h*.978,0,w*.99,h*.044,d*.97,oak);
   for(const x of [-.375,-.125,.125,.375]){
     box('DoorFront',w*x,h*.56,d*.429,w*.245,h*.64,d*.055,oak);
     box('RecessedPull',w*x,h*.75,d*.475,w*.11,h*.018,d*.035,brass,.55);
   }
   for(const x of [-.38,.38])for(const z of [-.26,.26])cyl('TaperedLeg',w*x,h*.10,d*z,r*.035,r*.026,h*.195,black,.4);
   break;
 case 'coffee_table_bowl':case 'coffee_table_bowl_small':
   lathe('TurnedOpenBowl',0,0,0,[[0,0],[r*.24,0],[r*.42,h*.22],[r*.49,h*.94],[r*.46,h],[r*.43,h*.94],[r*.37,h*.29],[r*.20,h*.11],[0,h*.11]],oak);
   break;
 case 'coffee_table_candles':
   for(const x of [-.25,.25]){
     cyl('CandleholderBase',w*x,h*.045,0,r*.22,r*.25,h*.09,brass,.55);
     cyl('CandleholderStem',w*x,h*.28,0,r*.075,r*.075,h*.42,brass,.55);
     cyl('UnlitTaper',w*x,h*.73,0,r*.09,r*.095,h*.50,ivory);
   }
   break;
 case 'kitchen_kettle':
   cyl('KettleBase',0,h*.035,0,r*.39,r*.42,h*.07,black);
   lathe('KettleBody',-w*.06,h*.07,0,[[r*.32,0],[r*.40,h*.13],[r*.37,h*.57],[r*.22,h*.68],[0,h*.70]],steel,.6);
   cyl('Lid',-w*.06,h*.78,0,r*.22,r*.25,h*.035,black);
   box('HandleStem',w*.32,h*.55,0,w*.11,h*.45,d*.13,black);
   box('HandleTop',w*.18,h*.78,0,w*.29,h*.08,d*.13,black);
   box('HandleBottom',w*.19,h*.32,0,w*.26,h*.08,d*.13,black);
   box('PourSpout',-w*.39,h*.62,0,w*.19,h*.13,d*.18,steel,.55);
   break;
 case 'toaster':
   box('BrushedShell',0,h*.49,0,w*.96,h*.86,d*.94,steel,.6);
   for(const z of [-.22,.22])box('BreadSlot',0,h*.935,d*z,w*.69,h*.018,d*.12,black);
   box('Lever',w*.475,h*.67,0,w*.04,h*.12,d*.24,black);
   box('Base',0,h*.035,0,w*.91,h*.07,d*.90,black);
   break;
 case 'espresso_machine':
   box('RearBody',0,h*.49,-d*.25,w*.96,h*.96,d*.44,black);
   box('Head',0,h*.82,d*.12,w*.94,h*.30,d*.68,steel,.6);
   box('DripTray',0,h*.045,d*.19,w*.94,h*.085,d*.60,steel,.5);
   cyl('GroupHead',0,h*.60,d*.18,r*.13,r*.12,h*.10,steel,.5);
   box('Portafilter',w*.23,h*.56,d*.18,w*.42,h*.055,d*.08,black);
   break;
 }
 slot.userData.captureSource='new original detailed procedural fixture/prop; exact existing catalog slot';
 return true;
}
export function fidelity2Transform(code,id){
 let src=fidelityTransform(code,id);if(src===null)return null;
 const p=id.replaceAll('\\','/');
 if(p.endsWith('/src/three/barclayAssetLoader.ts')){
   // Preserve the complete first-pass branch and onLoaded protocol. Only intercept exact additional existing slots.
   return once(src,"  } else {\n  makeBox('Body',",
     "  } else if (("+buildDetailedExistingSlot.toString()+")(THREE,slotGroup,opts,spec,dims)) {\n    // detailed original fixture; same existing callback/slot\n  } else {\n  makeBox('Body',");
 }
 if(p.endsWith('/src/three/buildLowerGfScene.ts')){
   src=once(src,"(furn.id==='g13_sofa'||furn.id==='g13_dining')","(furn.id==='g13_sofa'||furn.id==='g13_dining'||furn.id==='g13_plant')");
   src=once(src,"      if(furn.id==='g13_sofa') {","      if(furn.id==='g13_plant') {\n        ("+fitOriginalParts.toString()+")(THREE,furnGroup,MASTER_ASSET_CATALOG.plant_floor_tall.targetDimsM);\n      }\n      if(furn.id==='g13_sofa') {");
 }
 return src;
}
