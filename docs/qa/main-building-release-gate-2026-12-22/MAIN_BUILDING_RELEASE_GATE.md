# Main-only compile release gate: candidate mobile and current live native baseline
**Performance-only candidate db492560a80f46a956ac6672b60e29d32bb9ea05** on main 252c451. Prior independent desktop A/B recorded separately. This document adds candidate mobile-emulated interaction and live production baseline transition evidence. **PASS within measured boundaries; candidate native path not deployed or actually tested; physical-phone cellular remains HOLD.**

## Local candidate, mobile viewport touch emulation
Two bounded local sessions (second specifically corrected test-harness selector; no candidate change). 390x844 DPR1 viewport, Chrome desktop Iris Xe ANGLE Direct3D11, coarse pointer with 2 touch points, visible, reported memory16; not a physical phone. External HTTPS blocked. Default flag absent. Original cold 2026-12-22T19:18:53.914Z: compile-capability desktop false, extension false (not probed due gate), enabled false. No compile-start. Render submitted 12.839s, +two RAF12.856s. Actual Front screenshot visually intact; harness selector malformed and stopped at Entrance although button visible. No app-failure inference. Browser closed after initial run.

Corrected locally 19:21:37.320Z, reused previous private profile/cache, same build and local origin: default compile disabled again, submission3.010s/+twoRAF3.029s; first interval longest RAF1.150s. Four model resource requests total420 encoded bytes on warm profile. Do not compare this warm second run with the cold first as compile speed evidence; both deliberately disabled. Actual trusted touch actions:

| Action | Result | Timing boundary |
|---|---|---|
| Entrance | PASS, same canvas | route ack56ms; sampled1.235s; max RAF18.8ms |
| Noon→Golden→Night mobile cycler | PASS, Night state and lit doorway | sample1.558s covering 2 taps; max RAF17.5ms |
| One-finger 60px horizontal drag | PASS, façade visibly changes perspective | sampled screenshot after gesture, no exact camera-matrix or frame latency claim |
| Two-finger spread | PASS, entrance visibly zooms | sampled screenshot after gesture; no exact scale claim |

All interactions same canvas ID1 (390x765 underlying), zero model resource traffic. No errors besides expected blocked external font and two favicon404. No geometry/material changes made for test; images show same existing portal, including known older ornamental detail. No physical phone or cellular verdict. Browser closed. Local QA screen contact sheet shows Front/Entrance/lighting/drag/pinch, and sanitized JSON contains trace and reported device state.

## Live public baseline native Maps3D sequence (not candidate)
UTC 19:19:46.987, one private 1360x850 Chrome hardware session, no altered query parameters; normal public app entry and UI controls. No key copied or configuration change, no auth prompt or quota failure. This is current public baseline 252c451, not candidate db49256, and not evidence for candidate hosted native equivalence. Observed native project custom model was still old model with black reliefs/amber glazing; unrelated to the isolated speed-only work.

| Actual sequence | UI/model marker | Sample / network |
|---|---|---|
| Bare URL Maps3D project | ready/steady proxy36.953s | actual project custom model present; 925 successful keyhole tiles, 16 Maps API200; V4 body20,245,304B, encoded full20,125,514B in2.537s plus initial range |
| Show Google Original | UI route36ms | actual old Google model screenshot1.532s after click, no additional tiles; separate settle proxy matched retained state in4ms, not actual paint timestamp |
| Building | usable route/canvas marker12.542s | screenshot13.386s; plain model encoded11,112,016B in0.730s, AO126254B, overlay159798B; no inference of candidate live improvement |
| Return Maps3D | mounted12ms | immediate screenshot0.389s; steady proxy15.329s after early sample, actual Google Original city/building visibly present; 929 tile200, 4 Maps API200 |

The return retains user-selected Google Original (model=google, Show project model button) across the Building step. Actual old tower/hoarding is from Google imagery, expected in Original; not custom project added geometry. No separate 2D Maps control on this desktop baseline. Explicitly did not toggle project model again to avoid extra native calls, so custom-project-on-return not verified in this sequence. No blank or quota/auth failure at sampled steady states. Only 2 favicon404 and 6 polygon outerCoordinates deprecation warnings. No key values, raw profile, full external URL query, private session parameters in archived metrics. Contact sheet contains actual public UI snapshots, not candidate-native claim. Browser closed, no retry and no subsequent Maps access.

**Decision:** Candidate desktop backport is measured faster and mobile compile gate/interactions pass; production baseline actual native Original/Building/return-original controls function. Candidate actual hosted Maps integration, custom-project return under candidate, physical-phone cellular, share/interior and all modes not tested in this task. No code/asset edits, release, push or deployment. Release decision remains with orchestrator/user and required gates.
