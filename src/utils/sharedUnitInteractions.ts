export type LowerGfInteractionUnit='g13'|'g12'|'g11';
export function sharedUnitInteractionsRequested(search:string) {
  const values=new URLSearchParams(search).getAll('unitInteractionsReview');
  return values.length===1&&values[0]==='1'&&search.replace(/^\?/,'').split('&').includes('unitInteractionsReview=1');
}
export function lowerGfInteractionUnit(preset:string):LowerGfInteractionUnit|null {
  const match=/^(g13|g12|g11)_(?:lounge|kitchen|bed1|bed2|bed|bath|overview)$/.exec(preset);
  return match ? match[1] as LowerGfInteractionUnit : null;
}
export function lowerGfLoungeUnit(preset:string):LowerGfInteractionUnit|null {
  return preset.endsWith('_lounge')?lowerGfInteractionUnit(preset):null;
}
export function lowerGfKitchenUnit(preset:string):LowerGfInteractionUnit|null {
  return preset.endsWith('_kitchen')?lowerGfInteractionUnit(preset):null;
}
export function lowerGfSeatUnit(preset:string,shared:boolean,walking:boolean,measuring:boolean,inspecting:boolean):LowerGfInteractionUnit|null {
  const unit=lowerGfLoungeUnit(preset);
  return walking&&!measuring&&!inspecting&&(unit==='g13'||shared)?unit:null;
}
export const sofaSlotNames=(unit:LowerGfInteractionUnit)=>['Furn_'+unit+'_sofa','AssetSlot_'+unit+'_sofa'] as const;
