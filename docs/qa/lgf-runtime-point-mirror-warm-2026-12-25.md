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

## CPU shader-key follow-up (no GPU or source edits)

The installed Three.js r187 WebGLPrograms function shows that program
identity depends on shader/defines/custom key, output/tone, map type and
UV channel, physical feature flags, geometry attribute features, lights,
clipping, sidedness and shadow configuration. It does **not** include
material/geometry UUID, color/roughness values, or receiveShadow (uniform
updated in WebGLRenderer). The warm scheduler mistakenly used exact
object identity, including UUID/version and receiveShadow, rather than
program identity. Large runs of walls, flooring and similar materials
consume repeated jobs. It also excludes basic/unlit, grouped multi-material,
transparent double-sided and child-bearing renderables, and late arrivals
remain uncovered until seen.

CPU-only fixture invoked actual installed r187 WebGLPrograms.getParameters
and getProgramCacheKey with matched representative feature groups (not
actual measured source identities). 49 distinct material/geometry identities
produced 3 cache keys; 8 representative distinct classes (TV clearcoat,
glass front/back, basic, normal-only, UV1, packed normal, instanced) increased
57 rows to 11 keys. Tiny target and real 512 target cache keys were identical
for all 57 rows given fixed environment/light/shadow/clipping state.
Main vs target parameter differences were only outputColorSpace and
toneMapping. Reflected camera clone preserves perspective/layers; oblique
projection changes uniforms/frustum, not shader key; shadow autoUpdate
does not select a key. This demonstrates the equivalence condition, not
actual full-app coverage. Actual prior +23 program IDs lack captured keys
and cannot be classified individually retrospectively.

Next bounded investigation: use an isolated trace-only build preserving
the exact 3caf95f runtime point implementation. Capture actual successful
renderBufferDirect program.cacheKey/currentProgram IDs per render target
and source mesh/material/group. Record first new mirror key delta,
shader first-use logs/uniform/attribute GL calls versus texture/buffer/
VAO/draw categories. No extra GL queries or draws. r187 isReady checks
KHR completion only, while lazy onFirstUse builds uniform/attribute tables;
compile alone does not prove a first physical frame. Use unique actual
main shader keys as representative queue only after exact trace coverage,
including grouped and double-sided paths, not another speculative
UUID-ordered prewarm. If full key coverage still stalls, isolate physical
first-use/renderer architecture instead of broad load-delay.

### Private actual program-key trace harness prepared (not executed)

Trace-only Vite build uses exact 3caf95f git-show viewer and runtime
session, verified source SHA256 1dc48811126a289bd41426b1d545b610db77370f8e77d9dd19c5b58b8a8b1032
and 110c8b06e8a22adc05ce56ab42516f0f5df311135e6bf664e2dfe9c9cd061a0c.
Only a private pretransform inserts a localhost strict bhProgramKeyTrace=1
hook after renderer creation; no app source or default edits. All other
tracked source unchanged relative to baseline. Built viewer SHA256
83C8861E52735D4755D7903AA2A57C9F6DB1032116C5226469BD75A2F4BCC443;
trace present, mirror warm absent. Vite compile completed; optional
postbuild asset copy found src/assets absent (original plugin would
no-op), so conditional copy fixed in private reproduction script. Asset
public stage model present. No browser started.

Trace wraps renderer.renderBufferDirect, render, compile, and selected
existing GL methods, forwarding exact original this/args/return. Records
program.cacheKey and id from real materialProperties.currentProgram
after successful direct render; exact mirror target identified via loaded
Reflector.getRenderTarget. First nested mirror captures entry/exit IDs and
new cache keys, material/geometry/group/side/map/feature metadata, per
first/slow direct draw duration and GL timings for shader/texture/buffer/
draw categories. No new GL query, screenshot, draw, shader, geometry, or
resource change. Stops after first mirror and following outer frame, or
85s/600-frame cap; bookkeeping recorded, 180 frame rows / 180 unique
target-class program rows / 72 slow rows / 256000 key characters, explicit
overflow. Raw key strings bounded; no URL or private paths in source-name
metadata. CPU fake renderer test passed nested target exact delta,
material group metadata, two GL calls forwarded and all wrappers restored.
Actual native method configurability and overhead still unverified; trace
timings are instrumentation-inclusive, not comparable performance scores.
No GPU proof yet, no default deployment.

