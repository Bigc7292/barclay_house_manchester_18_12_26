# Standalone Apt 02/03 startup admission review — 25 Dec 2026

**Private/reversible source candidate; native browser timing and acceptance HOLD.** Parent `17ce9b49b08da6d2c34e39081d457875cd494c1c`; exact remote backup `backup/standalone-startup-17ce9b4-2026-12-25`. Neither main nor the public alias changed. Separate from `review/standalone-default-release-2026-12-25` (physical V5/V6 release HOLD) and from the shader/zero-point speed lane.

## Actual evidence and hypothesis

The standalone source uses `/twobed_v5.glb` (2,678,796 bytes) or `/twobed_v5_m.glb` (2,231,240 bytes) and a later four-active-model FIFO shared asset queue. The no-flag native physical-release candidate 3c4a46b previously timed out before settled Walk: at 87.907 seconds, 113 response records and four requests still pending, no app exception or failed request. Of 143 paths from the earlier V6 actual fixture, 30 donor paths had not appeared (plant maps, mirror/cabinet resources, office and bathroom GLBs); the observer did not record the four exact pending paths or long-task attribution. This is evidence of incomplete loading, not proof of a particular shader or queue bottleneck. The independent named-door rollback attempt also timed out at 95.366 seconds, 130 successful responses; no functional rollback pass. These earlier runs use a different physical candidate, not this startup candidate.

`src/App.tsx` Guided Gallery routes `GalleryCatalogue` Apt 02/03 → `3D / Orbit` through the existing `handleSelectTwoBedFromDrawer`, `space=interior&preset=interior&walk=0`, mounting the same lazy `ThreeBarclayViewer`. It does not swap the unit model. Presentation owns `pointer-events:none` on canvas and hides native HUD; pausing playback is not exiting Presentation. This is deliberately unchanged and must not be mistaken for an unresponsive Explore canvas. Existing TV procedural screen mounts synchronously; in Walk local-audio mode TV requires the visitor to choose authorized audio, while Orbit uses existing silent visual channels.

## Candidate

`standaloneStartupReview=1` is explicit review only; absent/zero, malformed, duplicate or encoded override and `interiorRelease=0` retain the legacy path. No default change. Source setup callbacks route through existing `createLowerGfInitRenderGate` until shell preparation (including native TV, curtains, existing collision geometry, original visual fallbacks) completes. No empty pre-shell RAF is scheduled; actual `renderer.render(scene,camera)` must return before `data-scene-ready=true` and HUD exposure. This is a first rendered shell signal, not GPU-completion or all-furnishings proof. Existing shader, material, lights, camera, collision conditions and asset payloads remain unchanged.

Only three explicit **noncollidable** artwork source IDs (`tb_art_living`, `tb_bed1_art`, `tb_bed2_art`) already having an immediate procedural fallback are deferred. The existing `mountFurnishingSlot` still creates its slot and existing fallback immediately. It invokes normalized model loading only two RAF boundaries after the first real draw, then one job per frame; original legacy hide/fallback policy is untouched. No plants, mirrors, lamps, appliances, furniture, doors or TV are deferred. Existing plant-foliage fallback logic also applies to art in the baseline, so no claim is made that loaded art donor becomes visible; the candidate does not change that legacy behavior. The shared loader optional hooks preserve the old immediate call path for every other caller. Progress counts actual unique model-slot terminal outcomes (success or failure), not a fabricated timer; `data-standalone-details=loaded:failed:total` and a non-blocking status distinguish remaining or unavailable details. It does not imply all successful donors are visibly distinct. Unmount cancels queued admissions and ignores stale outcomes.

## Native release gate (not yet run)

