# G.13 startup: source-aligned CPU sampling (2026-12-24)

**Finding:** one early, bounded CPU profile strongly localizes sampled startup time to Three.js first-use shader-program synchronization and reflection. **HOLD:** no causal optimization result, timing comparison, terminal visual qualification or production release.

## Controlled scope

Both attribution attempts served the unchanged built distribution of exact integrated commit `51ab322e4ec618f8b0db65cc73ecf44daac75788`; the entry route was G.13 Lounge / Walk / Professional / Noon with asset-priority review off and no other experimental query flags. Independent fresh headless Chrome launch, viewport 1360 x 850, DPR 1. Source Git blob and distribution SHA checks passed for 144 expected model/texture paths totaling 45,867,610 decoded bytes. No external API, native Maps or paid calls were permitted. One external font request was deliberately blocked. Raw profiles, screenshots and local private paths are not in this repository.

### Initial comprehensive tracing attempt: HOLD

The trace and GPU API wrappers used a bounded main-thread timeline and sampled CPU profiler. First observed main frame draw was 12.346 s, ready plus draw 14.559 s, last sample 105.283 s with last draw 105.244 s. The last complete expected response ended at 99.468 s. 140/144 required resource timings were present; four desk-lamp-related bin/map paths remained, three requests active. No size mismatch, unexpected asset or local error was recorded at the last check. This is not evidence of a desk-lamp defect; the scope ended before settling.

CPU Profiler.stop and trace finalization both exceeded their bounded CDP timeouts (trace buffer 15.9% full), and final page telemetry could not be recovered. No usable timeline or CPU profile was generated. No attribution or overhead measurement can be inferred from this failed attempt. Evidence report SHA-256: `c02773bf85cacd8f58e5b29870f9d51a9b9e54735112f5a57bdd0a969d768704`.

### Successful lightweight early-only sampling

One independent clean browser, CDP CPU Profiler only, 10 ms sampling interval. No GPU/WebGL wrappers or comprehensive trace, and no second comparison arm. Stop requested at 18.013 s wall time and completed at 19.410 s. The raw CPU profile spans 19.337 s / 1,934 samples / 534 nodes. Source-aligned attribution used verified SHA-locked compiled bundles and 20 unique function anchors rather than guessed minified names or unavailable source maps.

- First sampled ready-marker + canvas at page time 6.889 s; this is not a confirmed first GPU draw. Browser first contentful paint was 436 ms, which is not a 3D meaningful frame.
- 103/144 required assets had completed HTTP 200 by the end, with zero pending at the last network sample. Remaining resources had not started/completed in the bounded window. No runtime/local HTTP errors.
- The last responsive page snapshot at 11.686 s showed five long tasks (1,075 / 1,221 / 89 / 3,840 / 220 ms). Several bounded page evaluations timed out, so this is not a complete long-task ledger.
- No all-asset terminal, control, screenshot, GPU duration, mobile, or production acceptance claim.
- Report SHA-256 `7fe6b3fd5d99bb5cfa59aa476de74abc2b76d7e19d4046995656e1b7774b8d15`; CPU profile SHA-256 `a31a320989fce298d82e2933841682c4fab25bf6c26c61945e58bdc850735ad3`; source-aligned summary SHA-256 `86f545460615d86a7e2e2e95bea9a611209626a4bfbac52258e5144b99e2d940`.

## Exact observed stack

The installed Three.js version is 0.187.0. The exact minified bundle `RoomEnvironment-DekHghTx.js`, function `S` at zero-based line 4166, column 291, was matched by source body to `WebGLProgram.js:onFirstUse`. It is called from `getUniforms` (minified bundle line 4173) while setting programs during renderer draw. Its source checks shader and program information logs and link status (when diagnostics enabled), deletes compiled shaders, initializes cached uniform locations and fetches attribute locations.

This exact leaf accounts for 1,613 samples / 17,057.293 ms (88.21% of total sampled time), with caller-stack breakdown:

