export function LocalG13NeuralProof({onReturn}:{onReturn:()=>void}){
return <div className="flex h-full w-full flex-col bg-zinc-950" data-g13-neural-proof="local-only">
  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/40 bg-zinc-900 p-3">
    <div><h2 className="font-semibold text-amber-200">Experimental low-resolution G.13 neural proof</h2><p className="text-xs text-zinc-300">Local only • learned preview • no collision, measurements or final materials. Original mesh remains unchanged.</p></div>
    <button type="button" onClick={onReturn} className="rounded border border-teal-400 bg-teal-800 px-4 py-2 font-semibold text-white">Return to mesh Walk</button>
  </div>
  <iframe src="/__g13-local-neural/interactive-nerf.html" title="Experimental learned G.13 neural view" className="min-h-0 w-full flex-1 border-0" sandbox="allow-scripts allow-same-origin" />
</div>;
}
