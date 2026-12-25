# Lower GF exact light-count slots + initial KHR preflight — isolated review, runtime pending

Base 06cd18681d6b15a6c1680e12d864466db295bc4f. No production, exterior, basement, model, geometry, texture, material or shadow-quality edits. No paid requests. Default URL remains unchanged. Opt-in `lgfKhrCompile=1` only on initial desktop all-floor orbit and only with actual renderer KHR_parallel_shader_compile. Duplicate or malformed flag, mobile/software GL and room/Walk starts use the existing path.

## Capability checked, before model work

Separate test-only Chrome loaded about:blank, created a 1×1 WebGL2 canvas, queried the actual extension and renderer, explicitly lost that context and closed browser. ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x00009A49) Direct3D11 vs_5_0 ps_5_0, D3D11); WebGL2 true, KHR_parallel_shader_compile true, transferControlToOffscreen true. No scene/GPU-heavy tests yet. This does not imply bounded compiler dispatch or faster actual frames.

## Exact authored slots (not an invented lighting design)

15 IDs derived from current placement manifest:
- G13: TV, three bedside lamps, floor lamp, dining pendant.
- G12: TV, two bedside lamps, existing synchronous wall sconce retaining the floor-lamp ID, dining pendant.
- G11: TV, bedside lamp, floor lamp, dining pendant.

Stable render topology uses one shadowless reservation per **existing authored** dynamic point-light slot; proxies emit zero until the exact logical object is bound. Original logical light remains under its original parent and keeps local transform, intensity, color, radius/distance, decay, visibility, interactive handle and existing Main/Lamp/TV semantics; the logical mask is disabled to avoid double emitting. Render proxy matches actual world position and all radiometric parameters, emitting zero when logically invisible or under hidden ceiling. Original ambient, static points, directional/rectangle lights and actual shadow paths remain untouched. This means 15 exact dynamic render slots, no duplicate emitting light. Hidden pendant slots stay structurally present but emit zero while dollhouse ceiling is hidden. Unknown, duplicate, shadow-casting, bad-layer, detached or nonfinite light causes reservation abort/restore original masks, never a second emitting source; failed/unloaded existing slots remain zero. Current G12 wall sconce explicitly binds and tests use the actual sconce factory.

## Initial compile gate

After scene setup, only opt-in eligible path replaces existing initial synchronous compile with one compileAsync after two RAFs, actual same initial dollhouse ceiling visibility, exact light topology. Existing loading overlay remains truthful, external UI still works and interaction state is not replayed or discarded; scene-ready becomes true only after first actual renderer.render returns. User controls do not request compile. Resize GL calls deferred during polling; cleanup/context loss abort gate and suppress stale callbacks. One 8s deadline, no second compile. A timeout/rejection uses one ordinary frame; any slow/failed render remains HOLD, not success. Synchronous dispatch is measured separately from polling: performance entries lgf-khr-dispatch, lgf-khr-poll, lgf-khr-first-render and dev-only concise start/outcome/over-budget logs. There is no JavaScript cancellation mechanism for synchronous compile, and the >200ms dispatch marker is an experiment gate, not a magical interruption.

Installed Three r187 WebGLRenderer.compileAsync calls compile synchronously before KHR completion polling; it cannot guarantee main-thread responsiveness and does not cover all Reflector nested variants, normal/shadow/depth/texture upload. Current opt-in has **no claim** of eliminating late asset stalls. First-light batching candidate e8e4bc5 failed trusted Main Light click 12s, prior fixed-only 376bbbf failed post-Walk settle (25s); this experiment avoids extra on-click compile and measures how much initial preparation actually costs rather than repeating prior claims.

## Static and CPU gate

`node --import tsx --test src/three/lowerGfLightReservation.test.ts src/three/lowerGfKhrCompile.test.ts src/three/mainLightCircuit.test.ts src/three/buildingCompile.test.ts` — 11/11 pass: exact 15 current source-derived IDs, original world pose and radiometry, hidden ceiling, failure restores original masks, actual G12 wall sconce and three original ceiling pendants (early Lamp/Main action, later loaded light), default circuit, strict KHR eligibility, separate sync/poll timings, compile scheduling, abort and timeout. `git diff --check` passes. Shared local install TypeScript lint reports unrelated missing Google namespace; no changed-file diagnostics in first check.

## Required runtime gate (pending parent coordination)

One separate test-only local physical Iris Xe browser; external requests blocked. Actual Building Front→All Lower GF (1280×720), assets/camera/time identical to base. Log dispatch start/return, poll ready/timeout, actual first-render start/return, renderer visible count/program count per frame, first trusted drag/capture wall and network counts. Early trusted Main/Lamp with remaining assets pending; verify actual original point IDs/transforms/visibility/radiometry and zero doubled emissions, final ceiling chandelier on/off and original controls, full asset settle and matched first/final view screenshots, no local asset errors. Immediate HOLD for any >200ms synchronous dispatch (goal, not proven), multi-second user-action block, timeout, missing asset, context loss or unmatched final visual. If fails, do not run more on this arm. Worker alternative remains viable because actual OffscreenCanvas supported and earlier independently tested fixed G13 worker image was byte-identical, but full worker app integration is future scoped task, not existing performance fix.

## Resume gate, 25 Dec morning - HOLD / DO NOT MERGE

Exact review b0784b85a6805d11b088e7db284c554a164c8ce2, localhost development build with test-only trace instrumentation, separate actual Chrome headless ANGLE D3D11 on the owner's laptop, 1280x720. External requests blocked; actual trusted click from Building Front to All Lower GF with lgfKhrCompile=1. Test-only source restored before documenting. Prior 03:49 partial trace was not a pass.

- Entry+6.042s: compile dispatch began, 15 requests pending. Synchronous driver dispatch **228.2ms** (>200ms target). Entry+14.054s: existing 8-second KHR polling deadline expired; first ordinary draw began at entry+14.097s, with 20 visible point slots, 4/15 logical lamps loaded, 27 programs and 3 pending requests.
- Actual first draw returned after **15.792s**, entry-to-first-render return **29.874s** (40 programs). Original promise resolved later, 23.661s after dispatch. Deadline bounds polling gate, not in-flight driver/compiler work.
- Later frame costs included 1.731s with additional furniture loading, followed by 45–139ms observed draws, steady 20 visible point slots. Trusted first drag and capture returned in 4.019s; Main Light label changed Off. Trusted Lamp click failed at 12s timeout whilst 10 local requests still pending. No page exception logged. Four startup-only exterior requests aborted before entry (not counted as interior HTTP failures); 264 total requests observed at hold.
- Test stopped and browser/server closed; no further KHR attempts, final settled 15-slot/lighting/visual parity and Walk/Sit not verified. No reduction in detail or shadow quality. No public deployment.
- Private trace SHA-256 67f613e691d05a12919794ec3aa56a1323ea58fcd931b95ecd29f58ecf887684. Raw evidence remains local (not public). Two captured screenshots are partial-frame evidence, not settled quality or release certification.

Conclusion: stable light-count + initial asynchronous KHR compilation still fails first draw and controls. Last night's early 106.9ms dispatch is not sufficient evidence; current measured path is worse than baseline first frame and cannot be released. Avoid spending another physical GPU slot on the same technique. Move to an actual Lower GF renderer-worker demonstration with truthful accepted-vs-rendered acknowledgements, same assets, camera, scene, lighting and no quality downgrade. OffscreenCanvas is supported on this laptop; no worker integration has been validated yet.
