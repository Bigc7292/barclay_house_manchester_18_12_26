# G.13 real hardware controls and latency audit — 24 December 2026

**Decision: HOLD for responsiveness and complete interaction acceptance.** This is an evidence-only audit; no feature, renderer, asset, production deployment or existing branch was modified by the audit.

## Scope and method

- Exact audited commit: `f3f25741360d3533b91a64ae9c7fb7da693d2e49`, built locally from the protected G.13 review.
- Route: `/?space=lowergf&preset=g13_lounge&tod=noon&model=project&unit=g13&walk=1&lowerGfDock=1&interiorHud=1&g13ModernSofaReview=1&g13LinenReview=1&g13DarkLinenReview=1&g13GroundingReview=1&g13Seat=1`. Plaster, warmup and priority flags were absent. No audio selected or played.
- Chromium/Playwright using an actual Intel Iris Xe D3D11 renderer, laptop viewport 1280×720 and emulated touch portrait 390×844. No physical handset test; no other units, Maps, paid endpoints, or production traffic.
- Trusted Playwright mouse and keyboard, touchscreen taps, and CDP touch events. No programmatic camera injection. Sampled real event timestamps/dispatch, DOM labels and route, long tasks, animation-frame gaps, camera matrices and WebGL draw calls. No heavy performance trace. The first sampled GL draw is not a verified compositor paint and may precede a handler's state change.
- 250.084 seconds bounded combined run. Initial ready condition at 2.788s laptop / 6.389s mobile with 14 / 4 requests outstanding, respectively. Local HTTP 200: 155 laptop, 154 mobile. No uncaught application page exceptions; two deliberately blocked external font requests produced console resource errors.
- 91 attempted checks: laptop 45 (30 observed, 15 HOLD); mobile 46 (28 observed, 18 HOLD). "Observed" means the specified state/pose or trusted hit was captured, depending on the check; it is **not** a full feature PASS.

## 1. Executive summary

The user's reported issue is delayed response, not necessarily stuck controls. During startup, several trusted control taps were followed by major scheduling stalls; once settled, many controls changed state in tens of milliseconds. Route transitions also stalled after asset transfers ended. Do not change input ownership broadly before isolating this rendering/scheduling pressure. Sustained joystick sticking was not demonstrated in this bounded run. Seating is tracked separately and was intentionally not repeated here.

Top three proposed wins: (1) investigate early long tasks and spread nonessential loading/upload/setup work without reducing quality; (2) isolate expensive route transitions even with zero pending transfers; (3) instrument first actual presentation of a changed state and retest all HOLD paths, including physical mobile.

## 2. Bug ledger and observed evidence

| ID | Severity | Reproduction / state | Evidence | Hypothesis / limitation |
| --- | --- | --- | --- | --- |
| LAT-01 | P1 | Fresh G.13 lounge, use TV and Lamp before initial resources settle | Laptop TV steps 11.024 / 11.717 / 15.856s ended with sampling timeouts; the last of those did not reach a confirmed click. Later TV tap pointerdown queued 68.5ms; click dispatch ~0.7ms and handler ~7.5ms, label changed ~90ms after click, Event Timing duration 144ms, with subsequent tasks 618/1731ms. Early Lamp click dispatch ~0.6ms and processing ~2.4ms, label changed ~34ms after click, then 1286ms task and 1300ms frame gap. | Actual scheduler/render pressure measured; no proof of a particular shader, asset or renderer root cause. Step durations include harness wait/timeouts and are not direct click-to-paint timings. |
| LAT-02 | P1 | Same route, portrait touch emulation, initial TV sequence | TV on / next / next / off total steps 5.015 / 1.958 / 2.054 / 3.344s. Main-thread tasks up to 3312 / 659 / 1259 / 2233ms. RAF gaps up to 3333.5 / 666.7 / 1266.7 / 299.9ms. Initial pending/completed counters 4/15, 4/52, 0/99, 6/123. | A state change observed on some steps does not imply smooth visible response; no specific asset causality established. |
| LAT-03 | P1 | Settled lounge/kitchen, switch room presets and Exit Walk; mobile Previous/Next and Orbit drag | Laptop Kitchen attempted hit then state sample timeout (10.915s), subsequent bedroom samples timeout (10.017/9.195s); kitchen route eventually observed. Exit Walk trusted hit followed by timeout (10.826s). Mobile previous/next steps 14.210/10.012s and Orbit drag 12.518s interrupted by timeouts. All had zero pending local asset requests at step start. | Delays persist without in-flight transfers. Not every click after a timed-out pre-step was delivered; these are HOLD, not confirmed broken controls. |
| QA-01 | HOLD | Door open/close, compact room controls, inspection/cut/sun/measure, mobile plan modal, mobile end-of-run Enter Walk | Trusted door clicks captured but animation not proved; some controls absent in tested compact/default Explore state or locator failed. | Untested or incompletely observed, not defect counts. One mobile Orbit pinch encountered CDP "Must send a TouchStart first" after an interrupted drag; harness sequencing caveat, not app defect. |

