# Actual direct LowerGF pointer A/B — partial PASS; capture fallback HOLD

## Tested exact source and boundaries

Legacy feedback-only checkout `0b3b08ebb7ca445cc0846a4ecf388f9edecc14a0` vs owner-fix source `dfde34e22b89eec3d98eefd1cf59cfb3733f8adc` with QA checkpoint `7a8da7443dd321e4aac0159b29a7e78093834743`. As documented in the plan, the lowerGF-relevant source and assets at legacy vs feedback-only canonical are exact, with exterior V3 differences only. Candidate cache explicitly OFF; no shadow benchmark counters. Direct `g13_lounge`, Noon, `walk=1`, same 1360×850 desktop device scale 1. Actual Intel Iris Xe ANGLE Direct3D11 in separately launched isolated Chrome profiles; local-only Vite with 200 preflight and HTTPS blocked, no Google network. Both command sessions exit 0 and stopped owned browser/server. No production release or raw capture upload.

Both actual direct routes reached first frame and visible Walk joystick / Exit Walk. Baseline first ready 21,475ms, candidate 18,180ms. These are single ordered dev observations, not a measured speedup (no complete asset settling). Both initial screenshots show same G13 lounge pose and level -0.700; baseline still has fallback furniture, candidate loaded furniture, so do not claim matched pixel appearance. Each browser log had one generic 404 resource warning; no uncaught page exception logged. Scope only actual pointer behavior, not shadow performance or all controls.

| Check | Legacy | Owner-fix candidate |
| --- | --- | --- |
| trusted touch down events | 4 | 4 |
| initial marker and heading | (-6.30,0.60), -59° | (-6.30,0.60), -59° |
| first contact knob / marker | (0,-25) px, (-7.59,-0.03) | (0,-25) px, (-7.61,0.00) |
| second opposite contact | **reversed** knob to (0,+25), marker (-7.23,0.19) | **first retained** (0,-25), marker continued (-8.42,-0.49) |
| normal release | centered; sampled marker drifted (-7.02,0.32)→(-7.01,0.32) | centered; marker stable (-8.78,-0.70)→same |
| new contact | knob (0,-25), marker (-7.29,0.16) | knob (0,-25), marker (-9.30,-1.08) |
| explicit capture release then move | **HOLD/failure:** release call true; knob (2,-25), marker (-8.76,-0.85) | **HOLD/failure:** release call true; knob (2,-25), marker (-9.30,-1.17) |
| simulated window blur during new actual contact | **stale** (0,-25) knob | **centered** (0,0) knob |

Actual trusted pointer traces include both contacts and normal up/lostcapture. For the specifically manually released third contact, neither trace recorded a matching `lostpointercapture` event, even though the release API reported capture had existed and released. The old candidate's listener alone therefore does not robustly stop a subsequent move lacking capture. Physical phone and ordinary native tab blur remain untested; blur deliberately dispatched inside the browser. Candidate proves the second-contact ownership, normal release/stable marker, and simulated-blur corrections, but does not prove missing-capture recovery or speed.

Local screenshots retained in the independent `bh-lgf-pointer-direct-2026-12-23-{baseline,candidate}` folders. Exact initial SHA256 legacy `756a229f088e5606657f52942468c39e557d64b55180cbe7b8f6bb8f7bfbefd3` (993,211B); candidate `56fad0c650b51b376ce419908f0520ede1fc77715d619cc7942519908d786a22` (998,065B). After-touch legacy `edccbe6d3957483306d3fbb4950000016c69c015c2b7598917814e7364373854`, candidate `a419ab4a5af1949f0cc47b7fdb5bfd31d693ccdfa8b8c237e1ebffc8b16b13c6`. Raw images/browser profiles/room content not uploaded.

## New separately reversible narrow guard

Separate local branch `review/lgf-lost-capture-fallback-2026-12-23` based at approved backed-up `7a8da7443dd321e4aac0159b29a7e78093834743`. Confirm capture after setPointerCapture; ring move only updates the actual owner while `ring.hasPointerCapture(pointerId)` is true. Otherwise clear owner, knob and motion immediately, never silently reacquire capture. Window-capture-phase move/terminal event fallback handles an owner event delivered outside the ring if lostpointercapture was delayed or absent; cleanup removes exact listeners. Unrelated fingers remain ignored. Source-only logic unit test covers captured owner, missing capture reset, unrelated contacts and reclaim. Targeted combined suite 10/10 and explicit installed ambient TypeScript check PASS; prior 87/87 and normal build applied to the approved original branch, not this new incremental commit. No new browser result or production change claimed.

Next independent candidate-only trusted touch gate: same direct route and local-only cache-off mode, capture API pre/post `hasPointerCapture`, actual pointer event trace including each tracked contact's capture state and target, move once still over ring then once outside; verify the knob returns to center before pointerup and no sticky marker movement. If the browser unexpectedly reacquires capture, absence is not demonstrated; HOLD rather than claim a pass. This extra guard still needs actual browser slot and separate backup approval. Do not re-run the slow overview transition or publish production based on this partial test.
