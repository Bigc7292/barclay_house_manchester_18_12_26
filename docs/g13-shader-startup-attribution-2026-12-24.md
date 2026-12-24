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
