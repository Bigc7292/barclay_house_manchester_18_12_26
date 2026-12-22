# Native replacement readiness guard — isolated main-equivalent candidate

Base db492560a80f46a956ac6672b60e29d32bb9ea05: native component/startup/preflight and related tests byte-identical to 252c451. e8057217d465e0283bbd72a9529979e2c1c518af is a docs-only successor (release note), not a native source change. V3 review already contains an App-level deadline/fallback scheme and exact transfer + steady gate; do NOT copy V3 wholesale or duplicate that architecture. This change isolates a proven lifecycle correction for the live-equivalent code.

## Known deterministic defects (not attribution of measured GPU stalls)

1. guardInitialProject is initialized once from custom. Starting Google Original then selecting Project never displays the startup guard; after one successful project render, projectReady remains true across toggles and the next attachment appears ready prematurely.
2. The resource observer only stored the transfer. If a valid later steady occurred before Observer delivery and the buffered list had not yet exposed the timing, no subsequent callback rechecked the conjunction. A new steady was required even though both required signals occurred.
3. Completion predicate accepted any >131072 decoded bytes other than status 206 and never compared the validated GLB length. A full/partial/error body could be mistaken for a complete model. Rangeless preflight data must not qualify as native transfer.
4. The existing 30s soft status did not automatically escape; a manual recovery button was only shown after 30s. This is not evidence that browser main-thread stalls are caused by the code. The measured 36.95s native steady is legitimate and must not be force-aborted, and an 18s CDP command timeout is not app failure proof.

## Changes and safety

- A fresh custom attachment identity owns loading/slow/ready. Original invalidates that attempt; reselecting creates fresh state. Late ready/slow/failure from an earlier custom request cannot affect the new request.
- Existing manual Show Google original instead button is visible during all project-loading states, including before the soft 30s notice. User choice unmounts only the replacement and its flatteners, preserving the existing Map3D host/camera. No forced context teardown, new UI, new routing, key, retries, extra network request or forced mode switch.
- Preflight returns the exact validated total length from the Content-Range or verified full GLB response; no hardcoded candidate length. Exact decoded body, correct resource URL, same attachment's start and completion times, valid 200/304/opaque status 0 or unavailable status, and subsequent true steady are required. A revalidated 304 is valid only if it reports the entire decoded body. 206/empty/partial/error, earlier/full-preflight entries and older attempts fail. PerformanceResourceTiming.startTime/responseEnd and performance.now() share the same window time origin. Late delivery reconciles and rAF rechecks steady before revealing.
- No new claim that a full transfer and steady proves actual rendered mesh; there is no dedicated Model3DElement render-complete signal. SDK/cache resource timing absent or a genuinely hung provider can still leave the project guarded; person can choose original or existing header Building if the main thread is responsive. A blocked JS event loop cannot service timers or pointer events; this does NOT repair a Chrome/CDP/main-thread/GPU stall. No hard automatic abort, no shader or geometry work.

## Local automated verification

Focused mocked native startup/range tests: 9/9 PASS, including original-to-project reset, old callbacks, out-of-order observer delivery, steady invalidation, exact content length, cache/revalidation 304 and zero-body rejection. Full direct existing test suite: 75/75 PASS with exact locally generated assets and installed dependencies (no network install). Explicit installed typecheck npm run lint -- --types vite/client,google.maps PASS; unchanged tsconfig only lists vite/client, so baseline bare lint reports missing Google namespace. CPU build verification separate. No native Maps, real Google API, browser, GPU, cellular, key, asset, production or deployment change. No claim measured CDP timeout cured; live native visual and lifecycle QA HOLD.

CPU `npm run build` including existing prepare-map generation and Vite bundle PASS (Vite 5.52 s, existing chunk-size warnings). After build all five protected source and dist SHA-256 values matched exact original locks, including native V4 20245304 bytes (a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80).