No screenshot-based cause is asserted; detailed raw traces and captures are intentionally not committed. The severity counts identify three P1 timing findings, not 33 distinct bugs; no P0 demonstrated in this limited audit, no P2 scored.

## 3. Speed and bottleneck report

Sampled first state difference and first GL draw after first trusted input reference, in milliseconds:

| Settled interaction | Laptop state / draw | Touch state / draw |
| --- | ---: | ---: |
| Lamp toggle / restore | HOLD early sequence | 13.8 / 19.5; 46.9 / 18.0 |
| Main light toggle / restore | 63.4 / 33.3; 64.5 / 34.6 | 14.7 / 19.7; 47.0 / 18.5 |
| Curtains toggle / restore | 46.3 / 33.9; 64.0 / 34.2 | 31.0 / 20.0; 30.6 / 18.4 |
| Hide / show HUD | 59.7 / 38.4; 78.0 / 60.7 | 10.6 / 16.3; 79.6 / 51.0 |
| Expand mini-map | 27.2 / not sampled | 47.3 / not sampled |
| Previous / next point | 61.5 / 73.1; 44.1 / 50.5 | HOLD as above |
| 2D plan / Escape | 27.8 / not sampled; 28.7 / not sampled | HOLD locator |

First sampled state may include a pre-click focus/route change; these values are not verified click-to-visible-paint latency. The settled light/curtain/HUD timings are encouraging; the multi-second scheduler gaps are not. Source review found TV/Lamp/Curtain state handlers request rendering; asset/texture completion also requests rendering. Those observations justify a focused profiling comparison, not a proven shader/asset diagnosis. No continuous FPS or GPU timing claim is made.

## 4. UX findings

- Joystick held/released/outside and mobile cancellation captured trusted pointer events, with walk view changes and stabilized pose. Mobile cancellation had a residual ~0.7mm matrix-translation change over the later 500ms sample; not proof of sustained sticking. Keyboard repeat/release and walk drag/pinch changed observed pose. Blur test with no movement is inconclusive.
- Independently collapsing and expanding mini-map and global HUD was observed; actual compact room dock expansion and all professional controls still require walkthrough.
- Laptop 2D Plan/CAD modal opened and escaped. Mobile compact modal, orbit sequence and reentry were not accepted. Retain current controls and verify focus, hit targets, and actual visual response rather than relying on button presence.

## 5. Prioritized action plan

1. Quick wins: keep controls visible/responsive during load; trace discrete trusted input to state and actual changed frame; defer or yield optional work only after matched visual/correctness comparison. Next verify room transitions at fully settled zero-pending state.
2. Architectural investigation: bounded per-phase CPU/frame/GPU measurements isolate asset preparation, uploads, shader compilation, draw cost and route reconfiguration. Compare one intervention at a time against the exact review under matched camera/lighting, preserve rollback anchors and visual/material parity.
3. Retest real laptop and physical mobile including startup/settled controls, drag/pinch/cancel/blur, door animation, Walk↔Orbit, room navigation, retractables and modal focus. No rollout on these incomplete checks; validate seating separately and obtain release sign-off.

Audit-only. No fix is represented as approved, implemented or released by this report.
