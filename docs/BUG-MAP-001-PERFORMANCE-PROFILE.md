# BUG-MAP-001 — Independent cold-load profile and acceptance gate

**P1 OPEN**: real native Maps startup is slow and the dark guard obscures content while native work progresses. No production/main/branch changes made. Exact current public and stable protected alias tested for lightweight HTML/entry assets only; no new Google tiles or full model downloads in this pass. Native actual saved hardware trace and standalone actual saved browser traces reused because another browser retries failed Win Crashpad before navigation; avoid repeating 518-tile sessions just to re-measure without instrumentation. No credential in this report.

## Actual measured timings (22 Dec, one laptop sample each)

| Stable host / request | HTTP | Time to first byte | Total | Wire response bytes |
|---|---:|---:|---:|---:|
| Public production HTML | 200 | 0.428s | 0.429s | 1,925 |
| Production entry JS | 200 | 0.267s | 0.295s | 107,623 |
| Production entry CSS | 200 | 0.300s | 0.301s | 9,208 |
| Protected stable review HTML | 200 (authorized) | 0.298s | 0.298s | 1,971 |
| Protected review entry JS | 200 | 0.218s | 0.295s | 107,583 |
| Protected review entry CSS | 200 | 0.361s | 0.363s | 9,208 |

Hosts: https://barclayhousemanchestergf.vercel.app/ and https://barclayhousemanchester-review.vercel.app/ with exact explicit Building query for HTML. Authorized Vercel CLI same project for review; no raw credentials, no protection settings change. These are command HTTP timings **excluding browser JS execution and rendering**, not actual FCP. One sample only no network throttle, no phone. Root independently verified stable alias maps to exact full review deployment. Do not infer host startup failure from 30–60s scene delay or compare separate one-run timings as performance improvement. Static delivery was quick on these samples.

## Native Maps P1 saved real current-production trace (hardware Iris Xe, Android emulated)

Local reference `REVIEW_INTERIORS_2026-12-22/qa/LIVE_MAP_DIAG_2026-12-22/diagnosis.json` and `mobile-map-before.png`, owner interior QA. Browser had WebGL2 ANGLE Intel Iris Xe D3D11, not physical handset. Public production native actual:

| Phase | Measured result | Limits |
|---|---|---|
| Range preflight | start 1.929s, end 2.020s, ~91ms; HTTP206 exact 131,072 bytes of 20,245,304 | No duplicate full preflight load; not dominant delay |
| First shell/toolbar observed | At first sampled 7.266s (native Map element present, toolbar visible) | Actual first HTML/render/FCP event not captured; ≤7.266s sample only |
| Full model transfer | HTTP200 content-length 20,245,304 bytes following 206 | Actual full response-end, decode/upload and wire compression timing absent. Do not guess. |
| Google native services | 16 maps.googleapis.com successful, 518 keyhole-pa.googleapis.com successful; no 403/429 or quota error | Tile byte sum and last-tile timestamp absent; successful requests do not prove the full scene ready |
| Dark startup guard | still visible at 7.266,14.371,21.385,32.086s | sampled, not exact continuous visibility |
| Native event | `gmp-steadychange(true)` at 33.2245s | First reported steady event, not proof that user interaction was exercised |
| Guard absent | by sampled 39.098s; still absent at 46.113s | Exact clearing time unknown (between 32.086 and 39.098); steady event at33.2245. No interaction-latency measurement. |

The current production code `GoogleMap3DSurroundings.tsx` guards initial custom Maps with full absolute dark `bg-zinc-950` overlay until projectReady. `nativeStartup.ts` readiness relies on full expected GLB transfer and subsequent native steady. 30s manual Google-original fallback (not a visual progress indicator, no guaranteed hard deadline in released build); this **proves a UI visibility problem**, not a proof of whether GLB download, decode, tile loading, GPU or guard accounts for the full 33s. HTML transport and range preflight are comparatively short. User/Muse observed black screen ~60s on phone; independent actual handset still unavailable. No live native stable-review parity claimed.

## Existing standalone Building real-browser stage samples (separate route; not Maps)

| Metric | Public production Front Noon | Hosted full review Canal Noon |
|---|---:|---:|
| Entry JS resource duration | 126ms | 598ms |
| Entry CSS | 59ms | 337ms |
| Lazy Exterior JS | 52ms | 264ms |
| RoomEnvironment chunk | 90ms | 332ms |
| Core plain GLB encoded bytes/duration | 11,105,128 / 1.462s | 11,105,128 / 3.061s |
| AO bin / json duration | 313 / 805ms | 509 / 568ms |
| Existing side/rear overlay | 159,481 encoded, 199ms | 159,481 encoded, 466ms |
| Six review add-ons | Not loaded | 8.489MB encoded, individual 0.114–0.834s |
| Scene marker | 14.615s | 22.040s |
| marker+2RAF proxy | 14.649s | 22.154s |

Production `current-production-smoke-2026-12-22T14-23-03-357Z/qa-report.json`; protected actual hostname (same root-verified stable deployment) `combined-identity/hosted-combined-identity-2026-12-22T14-39-07-377Z/qa-report.json`. All six add-on downloads succeed, 19,894,550 total wire bytes cold review; Entrance/Front same profile all 10/10 304 header-only (866/563 bytes), zero model retransfer, yet marker 10.409s then 1.916s. That variance indicates runtime/caching/scheduling work or measurement noise remains, not simply raw network. **Resource duration is per request, overlap possible; previous harness did not record request start/end or full decode. Do not sum durations into a waterfall or subtract to estimate decoder cost.** Core uncompressed GLB 17,149,972 bytes, six review GLB files sum 10,786,760B, native model 20,245,304B; asset bytes in locked file are not texture VRAM or actual encoded transfer. FCP/LCP, decode/upload, actual first draw and first input latency not instrumented here; 2RAF is rendering opportunity proxy only.