- Cold desktop and laptop A/B exact same candidate build with `standaloneStartupReview=0` vs `=1`, fresh contexts and storage, same native D3D11 GPU. Start from Guided Gallery building route, select Apartments → Apt 02/03 → 3D / Orbit; capture actual route and click timestamps, first meaningful nonempty dollhouse frame, first trusted orbit and Walk inputs, native camera pose changes, TV visual channel in Orbit, existing collision safety/door access in Walk, and all donor settle status/failed paths. Compare visual settled screenshots and original shadow/mirror/collision/asset identity. Repeat direct URL `/?space=interior&model=project&tod=noon&preset=interior&walk=0&standaloneStartupReview=1` and mobile separately. No native Google/Muse/other unit changes.
- Record actual render-return/RAF and long task timeline, request waterfall, first interactive frame and settled total; do not mark a pass from DOM flag alone. Verify rollback exact legacy path, no input bypass, no new concealed collision or missing settled detail. If shader stall dominates this limited admission change may not improve usable first frame; leave flag off until demonstrated.

## CPU tests

`src/utils/standaloneStartupReview.test.ts`: opt-in/rollback, exact source ID allowlist and immediate-art-fallback contract, two-frame and one-job-per-frame scheduling/cancellation, terminal progress de-duplication and source ordering. TypeScript and sparse Vite code build required. Existing unrelated `lowerGfInitRenderGate.test.ts` source-regex test is stale on base main (`if(!runtimePointSession)setReady(true)` already replaces unconditional line); do not modify LowerGF tests in this standalone lane.

## Native paired follow-up — HOLD (actual browser)

Same production-code build at `f511e9eb0ddc7399c65298255c71dc8d1f4472fc`, Chromium D3D11 headless 1280×720 fresh contexts, private localhost, direct Guided Gallery-default standalone overview. Candidate first, stock second. Network local-only. No source camera assignment. This is not a fully settled matched A/B, not a public deployment or mobile test.

| Observation | Opt-in candidate | Stock rollback |
|---|---:|---:|
| DOM-ready observed | 12.645 s, 4 local pending | 11.957 s, 4 local pending |
| First actual populated dollhouse screenshot (upper bound) | 13.631 s, visible shell and fallback furnishings, progress 1/58 | 25.577 s, some model donors already visible |
| First real Orbit attempt | Canvas bounding-box read timed out at 5 s during a long task; no accepted camera motion | Trusted drag completed after 2.600 s; actual rotated dollhouse screenshot at 47.445 s |
| Walk | Not reached | Trusted click dispatched; URL switched to `preset=i_living&walk=1`, click completion timed out at 10 s; no native Walk frame/return proof |
| Maximum observed long task / RAF gap | 9.043 s / 9.067 s | 24.480 s / 24.500 s |
| Total long-task time before bounded stop | 19.868 s (8 entries; incomplete lane) | 51.430 s (18 entries; longer lane) |
| Bounded actual elapsed | 23.163 s | 58.918 s |
| Local completed requests / pending | 58 / 3 | 128 / 1 |

No same-origin HTTP error or request failure recorded on either lane; one blocked external console-resource error each. Candidate pending exact paths: `potted_plant_01.bin`, `dining-chair.glb`, `Chandelier_01_1k.gltf`; stock pending `vanity-basin.glb`. No complete settled image, physical Walk return, or TV operation captured. Candidate earlier first populated screenshot does **not** prove earlier usable controls, equivalent quality, or reduced settled loading; differing lane duration makes aggregate long-task totals non-comparable. Remain opt-in only; prioritize actual main-thread/render attribution and repeat with relaxed observation timeout (not relaxed interaction acceptance) when GPU is available. Presentation semantics unchanged.

Evidence retained privately: candidate ledger SHA256 `8c71cf0af0ae2437de9604e11e63c49b4455698dbdca313b94fa36cbb58ddbb8`, initial PNG `ef3ed9e4febb5e14f87534393f0a4e6b69319217ec683de232c9318fb2edc4e6`; stock ledger `0ad62b1be9241e1a7ff86f33fc5e71cd010cb35ade832e39d930e2b08e64401d`, initial PNG `d6cf0d7d1d0c17583badacfd045987fc866cb6cb2cfa7bcb27765549e7cef2e2`, rotated PNG `b5787efcacda654a2a6fef3cd987bed84e89964f27d10ac19159872ad4ff8ad4`. Both fresh browser contexts and dedicated private server closed at completion.
