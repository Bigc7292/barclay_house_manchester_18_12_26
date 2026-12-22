# Single authorized native east-facing diagnostic — 22 Dec 2026

Scope: one isolated Chrome navigation to the temporarily approved stable domain, combined opt-in `nativeCombinedTrial=1&nativeScheduleTrace=1`, 390×844 CSS / DPR2 / mobile UA; hardware ANGLE Intel Iris Xe D3D11. No second visit, no reload, no in-page camera adjustment. Heading UI shows 315°. Parent restored original alias after CASE_DONE. No state/credential/key changes by this harness.

## Result

**Delivery/renderer gate PASS; visible 20-window count and speed HOLD.** Exact combined GLB /hybrid/native-combined-review/east-ab-lossless.glb returned 206 131,072 bytes Content-Range bytes 0-131071/18154576 followed by 200 of 18,154,576 bytes (browser decoded resource 18,154,576, no other hybrid requests). All 576 Google tile responses 200; no failed requests or auth errors; 2 nonblocking favicon 404, existing outerCoordinates deprecation warnings. No full asset SHA re-download (prior exact hosted SHA a0b3dda10cbd9c6175358a56c8f2d3679c261f40352efc955045a3253101e15c independently verified by parent).

## Visual evidence

`east.png` native 780×1688, SHA256 22efa3d71fded2137ca74f986bba6b2f9f0c1894bc1c958896798cba6c86b2b4. Crop x95..365 / y710..1470 (2× enlarged only) `east-notch-detail.png`, SHA256 8884eae39bbea180afcb718aa101941a0a8c9919244326438c02a7779ea4959c. Four stacked levels and two broad multi-pane groups per tier visible on dark inward-facing wall. These are not reliably the newly added 5×4 narrow return. On pale perpendicular wall to right only thin dark fragments on four tiers peek out; genuinely neighboring foreground white apartment block and vertical photogrammetric façade residual on near edge hide much of notch. Cannot count all five new groups on each floor. Vertical residual and black-looking wall/base are actual visual defects, cause not established. No proposed flattener widening, no geometry claims from occluded view. Do not use result as native visual full façade acceptance.

## One measured run (milliseconds after navigation, not causal speed claim)

| Event | ms |
|---|---:|
| Preflight start/end | 2165.5 / 2348.5 |
| Native model appended | 2372.6 |
| Initial city steady (not sufficient) | 32881.9 |
| Full native request start | 33962 |
| Full response end | 44621 |
| Transfer accepted | 45045.7 |
| Subsequent steady/on-ready | 52204 / 52205.4 |
| Guard removal observed | 54248 elapsed from visit |
| CASE_DONE duration incl screenshot/renderer probe | 57333 visit / 60865 process |

Append→native request 31.589s; native network transfer around 10.659s; response end→steady 7.583s. No causal speed benefit established from this geographically distinct cold view. Native SDK scheduling remains dominant and variable; packing alone is not a solution. Existing visual/black-carving gates separate.

Machine evidence `aggregate.json` SHA256 0754a901d7a8761e4b9de9400ad5531defdcbd6b408eefb60e39fb6841520302; artifact retains only sanitized host/path, response status/content lengths/range, and local timing marks; no raw credential/header dump. Harness SHA256 ff0b8ae9f1b90fdc407fe917f5544fb2e2be3676a839d66c3510c220f0727ea8. No further network activity requested.

Root verified original READY dpl_17tied8YjVM15ppHXdiWiNR5QTn4 restored 17:03Z and guard finished before deadline. No further native traffic. [Full screenshot](native-combined-east-only.png) | [notch crop](native-combined-east-notch-detail.png).
