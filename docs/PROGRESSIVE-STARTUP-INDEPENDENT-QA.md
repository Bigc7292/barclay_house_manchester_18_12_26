# BUG-MAP-001 — independent progressive first-content review gate

**GO isolated first-content improvement only; HOLD actual native Maps readiness, physical handset/cellular and production release.** Exact tested source `2632d61aa30d8189d5cf7671807db15b614ac0fe`, branch review/progressive-map-startup-2026-12-22. Worktree HEAD `acc967527d1e58ffd8658c83c11e5bf5050fa443` differs only addition `vercel.json` branch configuration; served existing compiled build without modification on private loopback 5385. No source/main/push/deployment changes.

## Independent actual compiled browser: JS deliberately held

390×844 Chrome headless CDP, exact compiled HTML/CSS/image; module JS requests withheld for six seconds with no canvas, external HTTPS blocked, no Google tiles. This is a deliberate pre-JS boot-shell test, **not actual Maps renderer or interactive Building result**, and timings are local laptop only. Screenshot visually shows labelled authentic model still, status and direct escape actions; no raw source image/Google image, no invented progress %, no fake city map. Screenshot `progressive-compiled-first-paint-proof.png` is render-only safe share. Raw local QA dated `compiled-boot-delay-2026-12-22T14-59-52-413Z/qa-report.json`.

| Route | Poster request / visible | First-content timing, local only |
|---|---|---|
| Bare/default custom Maps | 1 request, decoded visible, no canvas | Fresh responseStart149.5ms, WebP responseEnd206.8ms (27,250 decoded bytes), decoded sampled249.4ms, FCP296ms. |
| Custom Maps Night/street/externalReview=1 | 1 cached poster resource, visible, no canvas | responseStart13.2ms, cached resource end51.5ms, decoded sample125.4ms, FCP68ms. |
| Map with camera query | 1 cached poster resource, visible, no canvas | responseStart7.8ms, cached end44.2ms, decoded sampled118ms, FCP76ms. |
| Explicit Building entrance | zero poster resource, hidden | PASS |
| Lower GF G13 deep link | zero poster resource, hidden | PASS |
| Interior deep link | zero poster resource, hidden | PASS |
| Google Original deep link | zero poster resource, hidden | PASS |
| Legacy standalone map3d/canal route without camera/destination | zero poster resource, hidden | PASS |

Default pre-module shell has `role=status` text “Preparing Barclay House Maps 3D…” and labelled nav “Choose a view while Maps starts”; image caption explicit still/Noon even if target time Night, and alt indicates reconstructed project model. Direct links survive with JS withheld: Building sets `space=building`; Original sets `space=map3d&model=google`. Night/street/externalReview and camera context retained. Visual proof shows two actionable links, no canvas masquerading as live view. Direct escape links semantic/hrefs independently verified; actual app handoff/fallback behavior verified in existing agent React mock test (not repeated native traffic). No physical phone result from desktop emulation.

## Exact native V3 guard and fallback

Independent direct test of actual `createNativeReadinessGate`/`projectSceneReady` with native V3 expected **21,474,380 bytes** passed: HTTP206 131,072 bytes rejected, old production-sized full 20,245,304 rejected, earlier steady without transfer not ready, exact installed V3 full transfer received but no later steady not ready, only later `steady=true` makes ready; false steady clears gate; one-byte short rejected. 30,000/60,000 ms constants exact. Source `NativeBuilding` takes validated size from `preflightNativeAsset(url, signal)`, constructs gate with install timestamp and bytes, consumes ResourceTiming/steady event in order, reports transfer stage only on `hasTransfer`, then reveals. This is synthetic exact gate behavior, not evidence of live native renderer completion.

Existing integration agent evidence `REVIEW_PROGRESSIVE_STARTUP_2026-12-22/qa/boot-shell/map-failsafe-browser.json`: six React/Vite mock cases no errors, 1000/4500ms scaled test-only deadlines, real source remains 30s/60s. Covers poster until mock actual ready, hanging switches to Building, normal ready stays Maps, custom-to-Original stale timer does not redirect, API failure/missing key manual Building escape, same status and controls. Exact tested source reports TS/Vite/full tests and protected hashes passed. No duplicate live Maps load done by QA.

## P1 baseline and verdict

Previously measured public native actual Android emulation/Iris Xe: range preflight end2.020s, native steady33.2245s, dark guard absent by39.098s; no auth errors. Muse observed ~60s black phone wait. Current stable HTML/JS/CSS all <0.5s in command probes; native full transfer end/decode/actual first interactive still unmeasured. New compiled shell local FCP296ms and 27KB poster prove first visual improvement **in this local test**; do not subtract 296ms from native 33s and claim speed gain. Poster is not actual interactive Google Maps. Native renderer full load and physical cellular demand a separate approved-domain current-profile test when available; retain exact validated full transfer+steady readiness, no changes to keys/footprint/assets. Protected preview only; no production until Colin gates, actual Maps/phone and rollback confirmed.
