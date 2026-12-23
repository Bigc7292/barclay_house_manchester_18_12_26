# Actual matched desktop speed pair — HOLD, no release

2026-12-23, local laptop Iris Xe ANGLE D3D11 hardware, Playwright same production-origin browser-only app-shell interception (not hosted candidate). Baseline e0c1da3; candidate e4f68a9; production unchanged. Identical original live native V3 resource (22,511,836 decoded bytes HTTP 200), one 196,608-byte prefix HTTP 206. Candidate preserved camera H10/T68/R86, and the actual cold-native and standalone Building screenshots are byte-identical. Cold native SHA256 45202690a278cfab434f54f96f559d368ad150b5426652fd5747807bf73aad9b; Building 2adbfb3a194aa4a3e2765cfd0c6b3ab46a4d708b0117191c71cb2c538cba000a.

| Measured seconds | Baseline | Candidate |
|---|---:|---:|
| Cold true native steady | 35.530 | 61.080 |
| Cold guard observed clear | 35.791 | 61.549 |
| Prefix resource start | 2.148 | 2.685 |
| Prefix response end | 2.333 | 2.911 |
| Full native resource start | 25.536 | 38.411 |
| Full native response end | 26.659 | 41.622 |
| Full resource observer delivery | 32.482 | 55.813 |
| RAF p95 (ms) | 83.4 | 166.7 |
| Largest RAF gap | 5.634 | 13.767 |
| RAF gaps >250ms | 14 | 20 |
| Trusted Building input→feedback | 1.500 | 1.344 |
| Trusted Building input→usable | 6.285 | 16.653 |
| Warm Maps feedback | .595 | 1.348 |
| Warm native true steady | 34.447 | HOLD (hard session deadline) |

Cold candidate +25.550s and full native resource start +12.875s. Prefix-end→full-start 23.202s vs35.500s; full response→true steady 8.871s vs19.459s. Candidate observer delivery lag 14.191s vs5.823s. Candidate recorded contiguous long tasks 5.696s + 8.211s immediately after full resource response, with actual visual parity at eventual cold steady. This is strong evidence of a worse measured run, not proof this code itself caused the whole regression; native baseline varied substantially in previous runs. Both observed only four camera events, two history calls, one camera URL change, one mount by ready. Passive telemetry optimization is a weak hypothesis and must not be promoted. Candidate warm HOLD means no steady before browser deadline; not proof application crashed. Candidate mobile untested; no additional Maps calls to rescue failed desktop outcome. Physical cellular and hosted candidate untested. No production change.

Next exact source diagnostic: preflight start/return, current cached SDK import start/return, gate install, Model3DElement constructor supplying src start/return, masks prepared, append start/return, current top-frame exact model resource start/end/observer delivery/bytes/status; true/false steady event timestamp and JS delivery and gate ready callback, cleanup. Pair separately with trusted user control timing and bounded external RAF/long-task observer. Existing application has no intentional timer between preflight and append; only range validation then SDK import await, then synchronous construction/mask append. Current A/B lacks these attach timestamps, so cannot assign prefix→full-start gap to SDK rather than app callback scheduling. Do not remove preflight validation, issue duplicate downloads, split model/mask append, or fake readiness. First measure whether attachment is early or late. If SDK import is demonstrably delayed despite already-loaded maps library, investigate cached provider hook reuse; if attach is early, target SDK scheduling or expensive main-thread decode rather than telemetry. No more Google calls until a new evidence-led diagnostic trial is coordinated.