| Caller stack from the exact leaf | Samples | Sampled time |
| --- | ---: | ---: |
| LowerGF tickFrame regular render | 1,481 | 15,417.276 ms |
| Recursive shadow render | 74 | 1,030.289 ms |
| PMREM fromScene initialization | 58 | 609.728 ms |

The shadow traversal was identified by its compiled function body involving `castShadow`, `onBeforeShadow`, and `renderBufferDirect`; the PMREM chain includes `fromScene`. These are distinct sampled caller-stack groups, not separate hardware timings.

Broader nearest-known shader-program JS integration category accounted for 17,152.937 ms (88.71%), excluding precise leaf breakdown distinction. Other sample buckets included viewer draw/UI synchronization inclusive 737.876 ms, scene/texture construction 178.736 ms, image orchestration 48.178 ms, GLTF parsing 40.873 ms, GLTF load/cache/clone 31.138 ms, normalization 10.218 ms, explicit V8 GC 68.535 ms. These broad buckets are approximate sampled stack durations, not function instrumentation or exclusive CPU metrics.

The dominant exact stack is consistent with synchronous first-use shader-program/driver synchronization, including native waits or reflection. It does **not** establish whether shader compile, link-status query, info logs, or uniform/attribute discovery specifically caused the wait, or distinguish actual GPU execution. The CPU-only profile may still change timing. No matched profiler-off run or full load was attempted.

## Proposed narrow next candidate (not implemented in this evidence commit)

Three r187 exposes `WebGLRenderer.compileAsync(scene,camera)` using `KHR_parallel_shader_compile`, which the runtime documents as avoiding unnecessary first-use stalls where supported. Existing LowerGF initialization calls synchronous `renderer.compile(scene,camera)` immediately before marking ready and requesting the first render. Asynchronously loaded furnishing variants can subsequently introduce additional programs, and shadow depth variants are a separate path.

1. Verify actual extension support at runtime. Existing reports do not establish it. Keep the existing synchronous path exactly when unsupported, absent opt-in, software renderer, or other route.
2. Scope an initial prewarm-only opt-in to G.13 Lounge on local preview. Guard cleanup/disposal, navigation and rejection; preserve the normal renderer resources and visual state. Avoid changing shader diagnostics, material flags, quality, lights, reflections, texture identities or shadows.
3. Measure responsiveness and readiness separately from first meaningful GPU frame / all-144 asset terminal qualification. Require matched screenshot and route/control evidence, actual independent repeat order, and no user-input regression. A loading indicator alone is not a speed win.
4. If the first narrow pilot confirms stalls are still in later furnishing program first-use, investigate bounded material warmup batches with real per-program evidence. Do not drop assets or shadows, compress textures, or broadly rewrite geometry/network scheduling on this early profile alone.

All optimization work remains review-only until separate proof and release authorization.

## Initial shader warmup canary: first hardware pair (2026-12-24)

**Status: supported path verified on the tested hardware; release HOLD.** The initial-compile experiment at exact source/build commit `01bfecdd20120031501d8db5c161a6616ede00d8` (parent `5e10c6ecf10a20d348a5f609bab27327606cc55f`) was exercised on the same built distribution in both arms. No source, model, material or renderer-setting changes between arms. The only route difference was the local exact query `g13ShaderWarmupReview=1` versus `0`; all other experimental flags absent.

### Capability and branch evidence

An independent blank WebGL2 context with desktop antialias and high-performance preference reported a non-software ANGLE Intel Iris Xe D3D11 renderer and `KHR_parallel_shader_compile` available. Probe SHA-256: `78094e2b3ff4b7339d981d22fee7f187e58d9430cd3aa152c9cde84f417e6da0`.

The actual flagged G.13 canvas recorded warmup marker `pending` at 3.321 s and `ready` at 4.032 s (about 711 ms between observed markers). The default arm never had the marker. This establishes the supported runtime path executed and settled, not that all later program variants were precompiled. Unsupported-hardware fallback is source-tested but was not exercised on a physical unsupported device in this pair.

### Scope and measured observations

