# Building core cache — native independent timing, 26 December 2026 04:00 GST

## Result and boundaries

One real local Chromium run of the frozen timing-only build `bd2f81d248e618d1ee728e4a1577d9da1f1039dd` (base `ace481a8b8fcda1e73f7b7fddc8a9c3e4296a7b2`): cache cold miss **stored successfully** with original 10s pending lease; prior cold expiry remains separate evidence, not reproduced or explained definitively. No application source changes, no warm reload, no raw pixel / native controls acceptance, no paired benchmark, no production claim. Only private external observation harness changed; new isolated documentation branch. Immutable prior backup `backup/pre-cache-timing-diagnostic-ace481a-2026-12-26`, original explicit rollback `buildingCoreDiskReview=0`. Do not alter retention, eligibility or rendering quality based on this sample.

Exact restoration: 22 asset SHA and size locks matched, 45,656,787 B same-process HTTP 200, root HTML 200; frozen JS/CSS build manifest checked. Chromium 158.0.8127.0, package @sparticuz/chromium 158.0.1 and playwright-core 1.66.1, exact launcher SHA256 78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121. Headless managed-cloud desktop 1000×600, visible secure origin, navigator.deviceMemory=8, non-coarse; no physical laptop measurement. Route `/?space=building&preset=front&tod=noon&exteriorPerf=1&buildingCoreDiskTrace=1`. No GL interception; CDP returned zero tracing categories and no trace collected; User Timing independent. CDP network supplemental. Expected intentionally blocked external Google Fonts CSS caused one console resource error, not a failed local asset. All 27 post-preflight local requests 200 (verified in report), sceneReady true, external/west/west upper/review speed/entrance jamb+granite/side-rear/twin oriel dataset fields ready. This is not visual parity or production network coverage.

## Chronological native marks (ms, navigation time origin)

| Mark | ms |
|---|---:|
| mount / renderer-created / setup-ready |401.5 / 473.7 / 638.8|
| model-load-start / cache read start |661.8 / 664.5|
| read-end miss / network start |700.4 / 700.6|
| 17,149,972 bytes network-verified / lease start |925.3 / 925.4|
| exact assets-ready |3150.0|
| compile capability extension false, disabled |3422.6|
| first-model-render-start |3423.7|
| after-first-draw pending=true / render submitted |7532.3 / 7532.4|
| post-draw RAF one / two |7535.5 / 7554.7|
| idle requested / presented proxy after two RAF |7554.8 / 7554.9|
| idle admitted, original lease still active |7555.5|
| quota start / end |7555.6 / 7557.4|
| exact hash start / end, exact=true |7557.5 / 7578.3|
| owner start / end |7578.4 / 7579.7|
| writing / put-start |7592.1|
| put-end stored=true / terminal stored |7673.8|

Cold plain.glb actual CDP response 200, fromDiskCache=false, fromServiceWorker=false, fromPrefetchCache=false; encodedDataLength 17,150,159 including non-body bytes. CDN is not involved, no warm hit demonstrated. Original lease pending duration to idle admission = 6630.1ms, 3369.9ms before its nominal expiry. After-first-draw→idle only 23.2ms, quota 1.8ms, hash 20.8ms, owner check 1.3ms, put 81.7ms, admitted→stored 118.3ms. No expiry or postpresent admission problem here. Previous 11.145s presentation expired cache, but previous lease creation was not instrumented; cannot infer exact lost margin or prescribe a longer lease.

## Attributed bottleneck and bounded next action

Longest native Long Task starts 3423.6ms, duration 4109ms; aligns almost exactly with synchronous renderer.render() interval 3423.7→7532.4ms (4108.7ms), 54.4% of 7554.9ms first-present proxy. Largest RAF gap 4166.5ms. The exact source `src/components/Exterior.tsx` lines around 196–221 sets first-model-render-start immediately before renderer.render and calls coreDisk.afterFirstDraw immediately on return. No await or async work within that interval; source + independent marks distinguish render-entry block from cache postpresent admission. Does **not** isolate compiler/link/driver or GPU raster cause, since GL was deliberately not intercepted and tracing unavailable. The prior exact source path `KHR_parallel_shader_compile` capability false means enabling compileAsync blindly is not a fix.

Hold all cache admission changes: actual lease has >3.3s margin; shortening postpresent steps could save at most observed 23.2ms even if all removed and would admit before actual presentation, defeating current contract. A longer lease risks unnecessary 17MB byte retention, especially on earlier fan-out path. Keep existing source behavior. Next exclusive slot, separate nonbenchmark local diagnostic only: collect bounded per-WebGL-method elapsed aggregates in render start→submitted interval (compileShader, linkProgram, getProgramInfoLog/Parameter, texture/buffer upload and draw calls; wrap each defining prototype once, no extra GL calls, caps/sampling overflow recorded), with independent unwrapped observer retained as control. This is diagnostic, not a performance A/B. If first-use driver wait dominates, target a separately isolated exact material/program preparation proof (same shader keys, same camera/lights/shadow/render target/texture identities and no layout changes), not quality reduction. If no KHR capability, any prep that moves a blocking compile earlier is not a first-present improvement absent measured lower wall time; reject. Require native cold/warm same device and build, screenshots / controls, no worse long tasks and cache hit verified before release. No action to speed candidate `ad9f54f` on this evidence alone.

## Recovery

Exact V2 external harness pretest archived privately, round-trip SHA256 f43df09580a689a265c2065566b2f056c8f17b4731e10f7ae39d6639e18d56e6; actual native raw report + driver log + harness ZIP round-trip SHA256 08cdd4dc827d7ccb5c298d8ae0ca7814747c60ce702e56e9f7852581720b2ed9. Exact report SHA256 b38a1305884b539eb8b68182223a0827518dcf0e83db32f689c0d6fcb736008d. Existing source build and original asset archives preserved. No paid compute, no user laptop, no public change, no additional browser run this cycle.
