# Event-driven harness actual rolled-back baseline trial PASS
**Verified current live baseline (root):** 252c4517e5b141bf3dd29cc6f89ca5688635904f / dpl_17tied8YjVM15ppHXdiWiNR5QTn4 at authorized stable public domain. NOT candidate db49256/e8057217. No deployment, source, model, key, alias or rollback changes. One desktop then one mobile-emulated read-only session, no retries. Both automated PENDING_VISUAL_REVIEW outcomes manually inspected and PASS for this scope. Browser processes ended. No physical phone/cellular claim.

Desktop run initiated 2026-12-22 19:58:33 UTC, 1360x850 DPR1; mobile 390x844 DPR1 touch coarse pointer on same laptop desktop GPU initiated 19:59:53.443 UTC. Fresh private Chrome profiles. Exact bare URL project default both. Baseline mode guarded by exact commit+deployment identity; no diagnostic query flags, no shader compile mark expected. Baseline Building metric is DOM data-scene-ready marker plus two RAF scheduling proxy, not candidate's actual instrumented model-render mark. App event bindings and independently observed Network avoid prior 18s CDP poll timeout. 120s hard per mode. Synthetic 5/5 and JS static syntax passed prior to trial.

| Measured action | Desktop | Mobile emulated |
|---|---:|---:|
| Full elapsed from harness launch | 51.913s | 39.792s |
| Bare project native steady from navigation | 24.799s | 22.093s |
| First 100-tile sampled loading guard elapsed incl startup | 9.975s | 10.948s |
| Bare project actual screenshot elapsed incl startup | 26.857s | 24.024s |
| Google Original UI only | 0.103s | not attempted |
| Building canvas mount | 1.112s | 1.398s |
| Building baseline ready+2RAF proxy | 7.130s | 7.148s |
| Building screenshot elapsed incl startup | 35.771s | 31.409s |
| Entrance touch acknowledgement | not attempted | 0.063s |
| Return Maps UI | 0.131s | 0.137s |
| Return native steady from click | 11.403s | 5.942s |
| Project custom reselect UI | 0.064s | already selected |
| Full native visual after return | Google Original then actual custom reselected | actual custom restored |

Both 100-tile early samples show expected loading guard—not treated as blank failure. All steady and transition screenshots visually inspected: baseline custom native project with familiar older amber glazing and black ornamental details, Google Original roof tower/hoarding, intact standalone Building, desktop returns Original then reselects actual project; mobile returns custom. Mobile actual touch selects Entrance, verified native two-touch spread visibly enlarges doorway with no navigation error. No image-quality upgrade claim, same existing building. Screenshot samples are proof of particular frames only and not exact first paint. No separate 2D map button, no interior/share or broad TOD/preset test, no repeated duration averages.

## Transport
Desktop bare native API16 and tiles919 status200, 20,125,573 encoded full V4 body (+131,362 range). Building stage plain encoded11,112,002 in0.950s, AO126,306 + JSON794, overlay159,798. Return native API4 tiles923 status200; project reselect V4 range/full only133 encoded bytes (cache/header-level). Mobile bare API16 tiles509 status200; 20,125,541 encoded full V4 body (+131,385 range). Building plain encoded11,112,016 in0.924s, AO126,277 + JSON794, overlay159,798. Return native API4 tiles375 status200, V4 range/full only156 encoded bytes. Two favicon404 each, zero runtime-exception/console-error or auth/quota detected; no unexpected response failures. No raw API keys, query strings, private browser profiles or full console logs archived.

**Decision:** Event-driven harness completes both actual baseline modes without poll timeout, and can distinguish early loading from steady visual. Prior candidate deployment remains rolled back; future exact candidate release requires fresh direct approval/READY and its own measured acceptance. Do not infer candidate live performance or app cause from baseline-only trial. This is QA process evidence, not production rollout authorization.

Artifacts: desktop-sanitized.json, mobile-sanitized.json (runner's sanitized event and network metrics); desktop-contact.jpg/mobile-contact.jpg (reduced images of actual screenshots). Baseline-only runner enhancement exact guard and ready+two-RAF proxy remains in separate QA branch; no app/runtime code changed.
