import type { AssetLoadPriorityToken } from './g13AssetPriorityReview';

export type ApartmentWalkEntry = {space:'lowergf';unit:'g13'|'g12'|'g11';preset:string}|{space:'interior';preset:string};
export interface ApartmentAdmissionScope { entry:ApartmentWalkEntry; active:()=>boolean }

const lowerPresets:Record<string,readonly string[]>={g13:['lounge','kitchen','bed1','bed2','bath'],g12:['lounge','kitchen','bed1','bed2','bath'],g11:['lounge','kitchen','bed','bath']};
const typicalPresets:Record<string,string>={i_living:'Living & Dining Room',i_kitchen:'Kitchen',i_bed1:'Bedroom 1 (Principal)',i_bed2:'Bedroom 2',i_bath:'Bathroom',i_hall:'Entrance Hall',i_store:'Storage & Services'};

/** Local, explicit, direct Walk review. Strict literal query scope: no Building,
 * Maps, all-floor Dollhouse, overview, duplicate/encoded flags, or hosted entry. */
export function readApartmentAdmissionEntry(href:string):ApartmentWalkEntry|null {
 try{
  const u=new URL(href);
  if(u.protocol!=='http:'||!['127.0.0.1','localhost'].includes(u.hostname)||u.pathname!=='/'||u.username||u.password||u.hash)return null;
  const raw=u.search.slice(1).split('&');
  const space=u.searchParams.get('space'),preset=u.searchParams.get('preset'),unit=u.searchParams.get('unit'),tod=u.searchParams.get('tod'),mode=u.searchParams.get('mode');
  const expected=['apartmentAssetAdmissionReview=1','model=project','walk=1',`tod=${tod}`,`space=${space}`,`preset=${preset}`];
  if(!['morning','noon','golden','night'].includes(tod??''))return null;
  if(mode==='pro')expected.push('mode=pro');else if(mode!==null)return null;
  let entry:ApartmentWalkEntry;
  if(space==='lowergf'&&(unit==='g13'||unit==='g12'||unit==='g11')&&preset&&lowerPresets[unit].includes(preset.slice(unit.length+1))&&preset.startsWith(unit+'_')){
   expected.push(`unit=${unit}`);entry={space,unit,preset};
  }else if(space==='interior'&&preset&&Object.hasOwn(typicalPresets,preset)&&unit===null){entry={space,preset};}
  else return null;
  if(raw.length!==expected.length||!expected.every(part=>raw.filter(r=>r===part).length===1))return null;
  return entry;
 }catch{return null;}
}
export function sameApartmentAdmissionEntry(entry:ApartmentWalkEntry,href:string){
 const found=readApartmentAdmissionEntry(href);
 return !!found&&found.space===entry.space&&found.preset===entry.preset&&(entry.space!=='lowergf'||found.space==='lowergf'&&found.unit===entry.unit);
}

// Some important non-collidable parents carry the TV, bedside lamp, or actual
// room appliance callback. Promote their authenticated source keys, never props
// by proximity guessing, and retain every optional prop in the queue.
const coreAndInteractiveKeys=new Set(['sofa_main','coffee_table','tv_console','tv_display','dining_table','dining_chair','bedside_nightstand','bedside_lamp','floor_lamp','dining_pendant','double_bed','fitted_wardrobe','fridge_freezer','kitchen_range_cooker','cooker_hood','kitchen_washing_machine','dishwasher_integrated','kitchen_microwave','study_desk','study_chair','bathtub','vanity_basin','toilet_wc','shower_enclosure']);

function isSelectedRoom(entry:ApartmentWalkEntry,room:string){
 if(entry.space==='interior')return typicalPresets[entry.preset]===room;
 const u=entry.unit,g=`G.${u.slice(1)}`,suffix=entry.preset.slice(u.length+1);
 switch(suffix){
  case 'lounge':return room===`${u}_living`||room===`${g} Lounge`||room===`${g} Dining`;
  case 'kitchen':return room===`${g} Kitchen`;
  case 'bed1':return room===`${u}_bed1`||room===`${g} Bedroom 1`;
  case 'bed2':return room===`${u}_bed2`||room===`${g} Bedroom 2`;
  case 'bed':return room===`${u}_bed`||room===`${g} Bedroom`;
  case 'bath':return room===`${u}_bath`||room===`${g} Bathroom`;
  default:return false;
 }
}

/** Every model slot (including background slots) participates in the initial
 * admission batch; all waiting jobs revert to original FIFO when scope ends. */
export function apartmentFurnishingPriority(scope:ApartmentAdmissionScope|undefined,slotId:string,roomLabel:string,assetKey:string,collidable?:boolean):AssetLoadPriorityToken|undefined{
 if(!scope)return undefined;
 const {entry,active}=scope;
 const sameUnit=entry.space==='interior'?slotId.startsWith('tb_'):slotId.startsWith(entry.unit+'_');
 const inRoom=sameUnit&&isSelectedRoom(entry,roomLabel);
 const level=inRoom?(collidable||coreAndInteractiveKeys.has(assetKey)?3:2):sameUnit&&entry.space==='lowergf'?1:0;
 return {level,active,deferAdmission:active};
}
