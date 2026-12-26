# Building first-render WebGL attribution — one intercepted native diagnostic, 26 December 2026 04:04 GST

## Scope / recoverability

This is a separate nonbenchmark diagnostic after the unwrapped cache timing in b6b2af17aa300f6b4ee15aca42374a30a5055c75. Exact same frozen timing-only application build `bd2f81d248e618d1ee728e4a1577d9da1f1039dd`, base `ace481a8b8fcda1e73f7b7fddc8a9c3e4296a7b2`; no app source/asset/default changes, no deployment. Immutable baseline backup unchanged, same rollback `buildingCoreDiskReview=0`. Same 22/22 exact asset URLs and SHA/size locks via ordinary localhost HTTP (45,656,787 bytes), root 200; 27/27 app local HTTP 200; one intentionally blocked external Google Fonts CSS, no external asset access. Pinned headless Chromium 158.0.8127.0, @sparticuz/chromium 158.0.1/playwright-core 1.66.1, exact launcher SHA256 78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121. Same localhost route, 1000×600, secure visible desktop. The use of method interception precludes comparing absolute times to prior unwrapped run as performance delta. No new rendering calls/extra GL API queries were made, no physical hardware/production benchmark, no pixel or native control proof. CDP trace categories still empty; no trace.

One external init script wrapped existing GL methods on their defining prototypes (no double wrap), `Reflect.apply` with unchanged args/return/errors and duration via performance.now. Limit 80,000 observations, overflow 0 across 4,694 calls; 39 methods/prototypes wrapped, 3 absent only on WebGL1 (WebGL2 texStorage2D/instanced methods present). All critical wrapper checks passed. First render window from unchanged app marks exactly 4150.2–7436.3ms, aligned with native Long Task 4150.1 +3286ms; 4432 calls fully within interval, no overlapping method intervals or boundary crossings, 262 calls outside excluded. This is JavaScript wall time in intercepted driver-facing API calls, not actual GPU kernel or compiler time.

## Native first-model render interval breakdown

| WebGL method | Count | Sum ms | Maximum ms |
|---|---:|---:|---:|
| getProgramInfoLog | 43 | 2658.7 | 119.3 |
| texSubImage2D | 62 | 326.1 | 77.2 |
| getShaderInfoLog | 86 | 55.6 | 12.8 |
| getProgramParameter | 129 | 23.1 | 4.1 |
| bufferData | 1415 | 7.8 | 0.2 |
| getActiveUniform | 1743 | 2.0 | 0.1 |
| drawElements | 547 | 0.5 | 0.1 |
| compileShader | 86 | 0.4 | 0.1 |
| generateMipmap | 62 | 0.3 | 0.1 |
| linkProgram | 43 | 0.3 | 0.1 |
| getActiveAttrib | 154 | 0.1 | 0.1 |
| texStorage2D | 62 | 0.1 | 0.1 |
| **Observed API elapsed** | **4432** | **3075.0** | |
| **First render interval** | | **3286.1** | |

getProgramInfoLog alone accounts for 80.91% of this interval; texSubImage2D 9.92%; selected API total 93.58%. Synchronous waiting is observed most heavily at info-log access; not evidence that error logging is unnecessary or that disabling it would speed rendering. Native driver can defer actual work from compile/link until the first synchronous access; no assumption of driver-internal causality, no extra key or status queries, no cache key attribution of 43 program calls. Exact source `src/components/Exterior.tsx` records start immediately before renderer.render and submitted on return; KHR_parallel_shader_compile extension false and compile disabled. Prior upstream Three r187 readiness path reference https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgl/WebGLProgram.js#L3305-L3319: readiness without KHR is not a guarantee of nonblocking first use. Do not merely schedule compile earlier, turn off error checks, prewarm all shaders, arbitrarily shrink texture sizes/shadows or suppress map features.

## Existing cache contract remains valid in sample

17,149,972B verified 856.9ms, lease start857.0; first post-two-RAF7448.4; idle admitted7499.5; quota/hash/owned/put successful; stored7711.4ms. Lease margin3357.5ms at admission. Exact bytes hash true. No cache expiry, no warm test. This second successful observed cold store does not explain earlier separate expiry, and gives no case for extending lease or removing current post-present safeguards.

## Next gated, source-only hypothesis

The high observed info-log cost prioritizes exact program reuse/admission over fetch and cache-retention edits. First enumerate which actual Building shader program keys emerge for the canonical final scene (with exact lighting/shadow/material map/instancing/color-space/renderer/target defines and stock Three r187 source), including first-use order and repeated material IDs that share a key. Existing app caches/programs already deduplicate keys; avoid assuming 43 calls are 43 uniquely optimizable materials. Preserve full diagnostics. A low-risk preflight is external instrumentation that logs *existing* key identifiers/order in a separate diagnostic, bounded, without creating shaders or changing geometry; source proof first. Any isolated candidate needs explicit exact key equivalence and genuine total wall-time improvement, same raw pixel and native controls, not merely relocated shader waiting. No supported candidate or code change from this diagnostic alone.

## Archive and stop

Pretest private archive round-trip SHA256 52c720e32b01e8c11adde6270c0057e05d5ffd6b61fe0d47fcaabc3f826d0c4e; actual private archive round-trip SHA256 66215beedded758d6004b5a014fd98ea6cc1144cfa079611189580cc7cd8dad2; raw report SHA256 0bb6cf160c4b0373eb824b0e05a5fdd9e86c06fc4f56415f1f9acc655db8e640. Original source/archive retained. Browser and in-process HTTP closed on success, no second run, no paid/laptop/public change.
