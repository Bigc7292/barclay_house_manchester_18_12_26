import {useState} from 'react';
type LocalProofMode='nerf'|'gaussian';
export function LocalG13NeuralProof({onReturn}:{onReturn:()=>void}){
const [mode,setMode]=useState<LocalProofMode>('nerf');
return <div className="flex h-full w-full flex-col bg-zinc-950" data-g13-neural-proof="local-only" data-proof-mode={mode}>
  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/40 bg-zinc-900 p-3">
    <div><h2 className="font-semibold text-amber-200">Experimental G.13 local proof</h2><p className="text-xs text-zinc-300">Local only. No collision, measurements or final materials. Original mesh remains unchanged.</p></div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Local visual proof mode">
      <button type="button" aria-pressed={mode==='nerf'} onClick={()=>setMode('nerf')} className="rounded border border-zinc-500 px-3 py-2 text-sm aria-pressed:border-amber-300 aria-pressed:bg-amber-900">Learned NeRF (low-res)</button>
      <button type="button" aria-pressed={mode==='gaussian'} onClick={()=>setMode('gaussian')} className="rounded border border-zinc-500 px-3 py-2 text-sm aria-pressed:border-amber-300 aria-pressed:bg-amber-900">60k depth splats (untrained)</button>
      <button type="button" onClick={onReturn} className="rounded border border-teal-400 bg-teal-800 px-4 py-2 font-semibold text-white">Return to mesh Walk</button>
    </div>
  </div>
  <iframe key={mode} src={mode==='nerf'?"/__g13-local-neural/interactive-nerf.html":"/__g13-local-gaussian/index.html"} title={mode==='nerf'?"Experimental learned G.13 neural view":"Experimental untrained G.13 depth-seeded Gaussian view"} className="min-h-0 w-full flex-1 border-0" sandbox="allow-scripts allow-same-origin" />
</div>;
}
