export type ExteriorLoadMark = (phase:string)=>void;
export const noExteriorLoadMark:ExteriorLoadMark=()=>{};
/** Opt-in QA marks only: no analytics, network calls or production GPU polling. */
export function exteriorLoadProfiler(){
  const enabled=(globalThis as {__bhExteriorQaLoad?:boolean}).__bhExteriorQaLoad===true;
  const mark:ExteriorLoadMark=enabled?(phase)=>performance.mark('bh:exterior:'+phase):noExteriorLoadMark;
  return {enabled,mark};
}
