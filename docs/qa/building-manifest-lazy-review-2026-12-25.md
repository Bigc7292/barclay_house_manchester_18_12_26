# Route-selective Building manifest loading review — 2026-12-25

Base e6b871ef8764b8693dc65da97a9763496c525783, verified remote rollback branch `backup/pre-building-manifest-2026-12-25`. Independent of cache HOLD branch, native Maps and Dollhouse changes. No production change.

## Deterministic cold startup reduction

Previous Exterior always statically bundled the 256,370 B base/rollback canonical JSON manifest even on ordinary default west route, which separately downloads the 275,695 B west review JSON and never uses the base. Both source files remain exactly unchanged. Replace eager base import with a route-selective starting promise: ordinary west loads only west, explicit west=0/malformed/fallback loads only base, canonicalOriginal loads neither. Start chosen import in parallel at the existing transfer point. Existing actual consumer waits for promise and unchanged validation/masks, existing fallback/abort behavior retained; a rejected west import is never silently treated as base. If review becomes requested later, base import fallback uses same prior package. No new model, textures, geometry, lighting, quality, route selection, decoded retention, credential, header or user controls changes. Front and single left bay and approved side/rear palette untouched.

Exact compiled Vite8.4.4 comparison, same e6b871e dependencies/source and generated GLBs (candidate delta only selector):
| Chunk | Baseline bytes | Candidate bytes | Delta |
| --- | ---: | ---: | ---: |
| Exterior JS | 178,030 | 94,503 | -83,527 (-46.9%) |
| Exterior JS node zlib gzip default | 63,467 | 34,752 | -28,715 |
| West manifest chunk | 90,443 | 90,443 | identical SHA dd5f82bc0161071b8da38e69b8b0b9731253d72d6ba7b4d83a0ec38fbfa797fb |
| New rollback-only base chunk | embedded | 83,833 | dynamic import only |
| Initial index JS | 379,562 | 379,562 | size identical |
| Index CSS | 56,324 | 56,324 | identical SHA 6d846366e5debcd79ca45c77d75988f08f4dae0ceb7cd57d29adc1f9895e0f08 |

Vite printed Exterior gzip65.72kB→35.07kB (same Vite report method); node zlib raw gzip separately above. Actual compiled static imports in both: nativeReplacement, RoomEnvironment and index. In candidate, base and west manifest exist as two function-local dynamic imports; neither static preload dependency. Default west combined Exterior+west payload 268,473→184,946 B. Explicit base rollback totals ~178,336 B instead of 178,030 B (306B extra JS plus one deferred request), started concurrently with core; no broad speed claim. The App shell and native Maps initial route don't import Exterior until selected as before. This is a known cold Building JS transfer/parse reduction, not a measured total startup win.

Baseline and candidate separately compiled; temporary nonignored output dirs caused Tailwind content scan in one preparatory build (CSS+~310B), so both original outputs preserved outside worktree, actual candidate rebuilt ordinary ignored dist: CSS hash and exact length matched above. Canonical/AO/overlay/west GF wall/west GF glass/native approved palette GLBs byte-identical across baseline and corrected candidate dist, checked exact SHA. The canonical uncompressed source remains bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4, 17,149,972B. No prior performance candidate or stale source-lock changed.

## Validation & actual browser gate

22 focused unit/regression tests pass, including exact selector branch call counts (default/prior/malformed/duplicate/retry/canonicalOriginal), exact original JSON modules, rejection no silent other import, verified source protected 473 palette, KHR and AO, west GF rollback. Ambient TypeScript passed, candidate corrected Vite build passed, generated/core files exactly unchanged. Source diff only Exterior manifest loading and helper/test; Python optional browser harness syntax validated.

