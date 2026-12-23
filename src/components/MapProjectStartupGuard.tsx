interface MapProjectStartupGuardProps {
  slowStart: boolean;
  onOpenBuilding?: () => void;
  onShowOriginal: () => void;
}

// Keep readiness and the slow-start timer in the native viewport. This
// component only exposes user-directed alternatives; it starts no renderer.
export function MapProjectStartupGuard({slowStart,onOpenBuilding,onShowOriginal}: MapProjectStartupGuardProps) {
  return (
    <div data-testid="maps-project-startup" className="absolute inset-0 z-10 flex items-center justify-center bg-zinc-950 p-5 text-center">
      <div className="max-w-sm border border-zinc-800 bg-zinc-900 px-5 py-4 text-sm text-zinc-200">
        <p role="status" aria-live="polite">
          {slowStart ? 'Barclay House is taking longer to load.' : 'Loading Barclay House in Maps 3D…'}
        </p>
        {onOpenBuilding && <button type="button"
          className="mt-3 block min-h-11 w-full rounded border border-zinc-500 px-3 py-2 text-white hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2"
          onClick={onOpenBuilding}>Open standalone Building now</button>}
        {slowStart && <button type="button" className="mt-3 text-amber-300 underline"
          onClick={onShowOriginal}>Show Google original instead</button>}
      </div>
    </div>
  );
}
