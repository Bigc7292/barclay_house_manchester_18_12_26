import {useState} from 'react';
type LocalProofMode='nerf'|'gaussian'|'union'|'phase2'|'fitted';
const proofModes = {
  nerf:{src:'/__g13-local-neural/interactive-nerf.html',label:'Learned NeRF (low-res)'},
  gaussian:{src:'/__g13-local-gaussian/index.html',label:'60k depth splats (untrained)'},
  union:{src:'/__g13-local-gaussian-union/index.html',label:'70,284 depth splats (untrained)'},
  phase2:{src:'/__g13-local-gaussian-phase2/index.html',label:'74,958 targeted depth splats (untrained)'},
  fitted:{src:'/__g13-local-gaussian-fitted/index.html',label:'74,958 fitted RGB + opacity (fixed geometry)'},
} as const;
export function LocalG13NeuralProof({onReturn}:{onReturn:()=>void}){
const [mode,setMode]=useState<LocalProofMode>(()=>typeof window!=='undefined'&&new URLSearchParams(window.location.search).getAll('g13ProofMode').join(',')==='fitted'?'fitted':'nerf');
return <div className="flex h-full w-full flex-col bg-zinc-950" data-g13-neural-proof="local-only" data-proof-mode={mode}>
  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/40 bg-zinc-900 p-3">
    <div><h2 className="font-semibold text-amber-200">Experimental G.13 local proof</h2><p className="text-xs text-zinc-300">Local only. No collision, measurements or final materials. Original mesh remains unchanged.</p></div>
    <div className="flex flex-wrap gap-2" role="group" aria-label="Local visual proof mode">
      {(Object.keys(proofModes) as LocalProofMode[]).map(k=><button key={k} type="button" aria-pressed={mode===k} onClick={()=>setMode(k)} className="rounded border border-zinc-500 px-3 py-2 text-sm aria-pressed:border-amber-300 aria-pressed:bg-amber-900">{proofModes[k].label}</button>)}
      <button type="button" onClick={onReturn} className="rounded border border-teal-400 bg-teal-800 px-4 py-2 font-semibold text-white">Return to mesh Walk</button>
    </div>
  </div>
  <iframe key={mode} src={proofModes[mode].src} title={proofModes[mode].label} className="min-h-0 w-full flex-1 border-0" sandbox="allow-scripts allow-same-origin" />
</div>;
}
