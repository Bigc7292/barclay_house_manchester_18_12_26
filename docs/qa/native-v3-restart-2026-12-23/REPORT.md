# Native V3 restart QA — 23 December 2026
Production identity read independently before test: main e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7; official alias https://barclayhousemanchestergf.vercel.app/ → dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48 READY. No production or API key change. One bounded desktop and one distinct mobile-emulation visit, not a repeated stress test. Test environment: Colin's Windows laptop Chrome, separate temporary browser profiles, no credentials or raw Maps imagery in this backup.

| Observable | Desktop 1360×850 | Mobile emulation 390×844 |
|---|---:|---:|
| Native GLB range HTTP206 | 196,608 B / 0.428s | 196,608 B / 0.085s |
| Native GLB full HTTP200 | 22,511,836 B / 11.849s | 22,511,836 B / 2.448s |
| Google tile HTTP200 | 905 | 520 |
| Maps HTTP200 | 16 | 16 |
| Native steady | **not observed**, 75.238s run HOLD | 29.313s |
| Screenshot after native steady | not reached | 31.806s |
| App/Google auth/quota/runtime errors | none observed | none observed |
| Two same-origin 404s | present, not identified as model | present, not identified as model |

Mobile screenshot visually inspected: actual custom V3 front visible with Google context, roof and window grids, guard cleared, header/Explore/Look and Move controls visible. Surface quality at distance is imperfect, and the roof enclosure remains a simplified dark block; no close detail, physical cellular or all-elevation PASS. Mobile pre-steady sample also captured at 13.917s. Desktop remained guard-active and never reached the native steady gate; no valid native camera elevation shot, and no exact native drawing-fidelity conclusion. DOM pose was 0/0/0 in observer even on successful mobile visual, so do not treat DOM property readings as verified camera pose. Browser samples are trial-dependent, not causal timing A/B. Older desktop historic verified shots remain intact.

Harness extends prior 24178fc native-all-elevation-corrected.mjs: remove same-street preset route wait; use native Look pad for relative target-heading actions, record observed pose if available; desktop timed out before these were reached. Mobile early compositor sample before steady then one front screenshot. The included script is review-only and contains no key; do not run repeatedly. Sanitized logs preserve measured events without full URLs or request secrets. Raw screenshots and isolated profiles remain local and not committed. No production changes. Next: matched early-header versus new center-action escape, and complete actual desktop elevation QA only after reliable native readiness. Physical-cellular and full elevation acceptance HOLD.

This branch is documentation and QA methodology only; do not merge to production.