Independent headless Chrome browser launches for candidate first, then default; same loopback Vite distribution, 1360 x 850, DPR 1, exact G.13 Lounge Walk Professional Noon route. External requests, native Maps and paid calls blocked. Each arm had a 130 s browser hard cap, with no heavy profiler. Verified matching 144 source Git blobs and source/dist SHA-256 values before browser execution. Both terminal gates required 144 complete HTTP 200 asset paths, exact expected decoded sizes, no missing/mismatch/unexpected/pending assets, stable expected room/walk and camera, quiet interval, actual main-framebuffer draw after the final expected resource response and terminal screenshot. Continuous drawing after settlement was not required. No other unit was navigated.

| Metric | Default (flag 0, second) | Warmup (flag 1, first) |
| --- | ---: | ---: |
| First observed main draw | 5.972 s | 4.676 s |
| Ready marker plus draw | 6.481 s | 5.732 s |
| First-ready screenshot completed | 8.489 s | 12.174 s |
| Last required asset response ended | 62.031 s | 32.766 s |
| Stable terminal gate reached | 91.252 s | 48.526 s |
| Terminal screenshot completed | 92.208 s | 49.086 s |
| Required complete HTTP 200 assets | 144/144 | 144/144 |
| Required decoded bytes (terminal exact size gate) | 45,867,610 | 45,867,610 |
| Pending/unexpected/mismatched/incomplete assets | 0 | 0 |

Both arms matched the required per-path decoded byte checks and actual terminal frames. Warmup terminal telemetry also recorded 45,910,810 transfer bytes. Final default telemetry was unavailable because its hard cap closed the browser while the final control was underway; transfer byte totals and long-task totals cannot be compared. Warmup pre-terminal telemetry recorded 14 long tasks, 45,408 ms aggregate duration and 15,601 ms maximum. Neither arm recorded local HTTP failures or page errors; each intentionally blocked one external font request.

### Trusted controls and visual evidence

| Action | Default | Warmup | Qualification |
| --- | ---: | ---: | --- |
| Next viewing point to Kitchen (walk on) | 114.6 ms | 45.6 ms | Both route/draw and screenshot |
| Return to Lounge (walk on) | 183.4 ms | 121.8 ms | Both route/draw and screenshot |
| Exit Walk to G.13 overview | Not qualified | 26,172.5 ms | Warmup observed route/draw, subsequent screenshot timed out; default hard cap before qualified result |

The route/draw measurements are observed trusted-click latencies, not rigorous animation completion or input-to-paint measurements. In particular, a delayed browser evaluation can extend the nominal polling deadline; the slow Exit observation is not a passing responsiveness result. No completed Exit screenshot exists for either arm.

Terminal screenshots share an exact instrumented view matrix (maximum delta 0). Of 1,156,000 pixels, 24,304 (2.10%) have any RGB difference, 1,047 differ by more than 5 in a channel, mean absolute RGB error 0.034/255, maximum channel difference 35. Visual inspection confines differences to the glazing/reflection bands, changed-pixel bounding box (485,265)-(1252,479); no visible furnishing or HUD discrepancy. This is a rendering-parity observation, not a photorealism assessment.

Evidence report SHA-256: `9db815d1a0e43697fc2f63ac95b78a7dd8a655e3797d8836156144fb8b99f114`. No raw screenshots, logs or private paths are included in this record.

### Interpretation

The supported warmup path is genuinely exercised, and this single ordered pair shows earlier initial draw/ready and all-asset settling. However, the first screenshot was **slower** with warmup, the full control gate did not finish, and terminal times depend on OS/driver shader/file caches, scheduling and background contention despite independent browser launches. The earlier priority experiment established how large order effects can be on this device. Neither causal speed gain nor healthy Exit performance is established. Long-task reduction cannot be assessed from missing default telemetry.

Keep the feature exact local opt-in and release HOLD. Before revisiting it, obtain a counterbalanced repeat with incremental telemetry and complete Exit Walk, compare main-thread responsiveness/actual screenshot readiness separately from loader markers, and verify context-loss, cancellation, navigation and asset-mount races on real hardware. G.13 visual approval remains separate. No production deployment or non-G.13 navigation is made or implied.
