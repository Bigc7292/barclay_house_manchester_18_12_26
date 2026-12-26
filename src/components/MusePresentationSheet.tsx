import {useState} from 'react';
import type {PresentationSheet} from '../data/musePresentationPlans';
export function MusePresentationSheet({sheet,label}:{sheet:PresentationSheet|null;label:string}){
 const [unavailable,setUnavailable]=useState(false);
 if(!sheet||unavailable)return <section aria-label={label+' presentation plan'} className="rounded border border-zinc-700 bg-zinc-900/70 p-5 text-sm text-zinc-200" data-presentation-sheet-unavailable><h3 className="font-semibold text-white">Presentation plan not available yet</h3><p className="mt-2">A matching, approved furnished plan will appear here when it is verified.</p></section>;
 return <figure data-muse-presentation-sheet={sheet.id} className="min-w-0 rounded border border-zinc-700 bg-[#f7f5ee] p-2 sm:p-3">
  <img src={sheet.src} width={sheet.width} height={sheet.height} onError={()=>setUnavailable(true)} alt={label+' original coloured furnished 2D presentation sheet'} className="block h-auto w-full" />
  <figcaption className="pt-2 text-xs text-[#435448]">Approximate marketing conversion, not an architect or measured as-built drawing. Printed A3 at 100% for stated scale; on-screen scale varies.</figcaption>
  <a className="mt-2 inline-flex min-h-[44px] items-center text-sm font-semibold text-[#435448] underline" href={sheet.src} target="_blank" rel="noreferrer">Open original-size presentation sheet</a>
 </figure>;
}
