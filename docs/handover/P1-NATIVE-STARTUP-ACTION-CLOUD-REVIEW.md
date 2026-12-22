# P1 native startup action — cloud-only source review

Exact source baseline main e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7, current V3. No code or assets changed. The cloud managed Linux environment started, but existing checkout at old abaf3e7, no e0 object or node_modules, repository filesystem read-only and noninteractive Git credential access failed ("could not read Username"). No credentials copied, no laptop access. Hosted connector read exact source; source anchors verified unique. HOLD implementation/testing until authenticated checkout available.

## Narrow proposal
The initial native Guard truthfully waits for exact full asset plus global steady. Users perceive a dead screen while global scene streams/re-renders. Keep native default, guard readiness, existing Original option only after 30s, native camera/geometry exact. Give users a prominent immediately available action to open standalone Building on demand (not a second renderer running in parallel). This is a choice to avoid waiting, NOT a claim that Google native cold-start or GPU frame stalls improve.

- src/components/GoogleMap3DSurroundings.tsx: add optional onOpenBuilding?: () => void to the props interface around line 91, destructure around 785, pass it through Map3DViewport around 1127. Insert the button immediately after the existing startup role=status block around 1052, inside existing guard:
```tsx
{onOpenBuilding && <button type="button" className="mt-3 block w-full rounded border border-zinc-500 px-3 py-2 text-white hover:bg-zinc-800 focus-visible:outline focus-visible:outline-2" onClick={onOpenBuilding}>Open standalone Building now</button>}
```
- src/App.tsx around line 1091: pass onOpenBuilding={() => switchMode('map3d',true)} to existing native map wrapper. Reuse exact existing header action. App route branch at 1064–1092 mutually exclusive, native cleanup NativeBuilding.tsx around line 57 aborts/disconnects/cancels/removes/detaches. Do not change readiness, flatteners, API key, default camera, GLB, CSS outside existing guard, or add preload. Exact e0 source anchors verified; App source blob e39c1009.
- Review deployment guard existing vercel.json disables review/** deployments. Keep all work on isolated review branch, original hashes locked.

## Test gate before a release
1. Mock slow exact native prefix/full/no steady; button visible from guard first rendered frame, no false ready, before 30s truthful status unchanged; 30s existing Original fallback remains, both options visible, actual steady hides guard.
2. Click once uses existing Building route, native component unmounts/aborts, no stale onReady; prove only one renderer/canvas/model request and no overlapping new Maps download. Change map/Building/Original and check share state unchanged. Keyboard and narrow mobile touch action accessible.
3. Full suite, explicit ambient Google types, Vite build, compare protected hashes before/after. Verify actual standalone usable frame and original native default when resumed. No production claim from static/mock tests; no promotion absent measured gate and approval. Native initial render freeze itself remains open.

Documented as a proposal only; no patch committed to runtime, no browser/native map requests, no cloud GPU/spend. Resume from overnight handover commit da9014f2 when laptop reconnects.
