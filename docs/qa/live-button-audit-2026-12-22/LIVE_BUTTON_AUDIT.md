# One bounded live desktop button/performance audit

Archive base: V3 `9ac662089f5e04fe2293faa2e8f64c2cbc09d886` (docs only). Actual evidence from unchanged production main `252c451` as recorded in release; live endpoint served original V4 native GLB; **not V3 preview**. Session start UTC 2026-12-22 18:15:12.681 (22:15:12 UAE). Sanitized summary `sanitized-live-metrics.json` includes per-stage navigation-relative snapshot timestamps (ms), exact sampled rAF statistics and explicit harness predicate misses. No source/model/runtime modification or deployment.

Stable production bare URL only; Chrome isolated private profile, 1360x850, hardware ANGLE Intel Iris Xe D3D11. No production mutation, no alias/key changes, no second cold run, no actual physical phone. One sampled run, request stages attributed by active transition label; screenshot times upper bound, not exact first pixel or full animation settling. Local raw run `audit.json` is retained privately; archive contains only allowlisted derived summary and compact contact sheet. Raw browser profile and raw network logs are excluded. No URLs with query credentials retained.

| Action | UI/ready proxy | Sampled visual / observation |
|---|---:|---|
| Bare URL cold native Maps3D | 24.016s | Authored visible `00-cold-map.png`; 926 keyhole tile200, 16 Maps API200; V4 full20,245,304 B raw, encoded~20.125MB transfer1.480s after range131072/95ms |
| Show Google Original | 16ms | Original photogrammetry visible808ms, no new tile responses in stage. This is NOT separate 2D/standard Maps: top and dock still explicitly Maps3D; normal map control absent |
| Original Maps→Building | 6.207s canvas/route proxy | visible6.719s; plain GLB11.112MB transferred0.611s, AO126KB/177ms, overlay160KB/59ms, 7 same-origin HTTP200; sampled RAF max4.1497s and p95133.6ms, evidence of non-network stall |
| Front / Entrance / Roof / Canal | 9 / 4 / 3 / 5ms route | sampled0.452 / 0.856 / 0.596 / 0.549s, no new network; exact full camera settling unmeasured |
| Overview | predicate expected overview, route actual `building` | Screenshot correct selected Overview (not UX failure); harness timeout-biased timing, don't claim exact |
| Morning / Golden / Night / Noon | 4 / 7 / 5 / 8ms | Sampled0.541 / 0.576 / 0.424 / 0.450s, no new network |
| Building Share | 259ms | Copied toast visible725ms, no share sent externally. Clipboard round-trip not tested |
| Info | matcher expected wrong text | actual screenshot panel opened; close observed; timings unreliable |
| Building→LowerGF dollhouse | 1.273s canvas/route | fully furnished dollhouse sampled4.223s, 32 same-origin200; plant bin 2.986MB/697ms, other named furniture bin/glb small. RAF max682.9ms |
| Walk | route arrived G.13 lounge; criterion failed wrong expected Orbit label | actual visible G.13 lounge + Exit Walk button in screenshot19.333s after click; exact first usable frame not measured. RAF p95 700ms, max7.667s |
| Interior Share | 1.684s toast | sampled2.651s, RAF p95 600.1ms, max9.733s; visible `Copied` |
| Browse floors/rooms | 60ms DOM proxy | full directory modal visible627ms (`browse-spaces.png`) |
| End | Runtime.evaluate timeout | harness stopped, closed private Chrome, no retry. Walk/Share stalls and timeout are real evidence but exact engine/GPU/CPU cause not established. |

Cold/original idle RAF medians16.7ms, p95~17ms. Building first mount has >4s rAF gap despite low transfer; later presets smooth. Walk input response and sustained frame scheduling are concerning, with 7–10s sampled RAF gaps and later timeout. Trace main-thread long task, GPU submission/shader compile, scene transition disposal/layout and Walk scheduling separately; avoid attributing solely to network or making unsupported actual FPS claims. One single-run desktop is not statistically stable. No quota/auth error; two favicon404 and outerCoordinates deprecation warnings only. Native actual screenshot still shows old black carvings and excessive amber windows (separate review fixes not live); old model side/rear geometry known from audit.

**NOT TESTED / HOLD:** warm reverse Building return, Building→Maps reverse (no second native load per scope), separate 2D Maps absent, street-level/route controls, mobile cold/warm/touch/pinch, actual physical phone, actual character movement/orbit, all apartment/detail/furniture toggles, G.13 explicit button (matcher missed G.13 View), zoom/exit button (matcher missed actual Exit Walk), other floor/room and 2D Plan&CAD controls. Not a full all-buttons PASS. One narrow actual session retained only in local QA folder; do not expose profile. Hardware slot released.
