# Lower GF runtime-point + mirror target warm: isolated candidate

Base c858e457 (runtime-point actual test HOLD). Exact 1280x720 prior actual:
first renderer return 9.015s, draw 3.721s, early controls 0.697–1.914s,
first actual orbit 15.335s including 12.0547s draw, camera count 1→2,
program count 45→71, unchanged three emitting points, loaded source14.
Later draw 97.8ms with two cameras, all 20 source IDs and 12 lamps/3 TV.
That is not a proven single-cause stall nor stock visual parity.

R187 Reflector uses 512x512 HalfFloat/4xMSAA target, virtual camera and
oblique projection. WebGLPrograms selects working color space and no
tone mapping for non-null target, versus main output space and tone
mapping. This gives independent shader key variants even with runtime
point count stable. Renderer.compile can dispatch same material/geometry
on the actual leaf mesh against actual target scene, without drawing.
We compile using format-equivalent 1x1 scratch target, whose size does not
participate in program key, and the existing point mask scope and actual
scene. No changes to real render target, shader math, mirror callbacks,
camera, reflections, shadow resolution, scene nodes, interaction or assets.

Strict raw opt-in lgfRuntimePoints=1&lgfMirrorWarm=1, desktop eligible
overview only, KHR and requestIdleCallback required. At most one job per
idle callback when stationary beyond 180ms, actual first draw completed,
no flight/walk/render active, >4ms budget. 120-job cap, 100ms measured
dispatch/poll stop, 3s per program poll deadline, max 2 pending before
dispatch; bounds are observed after synchronously returning, not a hard
preemption guarantee. Captures exact new/reused program object identity.
Restore target/viewport/scissor/test/shadow autoUpdate; dispose probe
only. Unsupported target stops. No readiness claim from program count.
Coverage representative, not comprehensive: transparent-double-side,
multi-material and non-physical leaves excluded. The first actual mirror
may still hit GPU first-use work or prewarm may never find idle time.
No reflection skipping or deferral added. Turning either flag off restores
previous behavior. No default, no deploy.

CPU checks: 14/14 focused runtime-loop/session/mirror tests, ambient
TypeScript passed, Vite compile production outDir new directory passed.
Exact GPU benchmark pending: new Building→LGF desktop session, first
actual renderer return/capture, early trusted Main/Lamp toggles, warm
dispatch/poll, genuine drag first mirror, all late assets and 12/3 handles;
compare same prior evidence, no parity claim without matched stock.

## Actual combined run — HOLD

Candidate 6dccea7644fcc220479c3b20fae711117b521c7c, stock physical Chrome
Iris Xe D3D11, 1280x720 trusted Building→Lower GF click, exact query
space=lowergf&preset=lgf_all&tod=noon&model=project&lgfRuntimePoints=1&lgfMirrorWarm=1&unit=all&walk=0.
Production-mode local static Vite build with fresh browser. External calls
blocked. One bounded run. No actual map/API charges.

* Initial compile dispatch 1.939s. First returned draw 6.374s wall /1.990s
  renderer, first actual screenshot 10.857s; partial assets. Prior
  runtime-only 9.015s wall/3.721s renderer and 13.549s screenshot.
  Different load timing, not evidence the post-first-draw warm caused
  faster first draw.
* Actual early Main Off 2096ms, Lamp On645ms, Main On1004ms, Lamp Off
  791ms click+label correctly toggled. Prior runtime-only 1914/697/1015/776ms.
* Added deliberate 1800ms stationary window after controls. Idle source
  prewarm reached 49 jobs, only 3 unique new/reflected programs ready
  at last observed warm, zero pending. Dispatch 1.4–11.4ms per observed
  job; no per-job bound hit. 49 representatives did not imply 49
  distinct shader variants. Remaining source was still arriving.
* Genuine orbit first mirror: 9.3563s renderer, 12.401s from drag to
  screenshot, cameras1→2, programs48→71, source14/emitting3 unchanged.
  Prior runtime-only 12.0547s renderer, 15.335s capture, 45→71. Three
  fewer novel programs consistent with warm evidence; timing comparison
  confounded by loading and deliberate idle window. A 9s stall remains
  unacceptable; no claim of solved orbit.
* All 20 point source objects, 12 exact lamp IDs, 3 exact TV IDs observed;
  2 cameras. Last observed renderer duration 100.9ms. Two exterior
  overlay network requests (east-return-overlay.glb, upper-registration-e1-v3.glb)
  aborted on navigation and harness conservatively counted them as errors;
  no shader/GPU/page error. Source/asset gate stopped at pending4/152
  requests. No full settled screenshot, no late interaction or stock
  exact visual proof. Do not imply either exterior cancellation is a
  proven bug: both were in-flight loads from the screen being left.
* Trace SHA256 A1F5C475B8630D3D80D90DFAC746FDF870FAD8141B3AAE0ECD788B2D120178D4.
  Three private actual screenshots preserved (Building, first partial
  dollhouse, orbit). Test browser and dedicated server 5436 stopped.
  No deployment, unchanged public main. Parent chooses future experiments.
