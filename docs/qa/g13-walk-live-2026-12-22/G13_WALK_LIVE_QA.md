# Current live G.13 Walk slowdown: desktop direct-route audit
**Confirmed serious frame/scheduling stalls despite quick Walk UI toggles; no app cause claim.** Verified current public production d1eba2b7eed58e73b688eaf526a6590a2f371bb9 / dpl_7gNKLfThJYCo5G1pYQsHwDxaGogz. Canonical PR not deployed. One bounded actual desktop private Chrome session 2026-12-22 20:38:58 UTC, 1360x850 DPR1; direct G13 overview, Noon, model project, walk=0. Blocked Maps/keyhole hosts, no Maps responses. No sign-in, changes or deployment. Hard90s watchdog, completed85.340s. Mobile deliberately deferred per parent because of significant laptop/renderer stalls. Same app source untouched.
Event binding observes real scene-ready DOM state, route, joystick and +two RAF scheduling marker, not a GPU fence or exact first painted frame. Actual screenshots inspected: G13 dollhouse, Lounge Walk eye-level, exit dollhouse transition, warm re-entry Lounge. Captured sample includes capture cost and deliberate settle delay; not first paint. Frame observer p95/max durations, different sampling boundaries and small n per phase. No runtime/console errors, one favicon404. UI and camera functional at sampled frames, but latency unacceptable.

| Phase | DOM/route+joystick acknowledgement | +2 RAF proxy | Actual first screenshot after click | Settled sample |
|---|---:|---:|---:|---:|
| Direct G13 cold from navigation | canvas/ready8.786s | 8.957s | 15.548s from harness start | n/a |
| First Walk | 1.538s | 2.967s | 4.797s | 9.972s |
| Exit Walk | 0.097s | 0.130s | 1.075s | 14.088s |
| Warm re-enter Walk | 0.090s | 0.234s | 2.848s | 25.223s |

Exact click epochs used for sample differences (not global screenshot elapsed). Initial pre-click observer/screenshot/frame-summary interval had a separate 16.984s RAF gap; do not attribute that gap to Walk click. UI switches quick by warm route, but continued scene activity/capture causes severe long scheduling gaps. Frame interval:
| Phase | Sample n | p95 ms | Maximum ms |
|---|---:|---:|---:|
| Cold sampled |36|1400.1|3966.8|
| First Walk |421|16.9|1250.1|
| Exit |69|116.7|11666.9|
| Warm re-enter |64|83.3|21967.0|

Prior live 252c451 Building→LowerGF route/canvas1.273s and sampled dollhouse4.223s; Walk sample upper bound19.333s and p95 700/max7667ms. Different initial route, measurement/capture boundaries and contexts, so no speed regression inference from direct current G13 cold. Existing corrected Building async compile does not apply to LowerGF. Significant asset streaming continues *after* reported ready and through UI toggles (not just a cold request): observed GLB/BIN finished encoded bytes per request-origin stage:
- Cold 6 model transfers3,921,815B, plant 2,986,528B took20.195s, longest.
- First Walk 10 model transfers651,893B, max8.301s.
- Exit 17 more model transfers4,836,999B max1.063s.
- Re-enter 8 more model transfers2,358,367B max1.515s.
This does not establish duplicate loading or toggles themselves issue requests; asynchronous staged scene furnishing may simply still be running. Scene-ready is not full asset residency. Real model uploads, shader/render scheduling, main-thread/GPU contention and screenshots may contribute, no causal isolation in this particular trial. Recommend keep initial usable shell separate from heavy background decoration, throttle/measure parse/upload and shadow/lighting work, make walk state responsive while streaming, examine actual trace for repeated allocations/remounts before changing code; verify under controlled device/scene after a meaningful fix. No user physical phone claim.

No Maps calls, no mobile repeat, no further browser, no live/source/model/asset changes. Archive this allowlisted report, sanitized metrics, reduced screenshots and dedicated QA harness. No private profile or raw keys/URL queries. Root owns release, canonical QA separate.