### Actual first-mirror key trace — decisive bottleneck, still HOLD

Exact baseline 3caf95f + private trace-only build; Chrome Iris Xe
D3D11 1280x720, Building→Lower GF, actual first draw 4.150s,
initial capture6.275s, click+label MainOff1195/LampOn917/MainOn612/
LampOff572ms. One actual orbit at entry+9.6s, first mirror return
6,879.5ms within enclosing 6,955.9ms renderer, drag screenshot8,182ms.
Different asset/cache timing from previous run; not a speed A/B.
First nested mirror 511 direct draws / 6,866.3ms total direct calls.

* **26 new WebGLProgram keys, count45→71**; all26 identified exact
  material/geometry/group. The actual first-use shader calls took
  6,725.0ms (97.75% of nested mirror). In particular getProgramInfoLog
  26 calls / **6,694.1ms** (97.30%, max442.5ms). linkProgram26 /0.6ms;
  compileShader52 /0.2ms; getShaderInfoLog52 /15.7ms; getProgramParameter
  78 /10.6ms; 950 active uniform and 950 uniform-location queries
  total3.5ms, 66 attribute/location pairs0.3ms. Buffer/VAO5.3ms,
  draw/clear/blit0.5ms, no traced texture uploads in mirror. This is
  wall time of existing synchronous GL calls, not GPU timer-query time.
  r187 lazy onFirstUse is waiting at program diagnostic query; do not
  disable checks to hide wait. Enclosing parent direct calls59.7ms.
* All26 new reflected program keys had exactly one prior screen key
  among34 observed before mirror. Raw token difference only output
  srgb→srgb-linear and ACES tone4→NoToneMapping0 (one basic key already
  tone0). No missing or ambiguous pair; tone index exactly output+48.
  Fixed target output validation at output+54. Classes: 16 standard,
  6 physical, 3 basic, 1 ShaderMaterial. Lobby oak/plaster, bath tile,
  unmapped/colored/sided materials, wardrobe envelope, upholstered bed
  3 variants, backdrop, canal normal, tangent dining table, nightstand,
  TV clearcoat, vertex-colored coffee table, plant leaves, actual mirror
  shader, instanced leaves, both sides of window glass/street lamp and
  shower glass, transparent basic contact/art. Exact key data preserved
  privately, no source paths or private user metadata in this report.
* Lazy diagnostic is the bottleneck on this pass, not geometry count,
  texture upload or shadow draw. This supports an actual distinct-key
  queue sourced from real screen draws, target-state exact key check,
  same renderer compile one representative, KHR completion polling,
  then normal program.getUniforms() after ready to finish lazy diagnostics.
  No fake readiness or reflection skipping. Unknown/late variants stay
  original rendering path; cannot promise zero stall. JS synchronous GL
  calls cannot be hard-preempted; bounded admission and stop-on-overrun.
* Trace 73 unique target-class keys, all26 new IDs accounted, no overflow,
  all32 native methods patched, recorded bookkeeping351.1ms over
  19.18s (not total instrumentation overhead). Trace stopped after first
  mirror and following outer frame. All20 point sources, 12 lamp/3 TV
  handles, pending0, 180 local requests, zero errors; last settled draw
  50.1ms. No stock visual parity, no Walk/Sit proof. HOLD.
* Private raw trace SHA256
  75BB0586FE05554AB4A3EF8453004F2F1A52A062F270AF00569C7E26935054E7;
  timing log SHA256
  85F423E76DE9113893762A0B71B44C4E1547D2E81826D22EB4590DA72BFF2FBC.
  Test browser/server stopped, no deployment.
