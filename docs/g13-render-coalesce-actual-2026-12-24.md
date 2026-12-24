# G.13 render-coalescing actual representative pair (2026-12-24)

**HOLD.** The opt-in branch executed and suppressed repeated pre-RAF dirty requests, but this bounded run did not prove faster controls or complete equivalent terminal visuals. The previously observed user delays remain a real issue.

## Scope

Exact built source `e46cb2d743ebe0904b44f118e991eb3f76c6c7fb` (parent `f3f25741360d3533b91a64ae9c7fb7da693d2e49`), unchanged same distribution in both arms. Candidate flag 1 first, default flag 0 second. Both used independent headless Chrome processes, Intel Iris Xe hardware, laptop 1280 x 720, DPR 1, same existing G.13 Lounge Walk style and control flags.

The 147 unique model/texture/review resource paths from the prior laptop G.13 audit were locked (49,087,874 decoded bytes); source and distribution SHA-256 matched for each, and prior response lengths were unchanged. This is 147 relevant asset paths, not the earlier audit's total response count. Loopback no-store serving only; external/media/Maps calls blocked. No heavy tracing, no intermediate screenshot calls or other-unit navigation. Each browser had a 108 s upper bound with a combined bounded run.

The lightweight diagnostic captured actual main default-framebuffer draw callbacks, camera-matrix observation, trusted input event timestamps and readiness/label/route snapshots when available. No synthetic animation RAF loop. Candidate marker counts suppressed pre-RAF dirty **requests**, not one saved frame per count. The same instrumentation was used in both arms. Each arm required fully matched assets, a post-resource draw and stable camera/quiet gate before first Kitchen and return Lounge actions.

## Observations

| Metric | Default (second) | Coalescing (first) |
| --- | ---: | ---: |
| First main-framebuffer draw | 6.974 s | 6.288 s |
| First ready + draw state snapshot | 7.643 s | 7.020 s |
| Main-drawn RAF callbacks at first snapshot | 2 | 2 |
| Main draw calls at first snapshot | 400 | 400 |
| Required assets complete / pending at first snapshot | 8 / 4 | 8 / 4 |
| Canvas marker | Absent | Active |
| Observed cumulative suppressed dirty requests at first snapshot | 0 | 2 |
| Last responsive snapshot time | 71.294 s | 72.424 s |
| Main-drawn RAF callbacks at last responsive snapshot | 53 | 33 |
| Main draw calls at last responsive snapshot | 7,943 | 5,044 |
| Required assets complete / pending at last responsive snapshot | 143 / 4 | 147 / 0 |
| Last main draw at that snapshot | 71.277 s | 72.419 s |
| Maximum observed cumulative suppressed dirty requests | 0 | 145 |
| Final required assets complete | 147/147 | 147/147 |
| Final missing/wrong/unexpected/pending | 0 | 0 |
| Responsive / total state snapshots | 11/32 | 11/33 |

The final network in both arms had all 147 required HTTP 200 responses complete with exact expected content lengths, no missing/size mismatch/unexpected/pending path, and no local HTTP or runtime error. Only the external font was deliberately blocked. The final page evaluation timed out in both arms, preventing the matched stable terminal gate and full long-task/RAF telemetry recovery. The last responsive snapshots have **different asset states**; 33 versus 53 callbacks is not a matched frame saving, FPS or proof of a latency gain. The first-draw timing is an ordered single pair, not a causal comparison.

### Early controls and first room transition

Early TV action attempts occurred when 12/147 required assets had completed in each arm. Each arm had a responsive before-state, but the bounded 2.5 s hit-location evaluation expired before a trusted click could be injected. Therefore no qualified user input, handler, TV-label response, first changed frame, or action-latency measurement occurred. This is an automation observation of main-thread unavailability, not proof of a bad click handler, pointer obstruction, or unchanged state. Kitchen and return Lounge were not attempted because the stable terminal gate did not finish. No visual acceptance claim can be made.

Evidence report SHA-256: `480a9aacbec6482c4050df71fc7f341a9c7b35abd6dfd4c0e710176053465ae2`. The raw report and local paths are not published.

### Interpretation and next step

The candidate's exact marker proved the code ran and suppressed at least 145 repeated pending-render requests. Both arms still experienced repeated page-evaluation stalls despite finishing resource responses. Independent browser launches do not remove OS/driver shader-cache, scheduling, instrumentation, and order effects. A count of suppressed requests does not show equivalent frames were saved, nor can fewer drawn frames be considered an improvement without comparable input and state.

Retain local opt-in and HOLD. Do not treat event-handler rework or removing quality as the next default. A separate, short and early-saved CPU-only profile around the first novel G.13 room transition after all assets are already complete is the next evidence gate. If it shows the previous WebGLProgram.onFirstUse synchronization stack, consider a narrowly scoped idle queue of existing G.13 room groups, using documented Three r187 compileAsync with the actual supported parallel shader extension and cloned preset camera, one bounded group at a time. Preserve immediately available input and normal navigation even if a prewarm job is incomplete. Do not change materials, shadows, loaded assets, other units, or renderer internals. Gate visual/control parity and responsiveness independently before any promotion.
