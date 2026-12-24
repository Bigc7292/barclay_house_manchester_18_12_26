# G.13 OffscreenCanvas architecture experiment (2026-12-24)

**Architectural feasibility observed; application integration and release HOLD.** A worker-owned canvas kept the main UI thread responsive during initialization of the same real imported G.13 scene. It did not accelerate renderer submission or establish complete viewer interaction parity.

## Matched experiment

One bounded worker-first, main-second pair in independent local Chrome processes using the same Three r187 render core and canonical G.13 GLB, camera and lighting sidecar. The worker transferred a fresh canvas and initialized real Intel Iris Xe ANGLE/D3D11 hardware, WebGL2 and KHR_parallel_shader_compile; the main arm reported the same capabilities. No software fallback occurred. Loopback only; no external or paid resource requests, no other units or exterior, no production changes.

- Canonical GLB: 35,568,096 bytes, SHA-256 `1891c709ff16faebc706c9054bb473756f192bdd95392a4c31f2f4a71b6aa19d`; 129 embedded images, all local.
- Identical imported scene counts in both arms: 444 mesh nodes, 166 materials, 393 geometry objects, 147 texture objects, seven imported lights. Shared render core reconstructed source light and environment settings equivalently in both arms.
- Fixed Kitchen camera, 1280 x 668 render viewport, exact camera world matrix and projection matrix deltas 0. Both arms rendered sequence 0 through 3 with 635 calls, 999,675 triangles, 386 resident geometry objects and 78 resident textures per frame.
- Both terminal PNGs are **byte-identical**, 666,136 bytes, SHA-256 `d6a70bebfefdbadd0f98f9f50db5aedc35b471646b664ca7a477d7221a1bf824`. No raw screenshot or canonical object is included here.
- Shared render-core source SHA-256 `9bda38ebf337ea82f048f6ada517ee8526a6f2ea1869758bd214469e1164eb6e`; bounded runner source SHA-256 `54e808bb4fa9a276d4ea3a48547b3f613055d9db63c3858b5cd9cff920d0feab`.

Three trusted browser-input clicks were scheduled at 100, 350 and 700 ms after the owner GPU-work-start marker. Actual dispatch, handler/label acknowledgment, two-main-RAF proxy, renderer receipt, submission and native EventTiming were measured separately, rather than conflating UI acknowledgment with a changed 3D image. The scene is fixed; these clicks request equivalent redraws, **not actual application state changes**. Both arms received all three trusted clicks and all four renderer submissions. No local resource or runtime error was logged.

## Measurements

| Metric | Worker-owned (first) | Main-owned (second) |
| --- | ---: | ---: |
| UI click dispatch queue, seq 1 / 2 / 3 | 1.6 / 1.1 / 1.6 ms | 1369 / 1129.5 / 787 ms |
| UI handler time, max | 0.1 ms | 0.1 ms |
| UI acknowledgment to two RAF proxy, seq 1 / 2 / 3 | 6.2 / 5.0 / 4.2 ms | 3089 / 3084.1 / 3080.3 ms |
| Native click EventTiming duration, seq 1 / 2 / 3 | 120 / 24 / 360 ms | 4704 / 4464 / 4112 ms |
| Observed main-thread long tasks | 0 | 828 / 54 / 1516 / 3059 ms |
| UI ACK to owner redraw-receipt, seq 1 / 2 / 3 | 1311.6 / 1063.5 / 685.3 ms | 0.9 / 0.6 / 0.5 ms |
| First render submission call duration | 3226.3 ms | 3040 ms |
| Owner GPU-work marker to first submission | 4661.5 ms | 4536.9 ms |
| UI ACK to requested renderer submission, seq 1 / 2 / 3 | 4594.7 / 4566.7 / 4220.5 ms | 3088.3 / 3347.1 / 3361 ms |
| Subsequent render submission durations | 31.2 / 22.5 / 17.4 ms | 24.8 / 13.9 / 16.5 ms |
| Bounded experiment elapsed to terminal evidence | 10.675 s | 10.797 s |

The worker UI acknowledged immediately while its own render/initialization work remained busy. That is supported by the main-task observations and native trusted event timing as well as the label proxy. Native EventTiming shows that an actual browser presentation may lag the label proxy. The owner submission metric is wall time around the render call, not a GPU completion timestamp. In particular, the main arm acknowledged late, which shortens its ACK-to-submission interval; neither ACK nor two RAFs proves the scene actually changed.

The worker's scene rendering was **not faster** in this pair. It separated UI availability from renderer work and preserved the rendered result for this imported scene. One fixed worker-first/main-second pair cannot isolate OS/driver caches, scheduling, device differences or other order effects. Do not infer population latency/throughput, FPS, causal total speed, actual sofa/TV/door/navigation response or physical-phone behavior.

## Scope limitations and next gate

The imported canonical G.13 fixed scene is real local model material, not a synthetic cube scene, but it is **not the full live viewer**. Its source metadata omits some non-G.13/hidden/outside content; background, environment, lighting and shadow behavior required shared reconstruction. Baked lightmap UVs were absent; the canonical export's nonDataTexture metal/rough packing and unrelated bedroom importer differences remain HOLD. Identical images here prove parity between the two PoC arms only. Runtime picking, colliders, live animations, exact material behavior, room transitions, all controls, cancellation, context loss and sustained use are not established. The fresh-canvas fallback is implemented as a design safeguard but was not exercised on this supported hardware.

Retain as a private architecture experiment only. If approved, next use a narrowly scoped reversible G.13 worker protocol pilot: main owns input/UI, renderer owns scene/camera and returns generation-tagged semantic and frame acknowledgments. Guard bounded/coalesced commands, immediate UI and clear pending state, stale response rejection, interactive state semantics, resize/pointer capture, disposal/context loss and fresh main-canvas fallback. Before proposing integration, independently demonstrate actual navigation + at least one real scene-state interaction, matched visual correctness, robust fallback, measured input-to-visible-change latency, mobile capability and memory pressure. No default renderer change, quality downgrade, or production promotion based on this PoC.

Raw evidence report SHA-256: `f11e255912382809f7c948cc111aef66074f74da3ed62be2bd0c44216e26b601`. The private source, report, canonical model, sidecar, local paths and rendered images are intentionally not published.
