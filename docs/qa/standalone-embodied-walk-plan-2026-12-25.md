# Standalone Two Bed (Apt 02/03) — private embodied QA review, 25 Dec 2026

**Baseline:** exact public main `91fcc10150d7a34be8b64a89f2b48db9a01d3800`, backup `backup/standalone-robot-qa-91fcc10-2026-12-25`. This is separate from Lower Ground Floor and does not alter its geometry, user-approved bedding, Building, Maps, or production viewer. The private QA build transforms only normalized exact SHA-256 `986a4e20e59d8b77fb1a46622e89b164eca88141132433b4247c03c4b30a2ba6` of `src/components/ThreeBarclayViewer.tsx`. No observer import in ordinary build. Localhost and exactly one raw `standaloneWalkQa=1` needed before observer activates. Rollback/remove by returning to baseline; no generated public asset overwritten.

## Exact source inventory / expected controls

Entry `/?space=interior&preset=i_hall&walk=1&tod=noon&model=project` is the existing public room preset, selected **once** before a continuous test. Dollhouse entry `preset=interior&walk=0` then trusted Walk is a separate test; it starts in lounge and must physically reach hall. Source `src/data/twoBedPlan.ts` has 7 calibrated zone polygons (these are a model, not certified as-built geometry), `src/data/barclayGeo.ts` defines camera and three actual carved doors, `src/three/typicalUnitInteractions.ts` exact analytic walk boxes, `src/data/furnishingManifest.ts` furniture IDs. Actual browser ray checks, door movement, settled pose and visibility remain independent gates.

| Zone | Real modeled objects/controls | Acceptance |
|---|---|---|
| Hall | Entrance carved door, hall console/mirror, floor | Normal spawn, no external crossing; start/end pose at safe hall |
| Living+dining | Sofa, coffee/TV console, TV, floor lamp, dining table/chairs, pendant | Hall→live room→hall; actual near-sofa Sit→Stand, return pose, native controls / local authorized audio only |
| Kitchen | Peninsula, counter, stools, fridge/freezer, cooker, washing machine, dishwasher, microwave, kettle, toaster, espresso | Actual walk to safe kitchen polygon→hall; fridge/freezer separate open/view/close. No authored interaction was found for other appliances; do not promise |
| Bedroom 1 | Bed, **two existing** tables/lamps, two-leaf wardrobe, plant/mirror | Physical entry/exit, both E leaves and inside view; no new bedside tables needed |
| Bedroom 2 | Bed, **two existing** tables/lamps, wardrobe, desk/chair/plant/mirror | As above; no invented layout |
| Bathroom | Bath carved door, modeled shower, WC, vanity/mirror, towel rail | Actual open/view/pass/return; no dedicated shower interaction found |
| Store | Storage carved door, storage cabinet | Actual E open/return; no cabinet interaction claimed |

Existing source three carved doors: `Door_entrance`, `Door_bath`, `Door_storage`. Bedrooms use partition gaps rather than authored door hinges. All actual movement uses `.34m` radius (no local reduction), 0.04m swept circle-vs-oriented-box substeps, current dynamic wardrobe/fridge boxes, then native 12 rays at heights .25/.75/1.25/1.58, offsets -.22/0/.22; centre ray far=step+.38 and sides step+.30; hidden legacy meshes excluded by visibility. Player eye uses existing preset y clamped to1.55, not forced to1.55 by robot. Do not conflate source region polygon with collision. Source geometry bounds are used for candidate-only search through inter-zone gaps.

### Source-only findings (NOT browser pass)

Exact static `typicalWalkBoxes()` from hall [-.75,3.95], room goals require 0.20m surrounding points in source polygon: bed1 45 nodes ending[-1.1,-.4], living 17 nodes [0.1,2.4], hall 1, store 34 nodes[-1.8,1.4], bath 12 nodes[-1.8,3.7]. **No analytic candidate for bed2 or kitchen** under existing source radius/boxes; this is a negative planner result, not proven real blockage or authorization for global clearance changes. Source walk-box gate is separate from true mesh ray gate. Need actual safe stance and source-backed diagnosis.

Potential deterministic interaction bug: `currentPreset` is a preset label, changed only by explicit preset or Walk/Orbit transition. Physical WASD movement never updates it. `toggleFridge` and hit resolver gate on `i_kitchen`; `wardrobeId()` on `i_bed1/i_bed2`; `toggleSeat` and `useLocalTv` on `i_living`; JSX buttons likewise use activePreset. Therefore walking from hall/living into a bedroom or kitchen can leave relevant E picks and controls disabled. This is a source-confirmed mismatch, actual reproduction still HOLD. Do not change URL/preset on movement because explicit preset applications use flyTo (teleport-like room transitions); if correction approved, use verified physical pose/room/owner/range for interaction eligibility only, do not bypass sweep, preserve explicit preset flow and rollback.

