# Progressive mounting trial – baseline-only HOLD (fc49b26)

One Iris Xe D3D11 1360×850 Chrome session, loopback only, HTTP cache disabled and cleared. Baseline `lowerGfPerf=trace` procedural scene ready ~9.46s wall but then multiple stationary draw stalls. The 85s settle+800ms quiet gate expired: final snapshot all 177 insert notifications / 177 slot insert-end, 46 normalized masters, 174 clones, no load/insert errors, but not sufficient time to confirm quiet. **Mount opt-in route never run; no retry and no performance or visual-parity claim.** Initial/early/after Walk images baseline only; no stationary share/settled reset because halted.

Stationary render-return measurements (CPU/driver elapsed, collision zero) with visible tracked point lights changed between adjacent frames:

| Frame start ms | Lights previous→new | Program count previous→new | Render ms | Triangles last counter |
|---:|---:|---:|---:|---:|
| 10,552 | 5→8 | 27→45 | 14,639 | 650,652 |
| 27,170 | 8→11 | 50→66 | 16,348 | 762,892 |
| 43,656 | 11→14 | 68→86 | 20,616 | 842,608 |
| 68,582 | 14→20 | 92→103 | 17,161 | 1,917,434 |

Also 3,295ms initial draw and 1,237ms render with 14→14 lights, so not every stall tracks light count; geometry/texture/program changes also contribute. No isolated shader/driver causality asserted. Actual telemetry makes successive async light-count changes a high-priority hypothesis, especially zero-intensity but visible lamp/TV bounce additions. Final full draw not verified quiet. Runtime/asset writes unchanged, no production/phone/Maps, no CDP retry. Five-lock verifier passed. Progressive mount pacing remains isolated and unvalidated; next narrowly test pre-reserved exact light slots with same physical lights, shadow semantics, positions and final material behaviors preserved, without enabling queue.
