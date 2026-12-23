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
