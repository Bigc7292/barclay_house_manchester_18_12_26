# Recast Navigation JS offline evaluation — limited QA use only

Official sources: [Recast JS repository](https://github.com/isaac-mason/recast-navigation-js), [configuration](https://recast-navigation-js-docs.isaacmason.com/types/index.RecastConfig.html), [query API](https://recast-navigation-js-docs.isaacmason.com/classes/index.NavMeshQuery.html). Pinned official NPM `@recast-navigation/core`, `generators`, `wasm` all 0.44.0, installed with scripts disabled. Package manifests verify MIT. Node 24.24.0, 2.3 MB installed packages, offline processor only. No browser, GPU, product dependencies, runtime navigation changes or deployment.

Private recovery archive SHA256 c8a941bcee94830b99fcfc9cfc13f5e26fcb3c6cdf1fc49b26823d9c269802d2 independently materialized from Library with same digest; 22 checked files including npm lock/license/manifests, exact source collision configs, prior actual native ledgers, original collision helper, synthetic test script and results, initial failure script. Existing native source9 and separately supported illustrative table variant unchanged and previously verified separately. No source geometry/private plan coordinates or assets in Git.

## Method and failure handling
Project original circle-vs-oriented-box and swept collision functions are the authoritative postcheck. Recast receives existing perimeter triangulation and native active wall/furniture collision boxes as synthetic height prisms; no geometry reconstruction, no stair climb, no off-mesh edges. Recast single-radius proposal uses conservative .36m for both walls and furniture; actual postcheck retains original .36 wall and .34 furniture and existing height filters. Voxel widths .05m and .02m, vertical cell .02m, radius ceil(.36/cs), walkable height ceil(1.72/.02), climb0, slope0.5 degrees, region sizes0, max edge12, contour simplifies0.5 voxels. First experimental configuration detailSampleDist=0/detailSampleMaxError=0 produced WASM memory access out of bounds in buildPolyMeshDetail; preserved failed code, not a native collision finding. Retried documented detail sampling defaults6/1, all builds completed, no radius/geometry relaxation.

Each path must reach exact requested start/end (reject snap >50mm, absent nearest poly, partial endpoint), remain at floor level and within actual perimeter, pass endpoint and <=15mm sampled native circle-box safety, plus original bidirectional native swept OBB checks. No inferred physical traversal. Existing actual robot's recorded physical route endpoints used as comparison, not an artificially easier chosen goal. Known prior actual region-route legs are tested consecutively. Synthetic fixtures explicitly encode independent expected geometric feasibility.

## Actual results, two builds each
| Case | 50mm voxel | 20mm voxel |
|---|---|---|
| Open 0.60m gap (expected BLOCK) | BLOCK partial | BLOCK partial |
| Open 0.76m gap (expected PASS) | HOLD partial (false negative) | PASS native postcheck |
| Open 1.0m gap (expected PASS) | PASS | PASS |
| Closed 1.0m gap (expected BLOCK) | BLOCK partial | BLOCK partial |
| Exact source9 eight previously actual-pass legs | 5/8 accepted | 4/8 accepted |
| Optional table variant four previously actual-pass legs | 1/4 accepted | 2/4 accepted |

5cm rejects original spawn→entry snap, storage, bath; 2cm same rejects plus kitchen route rejected by native collision. Variant 5cm rejects kitchen start snap, living and seat nearest polygon absent; 2cm rejects kitchen start snap, accepts living and actual seat approach, but return rejected by native collision. Some false negatives reflect conservative uniform proposal radius and voxel quantization; not new geometry defects. Raw Recast success did not mean native safety: 2cm source kitchen proposed path penetrated bath-wall OBB by 1.485mm; 2cm variant return penetrated counter OBB by .920mm. Both rejected; zero accepted false positives among tested blocked cases. Partial path was returned for closed/blocked synthetic gap; rejecting incomplete goal is mandatory.

All repeated navmesh exported byte digests identical. Repeated *decision and accepted path* signatures identical; one 5cm variant failed nearest-poly raw payload varied isPointOverPoly on failure, and point could be stale. Discard point/isPointOverPoly whenever success false or polyRef zero; don't rely on full failed-output payload determinism. Build times on this Node/WASM machine ~3–67ms, route-query groups ~0.1–36ms; not app/visitor performance or whole-route completion. No browser retest, no photoreal result.

## Decision
Optional offline suggestion/triage tool only, not a replacement for source-bound native grid, original collision checks or actual robot. Native known-good routes often rejected by Recast; raw suggestions can penetrate exact barriers; no near-goal snap/teleport or weakening body radius. Use finer grid for narrow passages and retain exact postvalidation in either direction. Treat route absence as inconclusive when actual native reachability is proven or pending; require true trusted physical walkthrough for release. No runtime dependency, QA-only isolated review. Rollback: no app modified; simply do not run this trial.