## Ranked actionable findings / owners

1. **P1 immediate visible experience** (runtime owner `a5663d8` progressive startup): current black guard masks user-visible canvas until full validated native model + steady, even with toolbar available and requests progressing. Replace blank guard with lightweight static informative poster or explicitly labeled Building preview (a photograph/render or separate Building mode is *not* live Google city). Provide accessible actual phase/status and an immediate valid route to Building/original fallback; no invented percentage. Keep 30s slow indication and bounded 60s automatic fallback to actual Building or authorized Google Original, preserve settings. This improves perceived responsiveness and resilience, not necessarily native full-scene speed. Do not reveal old Google model as if the custom model is ready. No key/mask/flatteners changes.
2. **P1 instrument and attribute true native critical path** before asset optimization. Capture performance.now monotonic marks: navigation request/TTFB/document response; DOM ready first-content (`PerformanceObserver paint`) / poster visible; Maps JS start/end; map element available; preflight start/end; model installed; native full GLB transfer start/end/status/decoded and encoded bytes; actual native steady changes; readiness guard clear; 2RAF draw-opportunity; verified first pan/orbit/button input to next visible frame. Count/aggregate tile requests/bytes and last network if permitted; distinguish cross-origin opaque resource timing, don't expose URL query keys. Use CDP Network for wire transfer and actual completion if native ResourceTiming full event missing; no duplicate full GLB downloads for profiling. Native GLTF decode/upload opaque unless platform exposes metrics; label unobservable rather than fabricate. Log cache status, device/renderer/network and exact commit. UI phase labels only from real state changes. Preserve invariant full validation + steady before declaring actual map.
3. **P1 payload/network investigation**: binary candidate 20.245MB native plus Google tiles on cold, 518 successful tile responses. Measure full GLB encoded payload/critical path and warm cache on same session first; if transfer dominates, target verified native core glTF packaging or alpha/mips/texture budgets, scoped reversible derivatives. Do not reintroduce previously collapsed Draco cornice triangles (geometry precision gate) and no speculative texture degradation. Standalone full review is ~19.895MB wire and 10 repeat-304, so cache already works there; do not imply native cache behavior verified. Avoid requesting both native and standalone full payload in parallel for a mere poster; bounded lazy load and loads by user's chosen mode.
4. **P2 runtime investigation** (after measurement): CPU/GPU parse/hash/AO/renderer program warm-up, decode concurrency, main thread long task, 2RAF proxy gap, pointer responsiveness. Prior bounded two-add-on concurrency may help standalone (small n), not evidence for Google native decoder. Don't change all runtime or geometry simultaneously. Keep current lazy component chunks: entry JS/CSS load relatively fast in tested HTTP and actual browser traces, so bundler rewrite lower priority unless new trace reveals blocking execution.
5. **P2 mobile acceptance**: actual production handset cellular still unavailable. Muse reported ~60s black phone. A desktop emulated mobile viewport is not cellular hardware; record actual device/browser/network throttling setting and first meaningful image/actual interactive native/physical gestures only on real evidence. Keep no claims of 60fps phone.

## Acceptance contract for the next progressive startup candidate (not production approval)

- One exact protected candidate commit, all five asset hashes and actual selected model identity unchanged. Compare current saved baseline with **one** authorized native cold session when browser available (no duplicate tile storms), same hardware/profile/device and viewport; warm revisit only if necessary. For actual phone record separate device and carrier. No main merge, deploy or widening Maps protection from this QA.
- From initial navigation immediately visible honest placeholder/status: target ≤2s desktop HTML/app shell/first visible poster under measured local network, otherwise log measured delay and explain; no claim of hard SLA. If poster drawn before actual Maps, label “Preview – loading actual Maps 3D”; never count as native map ready. Show live Building instead only if user chooses or fallback triggers, with clearly labeled mode and preserved settings.
- Simulated deterministic tests: wait <30s, 30s slow manual fallback, at 60s hard fallback (one-time), actual validated transfer + later steady before guard removal, rejection/failed GLB/API error and fallback, late stale callbacks after route/unmount/new attempt must not change newer view, no hidden tile storm. Retry/return mode navigation as allowed; no state loss. On exact app, actual Canvas/native map visual check and interaction proof required, not just a timer unit test. If Google display first does not contain replacement, label original rather than newest.
- Actual loaded candidate: mark model complete, steady, guard clear and first interactive action, confirm correct asset/version marker and full scene vs poster, screenshot at each meaningful phase with no credentials. Warm visit: actual HTTP cache payload; 304/cached model without full duplicate transfer, but confirm native steady rather than assuming cache ensures visual ready. Compare baseline 33.2245s steady and guard absent39.098s with measured candidate; report where time moved without claiming one-run causal proof. Improvement goals: visible feedback within first few seconds even on slow scene, user can act before full native load, 30/60s deadlines work. Backend/native actual readiness target to be set after phase instrumentation identifies bottleneck.
- Native Maps testing blocked if Chrome Crashpad fails before navigation; report BLOCKED for actual post-change native, do not use simulated timer/mock as native end-to-end proof. No Google keys/host referrer/flatteners changes. Protected full-review standalone is a separate model path (native Maps does not include held full-review geometry).
