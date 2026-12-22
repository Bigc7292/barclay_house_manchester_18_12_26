import {canonicalPoster} from '../utils/canonicalRoute';
import type { MapStartupPhase, MapStartupStep } from '../utils/nativeStartup';
import { mapStartupMessage } from '../utils/nativeStartup';

/** A still of the release-candidate standalone model: never pass it off as live Maps. */
export function MapStartupScreen({custom,phase,step,onOpenBuilding,onShowOriginal}:{
  custom:boolean;
  phase:MapStartupPhase;
  step:MapStartupStep;
  onOpenBuilding:()=>void;
  onShowOriginal?:()=>void;
}){
  return (
    <div data-testid="maps-project-startup" data-startup-step={step} className="absolute inset-0 z-10 flex items-center justify-center overflow-y-auto bg-zinc-950 p-3 text-center sm:p-6">
      <div className="flex w-full max-w-2xl flex-col items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 p-3 sm:gap-4 sm:p-5">
        {custom && <figure className="w-full">
          <img data-testid="maps-startup-poster" className="mx-auto block h-auto max-h-[40dvh] w-full rounded-lg object-contain" src={canonicalPoster(location.search)} width={800} height={440} alt="Front elevation of the reconstructed Barclay House project model" fetchPriority="high" decoding="async" />
          <figcaption className="mt-1 text-[11px] text-zinc-400">Project model preview · still image · Noon</figcaption>
        </figure>}
        <div role="status" aria-live="polite" className="text-sm text-zinc-200">
          {mapStartupMessage(phase,step,custom)}
          {phase==='slow'&&<p className="mt-1 text-xs text-zinc-400">If Maps cannot finish, the standalone Building will open automatically.</p>}
          {phase==='loading'&&<p className="mt-1 text-xs text-zinc-400">The interactive city view opens when it is ready.</p>}
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <button type="button" className="rounded-lg bg-amber-400 px-4 py-2 text-sm font-medium text-zinc-950" onClick={onOpenBuilding}>Open Building instead</button>
          {custom&&onShowOriginal&&<button type="button" className="rounded-lg border border-zinc-600 px-3 py-2 text-sm text-zinc-100" onClick={onShowOriginal}>Show Google original instead</button>}
        </div>
      </div>
    </div>
  );
}
