# Actual native attachment timing, one cold desktop run — HOLD

Exact instrumented e0 baseline e845a218; current production alias dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48; same-origin local browser-only matching shell interception, not hosted candidate. Original V3 asset unchanged. CDP about:blank + Runtime health PASS before origin navigation, actual Intel Iris Xe hardware ANGLE D3D11. Total bounded attempt including browser teardown111.483s, final document sample82.2153s. One mount, expected pose H10 T68 R86, four camera events, one URL pose change. No actual steady event or released guard observed, no usable screenshot. This is HOLD, not an app crash or proof of permanent failure.

| Document performance clock (seconds) | Measurement |
|---|---:|
| effect | 2.3400 |
| preflight start mark | 2.3403 |
| prefix resource start / end (206,196608 decoded) | 2.3446 / 2.5485 |
| preflight promise return, validated expected total22511836 | 2.7330 |
| SDK import start / return | 2.7330 / 2.7333 |
| gate installed | 2.7333 |
| constructor with existing src start / return | 2.7343 / 2.7365 |
| masks prepared (21 elements) | 2.7524 |
| one native append start / return | 2.7524 / 2.7591 |
| attach return | 2.7591 |
| actual full native XHR resource start / end | 61.6417 / 67.0586 |
| exact full XHR response status/decoded bytes | 200 / 22511836 |
| full resource observer delivered | 67.3459 |
| long task1 start / duration | 67.3460 / 5.712 |
| long task2 start / duration | 73.0596 / 8.235 |
| RAF p95 / max gap | .0847 / 13.9502 |
| latest document sample guard still true | 82.2153 |

798 Google tile HTTP200, 15 Maps API responses200, one exact range206 and one full200. No app/auth/quota errors reported; no steady event and no guard-ready frame. No duplicate full native requests, no screenshots claimed on timeout. No trace drops. Source marks and independent top frame resource observer agree.

Concrete evidence: application attachment from prefix preflight start through verified range, cached import and single append takes419ms, and import only0.3ms. SDK native full XHR starts58.8826s after append return. Full transfer duration5.4169s, then resource observer delivery lag0.2873s. Two nearly contiguous long tasks totaling13.947s occur immediately thereafter, consistent with earlier cold candidate (5.696+8.211s) and RAF stall; exact internal function/decode/GPU provenance not attributable to the generic long-task observer. These are distinct problems: post-attach SDK request scheduling and actual post-response main-thread contention. Removing app preflight/import delay or passive telemetry has no evidence of meaningful improvement. Do not duplicate downloads, early reveal, split masks/model, or change visuals. Root cause inside SDK/renderer tasks not yet proven.

Practical priority source-only: (1) preserve genuine ready and immediate exclusive-renderer escape action plus race fix as UX/correctness review, not native speed claim; explicit owner approval and hosted QA still mandatory. (2) Audit native GLB texture dimensions/memory and exact image reuse/duplicate texture slots, geometry/primitive/material state by byte-level inventory; identify exact duplicate images or redundant attributes/metadata and validate decoded equality. No lossy compression, no changes to color/UV/AO/normals/geometry or previously rejected primitive-batching/PNG-only work. If no redundant payload/state is proven, don't invent a simplification. (3) A new bounded diagnostic only if separately authorized and justified: low-overhead CDP network plus CPU sampling around post-response tasks to distinguish SDK/WASM decoder, texture image decode, GPU submission or JS scene processing; profiler itself may affect timings, no speed claim from it. The app has no established SDK scheduling control. No promotion or production mutation. No more Maps calls in this work item.
