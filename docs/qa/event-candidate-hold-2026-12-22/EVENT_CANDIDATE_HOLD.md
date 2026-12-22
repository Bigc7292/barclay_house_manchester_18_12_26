# Re-promotion desktop acceptance HOLD: verified encoding regression
Root confirmed active production e8057217d465e0283bbd72a9529979e2c1c518af / dpl_8wV2D9sZ9bZ98phL38hBtH5LbgG7 for this bounded run. Verified app tree equivalent to db492560a80f46a956ac6672b60e29d32bb9ea05 apart from release note. Separate baseline trial 252c451 had desktop and mobile PASS, same proven harness. Root subsequently verified rollback to known READY baseline after finding UI regression; no further public requests or mobile test.

UTC 2026-12-22 20:13:50, one desktop hardware session, 1360x850 DPR1, private fresh profile, exact public bare default followed by same-document diagnostic opt-in after native sample. No retries. Completion in36.408s (120s hard maximum). Observer produced actual screenshots. Early 100-tile sample shows normal loading guard, not blank failure. Desktop functional path and compile outcome passed; human screenshot inspection revealed string corruption. STOP file written but completed sequence had already ended. Browser closed, mobile not attempted. No deployment or rollback by test agent.

| Metric | Prior baseline | Live candidate |
|---|---:|---:|
| Bare native steady from navigation | 24.799s | 20.866s |
| Google Original UI | 103ms | 37ms |
| Building canvas mount | 1.112s | 1.160s |
| Building ready+2RAF proxy / actual instrumented submit+2RAF | 7.130s proxy | 4.503s actual mark |
| Return native UI | 131ms | 136ms |
| Return native steady | 11.403s | 5.504s |
| Project reselect UI | 64ms | 87ms |
| End-to-end | 51.913s | 36.408s |

Do not claim causal speedup from differently instrumented Building endpoints, native tiles or small timing samples; independent exact local app A/B remains stronger. Candidate compile enabled true, desktop true, KHR extension true, outcome compiled. Mark capability26125.8ms, compile-end26749.1ms, actual first post-two-RAF26945.1ms from navigation timeline. Candidate native initial tile200×914, Maps API200×16; return tiles932, API4; no runtime/console errors, no auth/quota, only 2 favicon404. Native V4 same path full transfer20,125,532 encoded bytes, initial range131,393; project reselect only162 encoded bytes from cache/header-level. Building plain encoded11,112,006 in1.977s, AO126254, layout840, overlay159798. Screenshots native custom, Google Original, Building, return Original then custom reselect visually confirmed. Known older native carvings/lighting unchanged.

## Actual visual failure and exact cause (source UTF-8)
Building screenshot visibly corrupts separator characters near project label and drag/pinch instruction; unchanged geometry appears intact. Baseline versus candidate same Building Overview full image comparison 3422 pixels changed; 3309 changes inside two label regions x0–399/y70–129 and x480–899/y730–774. Remaining113 localized pixels not claimed exact matching. Cropped comparison attached. The precise source change is unrelated to intended speed-only patch. UTF-8 decoded via Python bytes to avoid Windows console double interpretation. Root confirmed deployed app tree matches local db492560; baseline and local tested source byte diffs:
| Baseline line | Candidate line | Original exact Unicode | Corrupted code points |
|---|---|---|---|
| 50 | 52 | Loading Barclay House + U+2026 | U+00C3 U+00A2 U+00E2 U+201A U+00AC U+00C2 U+00A6 |
| 354 | 428 | Manchester [U+00B7] M1 5NG | U+00C3 U+201A U+00C2 U+00B7 |
| 359 | 433 | Project model [U+00B7] Roof heights provisional | same |
| 372 | 446 | Loading Barclay House + U+2026 | same 7-point ellipsis corruption |
| 387 | 461 | Drag to rotate [U+00B7] Scroll or pinch to zoom | same 4-point dot corruption |

These are the only five non-ASCII lines in this source file for respective commits; correction must restore exact baseline strings, not change other app code or assets. No correction by this verification agent. **NO-GO full candidate release** until encoding corrected and new candidate independently validated; not an optimization failure. Mobile gated out deliberately. No keys, query strings, private profiles or raw logs included. Root handles deployment/rollback. Archived artifacts: candidate-sanitized.json, candidate-desktop-contact.jpg, encoding-regression-crop.png.
