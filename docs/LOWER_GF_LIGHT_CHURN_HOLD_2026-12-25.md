# Lower GF light-count churn: opt-in investigation — HOLD (25 Dec 2026)

Base: 06cd18681d6b15a6c1680e12d864466db295bc4f. Review only; **not a release candidate**.
No exterior/basement, geometry, texture, material, shadow setting, point-light count, or default URL changes. No paid maps calls. No other user's tabs were used.

## Reproduction and observed evidence

Separate test-only Windows Chrome instances, 1280×720, ANGLE d3d11 requested (actual GPU adapter not captured), loopback Vite server, external requests blocked. Start Building Front at
`/?space=building&preset=front&tod=noon&model=project`; trusted click Interiors · Lower GF,
then `/?space=lowergf&preset=lgf_all&tod=noon&model=project&unit=all&walk=0`.
Capture first renderer completion, perform trusted mouse drag (630,400→720,438, three steps) and capture screenshot; then trusted Main Light button. Candidate adds only `&lgfLightBatch=1`. Temporary, identical lightweight local renderer trace counted visible point lights, renderer program count, before/after wall duration; instrumented lines removed before commit. No camera, material, or asset quality settings changed for either run. Cold asset delivery chronology differed.

| Observation | Baseline | Opt-in candidate (separate bounded arm) |
|---|---:|---:|
| Entry→first renderer completion | 4.815s | 5.145s |
| First trusted drag + screenshot | 24.604s | 7.824s |
| Requests pending at drag capture | 4 (195 requests observed) | 8 (235 requests observed) |
| Light-count transition and renderer durations | 6→7: 8.828s (32→52 programs); 7→9: 12.029s (61→83); 9→11: 11.404s (88→110) | 6 held while 5 actual lights staged; programs 32→45; individual new-material render up to 2.230s; 11-light render started at 15.921s, not completed before test ended |
| Stable-count render observations | many 22–40ms | many 22–34ms |
| Main Light trusted click | 12s timeout; correct DOM button resolved | 12s timeout; correct DOM button visible/enabled/stable, reached performing click |
| Settled final state, Lamp and chandelier browser parity | HOLD | HOLD |

This directly supports shader/program churn as a cause of multi-second renderer work, in addition to late material work. Baseline and candidate both censored; **not a matched gain**, no confirmed crash, no confirmed final quality or functional improvement. No candidate page-error or local HTTP-error was emitted before cutoff (not an all-assets completion assertion). No public change. Stop rather than rerun. Exact browser final light count and visual parity not verified. The shorter first orbit is an observation only; the fail-open path shifts the stall rather than solving it.

Local screenshots/evidence retained privately on the test computer (not uploaded). SHA256:
- baseline exterior and candidate exterior PNG (byte-identical): A8CBA4FD95060B35EDDC55FA73AB4EC2C065103E8CFA26CED91BD00A79032629
- baseline orbit PNG: 431FC7277FE727979F1072A8BD0E18F04B30B52854B60A08A7BA6DC00B173C41
- candidate orbit PNG: 630AFD1FB89405650D1694BFDC60F8251AC42F88AFE51ED630D855AAF0232A5B
- baseline trace: 61CA7AAF4CA36DF92C85ED47280826A1B01551D22585385C99D73E02CB22C1E0
- candidate trace: ACC0CE2D63BD6C8A4F087CE2A4EED8C613CC9C4D4E971423C59E20202712A987

## Candidate and controls

`lgfLightBatch=1` only opts into initial all-floor Noon orbit with no custom solar hour. Batch stages only the same original zero-intensity async TV bounce, bedside and floor-lamp PointLight objects; no synthetic lights. Track actual parent and nested child terminal jobs including G13 media prototype/donor fallback. Original visibility restores atomically when jobs settle. It fails open on actual user Main Light/Lamp/TV action, other preset, Walk or changed time, unexpected nonzero intensity or 15s timeout. No edits to chandelier circuit or G12 wall sconce. Direct user action before settle still acts on exact source handles; actual browser parity not verified. A no-op path for absent flag leaves default behavior unchanged.

`node --import tsx --test src/three/lowerGfLightBatch.test.ts src/three/mainLightCircuit.test.ts`: 3/3 pass (nested parent/child completion + exact original visibility and light-properties, fail-open before early Main/Lamp + late arrival, existing chandelier circuit). `npm run lint` reports existing Google namespace/type environment errors in unrelated Maps code due shared installation; no candidate-file diagnostic. `git diff --check` passes. Both local browser instances/server were shut down; no production deployment.

## Next technical decision

Do not ship this flag. A genuine next candidate must prevent first-use expensive light-count shader variants at the render boundary (or move costly rendering away from UI), preserve authored lights/shadows and test actual final frame, lighting and interaction state. Earlier fixed placeholders and staged full-scene compilation have already timed out; no repeat without a new measured mechanism. Recover via unchanged base/main, or ignore this review-only branch.

### Source-backed architecture selection (read-only follow-up)

Prior exact-slot trial 376bbbf6dccbaff8548a11c26174097e4aa5d4a2 used 20 visible tracked point lights from scene startup, Iris Xe ANGLE D3D11, 11.156s procedural ready and 25s CDP evaluation timeout while polling post-Walk settle. No final 177-slot quiet gate, final image or controls; late in-memory trace was lost on fatal. The prior fixed topology did not establish elimination of expensive renders. See its archive af015c217a97a2afc91dbc78e879b11778df065c. Staged-clone/precompile safety report 41c349bd00c6d5567056487714d3b7095bdbb094 also held: deferring asset publication changes which actual interactive handles are available to an early user action; Reflector nested passes have distinct target tone/color-space variants; texture initialization can still block.

Installed Three r187 WebGLRenderer.js:1519 starts compileAsync by synchronously invoking compile(scene,camera,targetScene), then resolves only after material current programs report readiness. KHR_parallel_shader_compile enables nonblocking completion-status polling via WebGLProgram.js:960, but does not guarantee the initial dispatch is cheap. Normal rendering additionally exercises shadow/depth/Reflector/texture-upload paths. A fresh isolated experiment could combine stable exact-count original light slots (refresh catalog-derived IDs from current base, including synchronous G12 sconce and hidden pendants) with actual renderer extension detection, exact pass-specific material fingerprints, and incremental asynchronous precompile without publishing unready assets or forcing a compile at click. Record initial synchronous dispatch, async completion and first real draw separately. Do not try again blindly: if dispatch or real draw stalls despite fixed count, or asset/control/visual parity fails, reject.

A worker rendering architecture has stronger bounded evidence for main-thread UI responsiveness than main-thread compilation alone: earlier isolated canonical G13 fixed-camera imports rendered byte-identical images in worker and main, but frame submission still took seconds and it did not cover full project interactions. Prefer a separate staged worker integration: transfer OffscreenCanvas once; retain DOM and input collection on main; use numbered serializable intent messages and distinguish accepted input from fully rendered frame acknowledgements; keep canonical scene/collision/asset/material/shadow state in worker. Capability check and exact existing default renderer fallback. No fake ready state. Measure UI queue/long tasks separately from actual worker render completion. Retain all model/detail settings and assess final matched screenshots at exact camera, light state and viewport.

Fresh runtime task required for either path: actual Building Front→Lower GF all-floor route, first meaningful frame and trusted orbit; user Main Light/Lamp while assets load, chandelier and final authored light IDs/transforms/intensity/visibility/shadow flags, exact final screenshot, no missing assets, Walk/Sit regressions and no timeouts. This task intentionally ended after one censored baseline and one censored candidate rather than spend additional GPU time.
