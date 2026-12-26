// Exact catalogue IDs from the furnished presentation pack. Existing live model
// IDs are deliberately independent: no inferred category/floor assignment.
const source = {
 bronze:{directory:'bronze-studio',prefix:'Bronze-Studio',labels:['1','2','3']},
 silver:{directory:'silver-studio',prefix:'Silver-Studio',labels:['1','2','3','4']},
 'silver-premium':{directory:'silver-premium-studio',prefix:'Silver-Premium-Studio',labels:['1','2','3']},
 gold:{directory:'gold-studio',prefix:'Gold-Studio',labels:['1','2','3','5']},
 'gold-plus':{directory:'gold-plus-studio',prefix:'Gold-Plus-Studio',labels:['2','3','4']},
 diamond:{directory:'diamond-studio',prefix:'Diamond-Studio',labels:['1','2']},
 emperor:{directory:'emperor-studio',prefix:'Emperor-Studio',labels:['1']},
 'one-bedroom':{directory:'one-bedroom',prefix:'1-Bed-Apt',labels:['1-1','2','3','4','5','6','7','9']},
 'two-bedroom':{directory:'two-bedroom',prefix:'2-Bed-Apt',labels:['1','2']}
} as const;
export type MuseCategory=keyof typeof source;
export type ModelPresentationId='all'|'g11'|'g12'|'g13'|'apt_02';
export interface PresentationSheet {
  id:string; label:string; src:string; width:2480; height:1754;
}
// An owner-approved visual concept does not establish underlying third-party
// rights or prove exact unit correspondence. No public release is enabled.
// The private review uses local dev only; a production deployment must never
// render these assets before the separate rights and model identity gates.
export const MUSE_PUBLIC_RIGHTS_CLEARED=false;
export function isLocalMuseReview(dev:boolean,enabled:boolean,hostname:string):boolean{
  return dev&&enabled&&['localhost','127.0.0.1','[::1]'].includes(hostname);
}
export function privateMuseReviewEnabled(){
  return typeof window!=='undefined'&&isLocalMuseReview(Boolean(import.meta.env?.DEV),import.meta.env?.VITE_MUSE_PLAN_PRIVATE_PREVIEW==='1',window.location.hostname);
}
export function museCatalogueSource(category:MuseCategory,index:number){
  const group=source[category];const label=group?.labels[index];
  if(label===undefined)return null;
  const name=category==='emperor'?group.prefix:group.prefix+'_'+label;
  return {sourceLayout:label,file:group.directory+'/'+name+'_coloured-2d.png',sourceId:group.directory+'/'+name};
}
export function museCatalogueSheet(category:MuseCategory,index:number,privateReview=privateMuseReviewEnabled()):PresentationSheet|null{
  const item=museCatalogueSource(category,index);
  if(!item||!(MUSE_PUBLIC_RIGHTS_CLEARED||privateReview))return null;
  return {id:item.sourceId,label:'Layout '+item.sourceLayout,src:'/muse-presentation-plans/'+item.file,width:2480,height:1754};
}
export function museModelSheet(_id:ModelPresentationId):PresentationSheet|null{
  // G13/G12 candidate matches are not certified; G11/Emperor category
  // conflict and standalone model divergence require dedicated sheets.
  // Combined Lower GF also absent from the supplied pack.
  return null;
}