**HOLD actual browser QA**: scripts/qa/building-manifest-browser.py compares two fixed compiled dist directories, actual scene-ready and first-model-post-two-RAF markers, resource timing confirms ordinary candidate does NOT request new base manifest, fixed front/orbit screenshots, Playwright trusted orbit, isolated warm/cold contexts, optional explicit prior rollback comparison. Chrome host resolver blocks all external DNS, no Playwright routing (which would disable browser cache), no Google API. GPU slot reserved to root's other tasks; no browser started on this branch. Measure actual cold/cold and warm/warm matched pair/reversed order where feasible; preserve failure and evidence. Do not claim actual frame speed or promote without visual/route/release gate.

## Actual compiled browser A/B — verified route-selective download reduction

One matched pair completed on connected Windows Chrome/Playwright 1280×720 DPR1, actual `data-scene-ready=true` and `bh-exterior:building:first-model-post-two-raf` after real renderer submission (not GPU fence). Two fixed local server origins with Vercel-observed max-age=0 and conditional ETag; no external DNS/Google calls. Baseline before, candidate after; cold context then warm revisit; explicit prior westCornerReview=0 in separate context. Actual no-page/no-shader errors, expected west/canonical/side palette473 ready and prior rollback no west/side palette dataset. Fixed initial Front and actual +155px trusted mouse orbit; **six matched 921,600-pixel image pairs all exactly identical** (difference bbox null): default cold/warm Front and orbit, explicit prior cold Front and orbit.

| Side/route | Actual +2RAF ms | JS response bodies B | JS transfer B | JS resources | Model transfer B |
| --- | ---: | ---: | ---: | ---: | ---: |
| Before default cold | 11470.7 | 1,358,748 | 1,360,848 | 7 | 32,640,411 |
| After default cold | 6096.0 | 1,275,221 | 1,277,321 | 7 | 32,640,411 |
| Before default warm | 5650.1 | 0 | 2,100 | 7 | 17,155,072 |
| After default warm | 5387.8 | 0 | 2,100 | 7 | 17,155,072 |
| Before prior cold | 3765.8 | 1,262,458 | 1,263,958 | 5 | 23,788,831 |
| After prior cold | 3846.0 | 1,262,764 | 1,264,564 | 6 | 23,788,831 |

**Actual deterministic normal cold JS transfer/body reduction 83,527 B** confirms built chunk savings. Candidate ordinary route loaded west manifest and did not load base; explicit prior route loaded base and not west; no model body/transfer regression. Warm JS revalidated, no body transferred both; warm core 17,150,272B transfer unchanged (separate disk cache experiment). First-render durations shown honestly: order and prior GPU shader state are confounders, so 11.471→6.096s is NOT a measured causal gain, warm difference minor, prior +80ms not causal. **GO for deterministic unused JS removal and actual pixel/route parity**, not full app speed fix. Local controlled loopback not Vercel/cellular/mobile; no regression evidence from screenshots. Browser closed; twelve private screenshots and report retained and not public.

## Integrated release candidate on current main

Cherry-picked exact selector implementation ac096f0e237cc39e265c9a26acf8fdbf64504629 and actual QA documentation 16f12f7a5e45d8abc30f430df92a3f45d7214219 cleanly onto ce011f956ea75a4bcf352360fb00c895344375cc (native cache/startup opt-ins already present). Verified `backup/pre-building-manifest-integrated-2026-12-25` exact ce011f9. Implementation files byte-identical to tested source; diff from main only Exterior selector, selector helper/test, browser harness and this doc. No raw disk or HTTP cache experimental integration, no Maps or interior modifications. Main ancestry fast-forward. **40 focused tests PASS** including all relevant exterior, protected front/palette, verified core/AO, west GF, native accepted palette, original/native rollback, native cache alias and early-probe guards. Ambient TypeScript and integrated production Vite build PASS. Exterior94.50kB; west90.44kB and separate base83.83kB chunks preserved. The local actual visual/transport proof above was on exact selector source on immediately previous base; subsequent main delta was only native opt-ins and related docs/tests, and integrated regression revalidates these without claiming a new browser test. Release deterministic selective manifest bytes reduction only. Root handles exact production deployment and alias verify.

