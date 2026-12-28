# Building first-render WebGL CPU attribution, 28 December 2026

**Scoped diagnostic PASS; optimization and production rollout HOLD.** Public main and backup/current-live-verified remain `3f5dd08ac830286e5d63409162d0fbb9048a3948`; Vercel alias `dpl_3od6CJXY41aMHzNZcU3CgpWs8dQ2` unchanged.

Two fresh sequential 1440×900 Front/Noon local runs, pinned Chromium 158.0.8127.0 software renderer, exact sparse locally compiled replay (not the complete deployed build), existing disk cache default, no simulated delay or provider traffic. Source-only diagnostic toolchain was independently recovered (six archives / 124 manifest members, 12/12 tests, 39 runtime paths, helper change inverse exact). The same model, lighting, shader parameters, camera and materials rendered in both. The async parallel shader compiler did not qualify: capability desktop=true, extension=false, enabled=false. No extra GL calls or GPU synchronization were introduced. Each arm matched 27 local response bodies and 3 replayed font responses. All errors/failures zero; browser/context/server closed.

| Measurement | Control | Observed |
|---|---:|---:|
| First model render submission | 4,842.4 ms | 4,980.7 ms |
| First model post-two-RAF | 9,142.3 ms | 12,248.9 ms |
| Core GLTF parse | 1,999.4 ms | 559.9 ms |
| Core release-to-admission | 42.1 ms | 50.8 ms |
| Programs before → after | 1 → 44 | 1 → 44 |
| Calls / triangles | 547 / 314,474 | 547 / 314,474 |
| Geometries / textures | 274 / 66 | 274 / 66 |

Final viewport images are PNG-byte-identical and all 1,296,000 RGBA pixels match (SHA256 `5d303107d514b24529489299cbdbd9805c4b9e01d2aa35147b551fb0ce4e5018`). Program keys, camera matrices, viewport, draw counters except frame counter, and memory counters match exactly.

Observed render call wall time 4,979.6 ms:
- Program calls 3,926.4 ms (78.85%); 43 `getProgramInfoLog` calls alone account for 3,849.3 ms (77.30%; single maximum 159.9 ms). 43 new programs, 86 shader sources. `linkProgram` dispatch 0.2 ms and `compileShader` dispatch 0.2 ms; first synchronous link completion is a candidate explanation, not proof error logging itself is avoidable.
- Shader calls 210.0 ms; texture calls 442.4 ms (62 `texSubImage2D`, 441.6 ms); buffer calls 50.2 ms; 547 draw submissions 3.8 ms; unattributed 346.8 ms. These are CPU-side API wall timings, not GPU execution.
- The 138.3 ms submission difference is not causal measurement overhead; core/network admission and parse fluctuate, one ordered pair cannot establish visitor latency or speed gain. No control/other-view/live hardware parity claim.

Next: correlate actual existing native program handles to exact Three program keys, shader source identity hashes and link-affecting bindings, without changing shader/material/renderer behavior, retaining raw source strings only in bounded local transient observation and persisting only cryptographic digests/counts. This can distinguish actual duplicate generated shaders from merely similar keys. If no exact equivalences, preserve the established KHR path and use actual supported hardware plus staged measurement. Do not disable shader error checks, assume link cost goes away, reduce lights/visual quality, or ship any experimental probe. No runtime source change to main or preview.

Control report SHA256 `fe2e5aef0b117ef237a2ca23869d602ba0477dd79952440486cfaa1ced29a318`; probe report `5c4f4a79cca3d58593a853351589d91d8272c04ca5a134e2107a419d413f9420`; comparison `2d6bb1bf0e3c45f52d4dc27daff5102d891a44225c00006172d60596cc07e84d`. Both raw archives independently recovered and verified CRC, bytes, manifest and exact re-comparison before cleanup. Exact diagnostic driver SHA256 `c35541f00261cfab9f00e8c9c89bc4f81e9b65562acca509da48f7b508503dc1`. No public change or credit spend.