Existing interaction notes `docs/typical-unit-interactions-review-2026-12-25.md`: exact Vinish fridge donor lower limited30° due fitted stool at35°, freezer75°; actual visual cabinet depth still limited/unverified. Prior independent selected room control tests actual but no physical navigation. Both wardrobes four hinges, adaptive sweep up to65° min25°, bed1 left blocked at initial camera; alternative approach needs testing. Seat contact exact Sofa_01: source test candidate stand (2.18303,1.55,-.90) to (2.90367,1.18,-.44460) with .34 radius and genuine contact/ray test; successful actual Sit/Stand HOLD. Prior standalone renderer nested shader trial 99f2ca6 still HOLD >9s main-thread stall; not a default. Do not change speed/quality in this lane.

## Private QA workflow

Files: `src/qa/standaloneWalkObserver.ts` actual camera-only visible SVG robot and immutable pose/actual blocker/interaction traces, `src/qa/standaloneWalkPlanner.ts` OBB search candidate, hash-pinned `scripts/standalone-walk-qa-transform.mjs`, separate `vite.standalone-walk-qa.config.ts`, `scripts/standalone-walk-qa.mts` trusted Playwright launcher, `scripts/standalone-walk-qa-server.mjs` loopback static server only. The observer is never included in normal build/deployment. No camera setter, no synthetic DOM dispatch; actual key pulses and pointer drags, E interaction. A single initial entry preset may be selected, no later preset jumps count as a room crossing. Fixture-specific direct bedroom/kitchen/living entry is a separate evidence class and cannot pass organic route. Record actual input, native pose, collision reason, opened/closed angle, screenshot SHA, local request errors and missing candidate. Human review of wardrobe interior pixels required; door angle alone not enough.

Build code-only (public assets served from immutable verified existing source tree, no duplicate large public directory):

```powershell
node --import tsx --test src/qa/standaloneWalkPlanner.test.ts
node node_modules/typescript/bin/tsc --noEmit --types vite/client,google.maps,node
node node_modules/vite/bin/vite.js build --config vite.standalone-walk-qa.config.ts --outDir dist-standalone-walk-qa-20261225
# Only after root's exclusive GPU grant:
node scripts/standalone-walk-qa-server.mjs dist-standalone-walk-qa-20261225 <verified-existing-public> 5496
# Separate process: environment Playwright module/Chrome executable provided by QA host
$env:BH_STANDALONE_SOURCE_SHA='91fcc10150d7a34be8b64a89f2b48db9a01d3800'
$env:BH_STANDALONE_PRESET='i_hall'; $env:BH_STANDALONE_TARGETS='bath,store,bed1,bed2,living,kitchen'
node --import tsx scripts/standalone-walk-qa.mts
```

Initial independent CPU tests 3/3 passed, ambient TypeScript passed, sparse Vite 2185 modules passed. Shared public source tree at prior 06cd186 actual commit diff against 91fcc101 for public/twobed*, public/models, public/assets, public/tex empty; desktop shell SHA256 d194ffc13e586ec1bd8e44d36a5b3bbeeb804c417a9b627ba4320a016ed93ac0 . Verify actual requested asset path read-only source hashes after run; any 4xx, page error, unobserved pose, missed access, or shader readiness timeout => HOLD.

**GPU not used for this checkpoint. Actual trusted browser acceptance, touch pinch/zoom/walk, drawer/HUD/mobile viewport and performance remain HOLD until exclusive slot.** Use bounded contexts, no paid services, no Maps calls and no protected music; no main/default changes.

### Exact static denial drill-down

A full same-source .10m eight-neighbor flood from hall using exact .34m `walkMoveBlocked` returned 917 connected nodes. By plan labels: bedroom1=146, bedroom2=0, living=273, kitchen=0, hall=295, store=114, bath=37 (remaining nodes in continuous inter-label source envelope). Nearest bedroom2 approach [0,-1] to target [.04,-1.10] analytically blocked by `tb_bed2_wardrobe` only, center [.12,-1.62] half-extents .4982/.2726, mapped yaw pi; approach [.04,-.65] clear. Kitchen nearest [1.1,2.4]; intended plan area approach [1.15,2.65] blocked by dining table/chair2, kitchen preset [1.43,2.14] blocked by peninsula, [.75,2.7] blocked by hall-kitchen partition/chair2. Kitchen preset is inside Living polygon and dining table lies in Kitchen polygon: explicit source calibration mismatch; use actual cabinet-side camera and geometry before assigning a room-completion verdict. These are exact CPU analytical findings, not verified native ray/trusted movement results. Do not relocate, rescale or reduce collision until actual/source identity evidence supports targeted reversible correction.