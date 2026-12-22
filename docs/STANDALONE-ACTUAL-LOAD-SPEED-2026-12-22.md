# Standalone actual Building load speed - isolated review (2026-12-22)

**HOLD release.** Actual first cold GPU frame improved in the measured reverse order, but repeated loads still failed the speed gate. This review does not establish a universal speed-up or a Google Maps improvement. Production, main, all GLB/image/AO locks, Maps and the progressive poster remain as before. No package install, no push or deployment.

Base progressive `2632d61aa30d8189d5cf7671807db15b614ac0fe`; QA-only baseline profile branch `349926975f1addd8f77326243a4a0a7aa1469122` (instrumented exact original appearance/loading path). Candidate branch `review/standalone-load-speed-2026-12-22`. Baseline compiled sibling `baseline-dist-final`; final candidate `candidate-adaptive-dist`. Intermediate built variants retained in sibling folders. QA-only global `__bhExteriorQaLoad=true` is injected before document load; normal production performs no CPU/GPU profiling, no analytics, no WebGL fence poll.

## What actually blocked the original Building

- Main/overlay GLB, AO binary and layout are the five existing content requests. Core/AO/layout were already fetched together but only after synchronous renderer+RoomEnvironment PMREM; side/rear and Entrance V3 followed serially. Core SHA and AO checks are not optional. Original status became ready before first actual render, so `data-scene-ready` alone was an unsafe speed metric.
- Initial independent live baseline core transfer ~1.46s yet actual ready14.6s; native Maps has a separate SDK request scheduling bottleneck and is not this test. Independent local progressive build observed ~4.453s long task then actual scene.
- Our instrumented baseline partial run: renderer creation165.3ms, PMREM692.6ms, core fetch+SHA317.5ms, core parse192.2ms, AO6.7ms, side14.6ms, entrance24.1ms, material preparation13.8ms. Ready-status1.906s followed by long task4.686s. Later correct first-render marks established 5.108s and 9.024s cold synchronous first draws. CPU sample self-time ~5.722s mapped to bundled Three WebGLProgram `onFirstUse` / `getUniforms` (source calls `getProgramInfoLog` and `getShaderInfoLog`, then linked-program checks/uniform discovery). This is measured stack attribution, not a claim of separate driver-call wall duration. Texture upload wrappers ~57ms, `bufferData` ~9ms, program status queries ~11ms in the initial trace; those do not explain the long task. Don't suppress shader error diagnostics.

## Candidate scope

Start the existing five fetches immediately after successful context creation, overlapping synchronous environment setup. Verify core/AO/layout and Entrance bytes as before, consume each prepared transfer once, do not apply a mask until verified core. Side/rear is embedded untextured GLB parsed from its existing fetched bytes. Abort and dispose pending detached model safely, attach only complete validated model; no empty/partial model passes. First ready-status after actual full render, not just after scheduling it. Preserve camera, lights, materials, geometry, texture/UVs, AO sidecars, optional canal water and navigation.

On devices exposing `KHR_parallel_shader_compile`, try Three `compileAsync` for the full first model, with a 12s bounded wait and abort/normal draw fallback. Keep shader diagnostics and original geometry and shading. Skip this prewarm after a completed canonical first draw in the tab/session (a one-bit sessionStorage hint, not a guarantee that driver cache is warm). On unsupported/blocked storage continue normal renderer safely; no user records stored or shared. Repeat improvement not yet proven.

## Exact local compiled A/B (Windows Iris Xe D3D11 WebGL2)

1360x850 DPR1 Front Noon, same static server cache rules, no Google/external calls. Cold = browser cache cleared, first cold of each fresh Chrome profile also cold renderer; second cold in same profile may retain driver shader cache. Warm = same browser reload immediately after orbit, resource transfer bytes zero. Sequential initial baseline→parallel→compile, then reverse compile→baseline, then adaptive. Laptop load varied: report individual measurements (seconds), not a universal median or hosted/mobile claim. GPU fence completion is GPU-command completion after actual full render, distinct from browser first-paint and DOM ready. Screenshots inspected and orbit drag captured after the fence.

| Variant | 1st cold GPU frame | warm1 GPU frame | second network-cold GPU frame | warm2 GPU frame | 1st cold direct draw | 1st cold async precompile |
|---|---:|---:|---:|---:|---:|---:|
| baseline initial | 9.512 | 1.751 | 2.667 | 2.131 | 5.108 | — |
| transfer-parallel only | 10.556 | 1.877 | 2.426 | 2.111 | 7.297 | — |
| unconditional shader precompile | 8.887 | 4.562 | 5.464 | 2.598 | .903 | 2.190 |
| reverse unconditional compile | 6.821 | 5.135 | — | — | .946 | 2.207 |
| reverse baseline | 13.109 | 2.105 | — | — | 9.024 | — |
| final adaptive candidate | 6.882 | 4.421 | — | — | .966 | 2.630 |

Closest time-adjacent reverse cold pair: PMREM1.528s vs1.666s, parse383ms vs392ms; actual first full GPU command fence6.821s vs13.109s (~48% faster), direct first-draw .946s vs9.024s. Initial unconditional candidate had slower PMREM/parse in warm run (270/944ms vs71/202ms), so initial ordering is affected by machine drift. Reverse warm result regresses 2.105→5.135s; unconditional compileAsync waited2.451s despite warm cache. Adaptive skips warm precompile as expected, but warm GPU4.421s and direct draw2.500s vs reverse baseline2.105s/.910s. **Warm FAIL; overall HOLD.** Final adaptive first cold actual frame is 6.882s, not a still. No implication of production or native Maps timing.

## Verification and files

- 82/82 tests pass, including concurrent exact verified trio requests, prepared bad-Entrance-byte rejection without duplicate request or mask mutation, per-session hint, all original native safety and light/geometry tests. Explicit TypeScript and compiled Vite pass. No client JS exceptions in any browser sample. All five original locks + exact native/side/Entrance overlay/derived V3 byte hashes verified in `../qa/locked-assets.json`; no original asset changes.
- Final adaptive vs reverse baseline full Front PNG: cold 100/1,156,000 pixels difference, max27/255, RGB mean absolute 0.00022; warm zero differences. Existing baseline first-run variance same 100 scattered pixels; no visible new scene/material defect. Each adaptive orbit drag changes333,404 pixels. Previous unconditional four scene comparisons: 2–101 changed pixels, no exceptions. No new mobile device or physical cellular test.
- Reproduce static compiled benchmark with `node scripts/qa/standalone-load-benchmark.mjs <compiled-dist> <qa-output-dir> <local-port> 2`; script collects exact resource times, start/end marks, GPU fence, long tasks, CDP CPU profiles and matched front/orbit PNGs. Local-only evidence `../qa/baseline-final`, `candidate-parallel`, `candidate-compile`, `reverse-baseline`, `reverse-compile`, `candidate-adaptive`; each contains benchmark.json and actual front/orbit PNGs. CPU profiles retained locally, no need to transfer bulky raw artifacts.
- Review continuation: prioritize warm regression isolate (driver program/shader cache and initial render sequence) and real hosted controlled runs. This branch is not to be combined/promoted without clearing the repeat-load gate.
