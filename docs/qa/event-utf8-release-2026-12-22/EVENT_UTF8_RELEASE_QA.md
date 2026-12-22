# Corrected public performance-only release: desktop and mobile-emulated actual acceptance PASS
Root verified active public alias exact **d1eba2b7eed58e73b688eaf526a6590a2f371bb9 / dpl_7gNKLfThJYCo5G1pYQsHwDxaGogz**, five-line UTF-8 correction, deployed Exterior source blob matches independently tested local bc2e3e7. Previous candidate e805721 was rolled back because of corrupted labels. This trial uses the proved event-driven harness and previous exact rolled-back baseline 252c451 comparisons. One fresh Chrome desktop then mobile-emulated profile; no retries. Actual visual inspection completed; auto-harness pending-review result is human PASS within measured scope.

UTC 2026-12-22 20:24:04 desktop 1360x850 DPR1 and 20:25:29 mobile 390x844 DPR1 coarse/touch, same physical laptop class, not a physical phone. No separate sign-in or query at bare startup. Same-document exteriorPerf=1 diagnostic added only after initial native screenshots, no model/release URL override. Overall 120s watchdog per mode; both completed. Browser closed and no further public calls.

| Actual action (ms) | Baseline desktop | Corrected live desktop | Baseline touch emulated | Corrected live touch emulated |
|---|---:|---:|---:|---:|
| End-to-end harness elapsed | 51913 | 55801 | 39792 | 39176 |
| Bare default native project steady | 24799 | 33709 | 22093 | 22293 |
| Google Original UI | 103 | 109 | n/a | n/a |
| Building canvas mount | 1112 | 1309 | 1398 | 1185 |
| Building baseline ready+2RAF proxy / corrected actual model+2RAF | 7130 | 5057 | 7148 | 6294 |
| Entrance touch UI | n/a | n/a | 63 | 287 |
| Return native Maps UI | 131 | 165 | 137 | 136 |
| Return native steady | 11403 | 10055 | 5942 | 6654 |
| Native custom project reselect UI | 64 | 232 | already custom | already custom |

Different Building measurement boundaries on baseline and candidate; cannot claim precisely equal speed measurement. Independent local old-model A/B documented separately (52.5% actual +2RAF improvement). Live native timings single samples with network variation; desktop native body encoded20,125,513 arrived in9.662s versus baseline1.379s, despite same asset size. No causal implication regarding native speed. Desktop actual Building KHR desktop true, extension true, enabled true, compile outcome compiled; capability mark39561.8ms, compile end40343.1ms, first post-two-RAF40786.7ms. Mobile desktop=false, extension=false (not probed), enabled=false correctly; actual post-two-RAF28830.5ms. Desktop actual initial custom -> Google Original -> native->Building -> return Google Original -> custom reselect; each visual checked. Mobile actual native -> Building -> trusted Entrance -> two-finger spread visibly zooms -> native custom return, all visible. Actual app labels in Building Overview, Entrance, pinch screenshots clean and readable. The loading/ retry texts are verified exact from strict source byte test, not intentionally error-induced at live site.

## Full actual screenshot comparisons against rolled-back baseline
Identical dimensions and same sampled camera/preset. Desktop 1,156,000 pixels per image; mobile 329,160. Count of any RGB channel difference:
| View | Desktop changed | Mobile changed |
|---|---:|---:|
| Bare custom Maps | **0** | **0** |
| Google Original | **0** | not selected |
| Building Overview | 8, max RGB19/18/16 | 91, max RGB25/23/19 |
| Entrance | not selected | 15, max RGB4/6/8 |
| Pinch zoom | not selected | **0** |
| Maps return (Original desktop/custom mobile) | **0** | **0** |
| Custom reselect | **0** | already selected |

Only small local Building edge variation (desktop 8 x599–782/y561–612; mobile 91 x149–316/y436–518, Entrance 15 x54–236/y229–281), outside label areas. No visible text, geometry, glazing, material or surroundings drift. The existing older native model/carving shortcomings remain unchanged by speed-only release; not a realism upgrade.

## Transport / errors
Desktop Maps API200 16 cold /4 return, tiles913/934; mobile16/4 and tile517/523. All successful. Two expected favicon404 each; empty runtime/console errors, no quota/auth or blank at steady. Cold native desktop V4 range131,371B and full20,125,513B encoded; Building plain11,111,947 in1.783s; AO126254, layout840 and overlay159798. Project reselect range/full 156 encoded bytes (cache/header-level). Mobile native range131,383 and full20,125,530 in1.376s, Building plain11,111,932 in1.596s; AO126254, layout888, overlay159798; native custom return range/full155 bytes. No extra tests or network calls. No secrets or private profiles archived.

**GO corrected production within this tested scope.** Physical cellphone and cellular, interiors/share, all lighting/presets, unrelated features and photorealism remain outside this gate. No source/model edits, push, deploy, rollback or changes by QA tester. Root owns release decision. Two sanitized metrics and contact sheets archived. Screenshot timings are samples; native steady and actual Building +2RAF mark are scheduling/renderer proxies, not exact GPU paint completion.
