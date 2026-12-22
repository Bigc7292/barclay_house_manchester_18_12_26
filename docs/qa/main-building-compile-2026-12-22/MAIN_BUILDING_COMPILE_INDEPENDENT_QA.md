# Independent actual-main-only Building shader scheduling A/B
**Candidate** db492560a80f46a956ac6672b60e29d32bb9ea05, backport on exact live-main baseline 252c451 (not V3 geometry). **GO for isolated candidate evidence; no approval to deploy.**

UTC 2026-12-22T19:09:48.313Z. Frozen built dist, local loopback Python server; external HTTPS blocked. Single two-case pair fresh sequential Chrome profiles OFF first, ON second. Identical 1360x850 DPR1 viewport, Intel Iris Xe ANGLE D3D11 hardware, desktop fine pointer, 16GB reported memory, visible, saveData false. OFF query explicitly buildingCompile=0, ON with flag absent (default eligibility), both space=building, preset=front, tod=noon, exteriorPerf=1.

| Cold metric (ms) | OFF | ON |
|---|---:|---:|
| Renderer setup ready | 2338.8 | 2453.1 |
| Assets ready | 3542.9 | 3430.7 |
| Compile capability observed | disabled | desktop + extension supported |
| Compile start/end | none | 3465.4 / 5389.2 |
| Compile outcome | absent | compiled |
| First model render start | 3575.9 | 5396.7 |
| First model render submitted | 12477.0 | 5923.7 |
| Actual render + two RAF | 12497.3 | 5937.8 |
| First render call duration | 8901.1 | 527.0 |
| Largest RAF gap | 8933.7 | 1816.6 |
| Largest observed Long Task | 8902 | 1692 |
| GLB/BIN/JSON resource count | 4 | 4 |
| Encoded resource bytes | 18,384,092 | 18,384,092 |

Default ON actually compiles asynchronously (1.924s). First two-RAF marker improved 6.559s (52.5%); maximum RAF gap decreased 79.7%. Actual first model submission is timestamp at JS render return; +two RAF is scheduling proxy, not GPU-completion proof. No inference of universal latency. One pair only on this main backport. Earlier V3 isolated candidate improved in both test orders but cannot substitute for a second backport pair. Fresh browser profile does not establish cold driver cache. Both captured actual rendered canvas.

## Warm controls (same browser and canvas)
Actual trusted Entrance button, then Night button clicked in each case. Entrance query acknowledged 52.1ms OFF / 40.5ms ON; screenshot sampled after 2278.2 / 2257.5ms (timer, capture and settled UI included, not first frame). Max RAF gap from click to sample 18.0ms both. Night query checked night after sample, both pass; screenshot sampled at 2248.2 / 2214.0ms, max RAF18.4 /19.5ms. No GLB/BIN/JSON requests in either interaction. Same visible canvas ID1 retained. No route-ack instrumentation on cold main branch. No click acknowledgement tested during compile. No navigation away / return, mobile, physical cellular, Google Maps or interiors, sharing, all TOD or all presets validation. No extrapolation to those routes. Expected external font inspector block and two favicon404 only per case. Browser terminated afterward.

## Visual diff
Three full 1360x850 actual screenshot pairs, no visual drift. Cold Front 100/1,156,000 changed pixels, exact narrow x440 trim/glazing edge and two bottom edge pixels at x863/864 within y405–518, max R/G/B27/26/22. Matches prior V3 pair localized raster difference, underlying cause not independently proven. Warm Entrance Noon and Night each only 4 pixels, bbox x149–1185 y55–109 (near upper screenshot edges), max RGB12/13/16 and7/5/5 respectively; no visible architectural differences. Contact sheet displays all six sampled views, half-sized. Full raw screenshots remain local in independent QA folder. Sanitized JSON lists local resource paths/counts, marks and warm click observations. No API key, token, raw profile, private URL or external request payload.

**Boundary:** performance-only candidate, no asset/material or current appearance replacement. No real Google Maps traffic and no production push/deploy. This audit is docs-only on guarded review branch, not a release authorization.
