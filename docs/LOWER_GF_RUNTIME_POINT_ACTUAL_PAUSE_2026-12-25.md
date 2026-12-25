# Paused Lower GF runtime-point work - 25 Dec 2026

Colin requested STOP. No further work, GPU tests, deployment or default changes. This branch is isolated from exact public base e6b871ef8764b8693dc65da97a9763496c525783.

## Independently verified tiny physical material fixture (not full scene)

Source fixture commit 6e5d767240b8730cb0ee982cc90955f3e89dec57, review/lgf-runtime-point-loop-fixture-2026-12-25. Actual Intel Iris Xe / ANGLE D3D11, 1024 fragment uniform vectors and KHR_parallel_shader_compile supported, 512x384 framebuffer, fresh renderer in each arm sequential stock then patched, same original loaded blue G13 Sofa_01 donor with original hook and texture maps, actual TV factory with 0.9 physical clearcoat, exact type1 plaster material/maps, two directionals, 1024 PCF sun shadow, RoomEnvironment, real 512x512 Reflector. Actual mirror pass and two camera IDs per frame; 10 calls/4189 triangles in both arms. Representative dynamic source XZ rounded, test-composition Y positions (not full scene); stock and candidate identical source light positions and radiometry. Seven local requests, zero observed local/page/console errors.

- Noon (17 original visible points, 3 emitting): stock compile sync29.1ms/poll891.7ms/render3838.3ms/readback4.1ms, patched15.1/284.5/1319.1/21.3ms. Both15 programs. Full framebuffer 786432 RGBA channels exactly identical.
- Main Off (17 visible, 0 emitting): stock compile .8ms, render5.5ms, patched .5ms, render1.7ms. Both15 programs. Full framebuffer identical.
- All20 source points active/ceiling transition: stock dispatch15.2/poll1122.9/render4261.8/readback6.7ms, programs24; patched .6/0/5.2/8.6ms, programs15 unchanged. Exactly three RGBA channels out of786432 differ by one 8-bit level; none >1.
- Alternate reflection camera all20: stock3.2ms render/7.7ms readback, patched3.1/8.5ms, programs24 vs15. Exactly two channels differ by one level; none >1.
- Raw eight actual framebuffer PNGs saved privately; independent PNG byte-pixel compare confirms numbers and visible sofa/plaster/TV/mirror. Trace SHA256 517f11e872c5c7dd4b94ccc1572f2b69dd5133e071f27743b9412922ec91fb95; result JSON SHA256 9fbe40586b669150c8aa61a5a6c7dea30d157dd86f19f2ed1c21fc44a2b301e8. One actual run, warmed OS/driver cache order not controlled. These are tiny fixture timings, not application speed claims.

## Paused implementation state

Before STOP, copied verified shader/uniform proof and tests into this latest-base branch, added an unintegrated session helper to scope exact logical sources, original masks, material hook chaining/restoration, bound active point rows and guard camera layers. Ambient TypeScript invocation already completed (exit0). **Viewer has not been modified/integrated; no new session tests, full build, actual complete UI, worker or Building→LowerGF test performed.** No default change. This is a saved partial WIP, not releasable. All owned GPU processes and fixture static test server were stopped before this checkpoint. No deployment.

Next only if Colin resumes: finish CPU session tests and opt-in actual viewer hook around native compile/render boundaries, strict rollback and visible diagnostics; exact source 12 lamp/3 TV IDs and original point masks outside frame; actual Building→Dollhouse first ready/render/drag, trusted Main/Lamp, room/Walk/Sit, settled source/visual parity and real mirror camera proof. No more unbounded load-delay experiments. Full actual scene still unverified.
