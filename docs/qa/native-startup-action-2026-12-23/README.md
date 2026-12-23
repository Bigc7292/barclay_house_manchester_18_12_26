# Native Maps startup action — review-only, 23 Dec 2026

Baseline: exact production main `e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7`, dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48. Separate review worktree/branch, not a hosted deployment. Rollback is to the unchanged baseline.

## Change and limits
- The existing project startup guard immediately offers an accessible **Open standalone Building now** button. It delegates to the same mutually exclusive `switchMode('map3d', true)` route as the existing header Building action.
- Guard visibility and native exact-transfer + steady readiness are unchanged. After the existing 30-second delay, Google original fallback also appears, independently. No parallel renderer/preload, no shortened timer or manufactured ready state; existing NativeBuilding teardown remains unchanged.
- This is an actionable alternative to waiting, not a claimed GPU/native startup speed improvement. The existing header also works as a potential escape; measured button discovery, input dispatch, route feedback and usable renderer timing must be considered separately.
- No asset, key, flattener, camera, protected channel or Cline source changed.

## Source gate
- Focused rendered-markup / click-contract / readiness tests 4/4.
- Full suite 81/81 including previous 78 tests; explicit Google/node/Vite ambient typecheck passed; full normal Vite build passed (existing >500 KiB chunk/config-loader warnings only).
- Five protected SHA-256 locks matched canonical manifest; native V3 pack remains 22,511,836 bytes, sha256 6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03. Git reports zero public asset modifications.
- Browser-only A/B harness prepared, syntax checked. Local candidate sentinel build (1,574,868 bytes across 13 JS/CSS files + index) is not deployed. For actual matched native QA, harness intercepts only candidate app documents/scripts/styles on the *same* approved live origin; uses the exact browser-public existing key only in memory and strips any secret-bearing payloads from evidence. No key saved, logged, widened or sent elsewhere. The profile is not archived; outputs use only approved paths/host groups/statuses, timing, screenshots and placeholder bundle hashes. Asset requests use the normal production server.
- Run only under exclusive browser/GPU slot and separately re-verify exact alias. Harness uses trusted pointer input, records early guard, input→trusted click, route feedback, actual view readiness + two RAF, overlap states, and no-click native steady. Compare baseline-tap to candidate-tap; no-click candidate separately. Actual browser result pending, release HOLD.

Candidate QA build:
```powershell
$env:VITE_GOOGLE_MAPS_API_KEY='QA_LOCAL_PRODUCTION_ORIGIN_KEY_SENTINEL'
node --input-type=module -e "import {build} from 'vite'; await build({build:{outDir:'dist-qa',copyPublicDir:false,emptyOutDir:false}})"
```

Actual local harness requires explicit approval and unique new output path outside repository:
```
node docs/qa/native-startup-action-2026-12-23/native-startup-guard-ab.mjs --approved=yes --commit=e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7 --deployment=dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48 --case=baseline-tap --out=<unique local directory> --port=<free>
```

Candidate-tap and candidate-native use separate output/port. Optional --mobile=yes for touch. Browser screenshot may be pending despite successful input/renderer evidence; inspect before claiming visual PASS.

## Actual bounded desktop A/B — 23 Dec, resumed laptop
Both runs used the current exact live production alias/commit, the same 1360×850 desktop headless hardware browser and unique cold profiles. Baseline was actual production HTML/scripts. Candidate was the exact locally built review code with the existing API key supplied in-memory only under the same production origin. The 13 candidate JS/CSS assets were compiled normally; requested candidate files were intercepted with byte lengths and SHA256 in the sanitized record; the one sentinel-bearing bundle is identified by pre-substitution SHA256 d404856166e55aaae99e43732dff18c4856b6e1de52f61f907851acea288bec9. The actual asset loading used production origin unchanged. No change to deployment/event keys.

| metric | live header Building | review guard action |
|---|---:|---:|
| initial map+guard observed after navigation | 1,043 ms | 908 ms |
| guard observed→trusted input dispatch | 34 ms | 26 ms |
| button hitbox | 62.7 × 24 px | 235.1 × 44 px |
| input dispatch→trusted click | 12 ms | 9 ms |
| input→native DOM unmount + Building route/preview feedback | 560 ms | 322 ms |
| input→standalone ready + two animation frames | 8,877 ms | 4,640 ms |
| observed simultaneous native/standalone renderer states | 0 | 0 |
| visible standalone canvases at ready | 1 | 1 |
| frame gaps overall p95 / max | 17.1 / 1,183 ms | 33.5 / 666.6 ms |
| subsequent Google-host requests after native DOM unmount | 0 | 7 |

Both actual trusted button actions passed, before the 30-second fallback; guard status was loading, not ready. In both measured states, map DOM was removed before the standalone canvas appeared; exactly one standalone canvas at ready. The candidate had seven residual Google-host requests during SDK script/library loading after DOM unmount, so we don't equate DOM teardown with cancellation of all global Google SDK activity. Neither trial reached native model preflight/full transfer or tile download before leaving Maps. This does not test cancellation after the native model starts transferring or input during a long main-thread stall. Both trials had identical status counts (20 site 200, 2 site 404 of unidentified non-model assets, 8 Maps API 200, fonts 200) and zero logged runtime/console/auth/quota errors. No claim of zero HTTP errors. Standalone actual screenshots show the same Noon Overview, correct V3. Independent RGB comparison differs by only 16 of 1,156,000 pixels; max channel delta16/255, mean absolute delta0.0000588235/255; no visible appearance difference. Raw profiles, Google keys, request URLs and credentials not backed up.

This was a single ordered pair, local candidate code transport rather than hosted asset delivery, with cache/CDN/GPU variability. The observed 4.640 vs 8.877 second Building endpoint is not a causal/reproducible speed win for this UI-only change. PASS as an early escape UX proof; **HOLD native freeze/steady and release speed claim**. Separate exact live V3 baseline measured by root showed desktop 75.238s still no steady (905 Google tiles 200; exact 22,511,836 native body); separate mobile 390×844 native front reached steady29.313s (520 tiles200, same exact full native body). These are separate baseline trials, not candidates. No no-click candidate or mobile candidate tap repeated per exclusive slot scope. More actual native startup optimization, mobile touch and post-stall click QA and release approval remain separate release gates. No live changes.
