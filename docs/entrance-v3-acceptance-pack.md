# EXT-2026-12-22-001 — Entrance V3 acceptance pack

**Decision required from Colin, via Muse:** accept V3 as the isolated entrance-pillar appearance for continuing the exterior reconstruction, or return it for specific adjustments. **GO for private visual review; NO-GO for staging promotion, merge or production.** No new exterior mesh work authorized by this document.

## 1. What to review

- [Entrance V3 / Noon](http://127.0.0.1:5376/?space=building&preset=entrance&tod=noon&model=project&externalReview=1) and [Entrance V3 / Night](http://127.0.0.1:5376/?space=building&preset=entrance&tod=night&model=project&externalReview=1). Same Windows computer only; not a public or Vercel deployment. Original frozen build was restarted; HTTP 200 for application and exact 1,218,420-byte entrance GLB verified on 22 Dec. The previously captured actual browser evidence, not this HTTP check, establishes visual QA. Orbit close to both sides and compare in daylight first.
- [Tested review commit bee7387](https://github.com/Bigc7292/barclay_house_manchester_18_12_26/commit/bee73875324bef345b7da0ef8e8c7abbe3dd335d); [full gate report](./entrance-pillar-v3-review.md). Current isolated branch at preflight `27997114ae7b2d43ca383ac5df23ba87e4b2a51e` (policy/branch protection only; no model/runtime changes since tested commit). Remote `main` confirmed `252c4517e5b141bf3dd29cc6f89ca5688635904f` before writing; [Muse coordination PR #12](https://github.com/Bigc7292/barclay_house_manchester_18_12_26/pull/12) is the decision lane, not a release PR.

**Local visual evidence:** in the sibling durable workspace `REVIEW_EXTERNAL_FIRST_2026-12-22/viewergate-entrance-pillar/` (not checked into GitHub):

| View | Exact evidence filename |
|---|---|
| Original bead ornament vs V2.1 and real close-up | `entrance-detail-photo-comparison.png` |
| V2.1 vs V3 matched Noon and deep zoom / oblique | `entrance-v3-AB-noon.png` |
| V2.1 vs V3 matched Night and deep zoom / oblique | `entrance-v3-AB-night.png` |
| V3 detail vs actual photo (different perspective) | `entrance-v3-detail-photo-comparison.png` |
| Full actual paired screenshots and QA data | `entrance-v3-paired-2026-12-22T11-59-12-768Z/qa-report.json` and PNGs, including `new-entrance-noon-deepzoom.png` |
| Fixed-camera pixel audit | `pillar-v3-pixel-diff.json` and `v3-pixel-diff-*.png` |

Source evidence: Colin's red/blue markup identifies the two lower inner carved jambs and paired wider outer pilasters, not the lion masks or door. Local `entrance-pillar-evidence/ENTRANCE-PILLAR-EVIDENCE.md` documents the genuine source photos `mainentrance.png` and `close_up_main_entrance_ofset_to_the_right.png`; their cropped inspections remain private locally. No raw source photo or PDF is copied to the repository. Perspective does not measure sculpture depth.

## 2. What improved and what remains

- The unsupported detached repeated oval/bead ornaments were removed. V3 shows continuous fuller fluted/reeded jambs with visible collars, crossed/tapering leaf shoulders and lower leaf head. Wider outer strips retain a square boss, one stylized carved pendant and one shallow circular plaque on mostly plain stone; no repeated blobs. In V2.1 most relief was obscured behind retained rails; V3 projects ahead within the previous ornament envelope. Left/right placement balanced, weather variation retained.
- Real close-up supports overall motif and placement, not survey-perfect relief, exact leaf count, medallion height, carving depth or obscured terminal. Render is photo-informed reconstruction, not a scan. Portal, lions, lettering, glazing, surrounding arches and material hierarchy held. Existing small dark arch shoulder blemishes/flecks remain visible and are a separate issue, not fixed by V3.
- Daylight retains pale aged dressed Portland limestone; upper glazed faience and later side render maintain separate identities. Night changes illumination rather than repainting stone. Old photographed construction clutter is excluded.

## 3. Evidence of safety and performance

| Gate | Result |
|---|---|
| Scope | One canonical mesh35/primitive1 exact mask (6,264 of 8,052), 31,696 new overlay triangles; net +25,432. No canonical source attributes changed. |
| Overlay | SHA-256 `13af0a9c6848aa6f6b1a3288bbb12f84fecaffce11ef082553ec16dea569a0b3`, 1,218,420 bytes; zero collapsed/duplicate/winding disagreement in geometry gate. |
| Parity | 501/501 prior non-code assets exact; sole added candidate asset; V2.1/V3 sole changed non-code asset is this overlay. All 6 manifest hashes and 5 protected canonical assets verified. |
| Tests | 80/80; explicit existing Google Maps ambient types typecheck and static Vite build passed. V3 actual hydrated Entrance fixed/zoom/oblique Noon/Night, Front Noon/Night, Roof/Canal Noon PASS. No model/shader errors; local favicon 404 only. |
| Visual isolation | Entrance 12,865/11,736 pixels >2 RGB delta Noon/Night; only 57/1 outside lower-pillar ROI (max 5/3 levels); no broad façade or rear material change. |
| Iris Xe / cache | Focused same-profile old/new orbit 60.94/60.45 rAF FPS, both PASS; 10/10 model requests each HTTP304, 2,729 header bytes, zero repeat model payload. +2RAF local proxy 3.562/3.659s, one sample only. Not a hosted/cellular benchmark. |
| Controls / device | V2.1 desktop CDP simulated pinch and G.13 sharing passed; V3 same runtime logic, targeted geometry-only QA. Real physical phone/cellular and native Maps V3 parity untested. Google key/flatteners untouched. |

**Release blockers:** missing 12982-14 Rev D, Material Schedule Rev B and 12982-2060 P5; no final Condition-2 or as-built claim. Side and rear/ground details, native Maps parity and actual cellular device test remain outstanding. Rollback command held, not executed: `vercel rollback dpl_GY84vh2NkbJL4UCXMVy1nWuPbGZe --scope colin-loaders-projects`.

## 4. Proposed next scoped task — only after explicit V3 acceptance

Priority from existing exterior massing and side audit: **East re-entrant one-bay prototype first; then evidence-confirmed ground-floor side/loading-opening registration; west oriel/attic only after that.** Keep all review work separate from main, Cline and interiors. Do not replicate from a generic façade or assume a completed proposal is installed.

| Stage | Owner and allowed scope | Evidence / deliverable | Acceptance before advancing |
|---|---|---|---|
| E1 — East re-entrant upper single bay | SideReturns owns separate blank east skin/re-entrant bay overlay only; RearCanal read-only seam/bounds check. No change to roof, rear 24 groups, lower deck, existing 20-window opposing wing or stair. Lookdev only on new overlay after geometry frozen. | Reconcile 2017 12982-21 Rev D, 2018 scheme windows 12982-301-A / W/F2/36-40 and W/F3/36-40, 2020 E08-C / 12982-67 Rev D, 2025 roof 12982-2017-A and D4-A material annotations, current oblique east photos. Confirm which single bay is actually evidenced on corrected notch; no blind copying from opposing 20-window study. Build one independent reversible bay prototype with registered reveal, frame, sill and material termination. | Same observed opening count/position, proportional grids, geometry and material compared against documented elevation and matching-angle actual photo. Inferred reveal/sill depth tagged editable. Corrected upper shell and roof remain closed within 1mm shared boundary, zero z-fighting/collapsed or duplicate triangles, lower footprint and all five locks exact. Noon/Night east oblique and zoom actual runtime, Front/Canal unaffected, user review before replication. |
| E2 — Ground-floor side/loading openings | SideReturns owns only side/loading aperture evidence table and eventually one evidenced GF side opening; RearCanal owns separate rear openings; WestEscape read-only for clearance. Exclude basement model and do not alter interiors. | Reconcile 2020 existing E06-C/E08-C, 2026 existing 04-A/05-A, 2024 proposed 4001-A, 2026 proposed 13-A, superseded 14-C and schedules 7003-P2/7004-P4/7006-P1. West historic loading double gate and three upper rectangles; east existing three upper rectangles. Keep new W/GF/01-02 and W/BF/01-03/10-11 changes proposed-only. Seek unoccluded current photos and pending 14-D/MS-B/2060-P5 via authorized RFI. | Explicit drawn-existing / proposed / observed-current / uncertain classification per aperture and loading zone. Reconcile actual installed status with dated photos before modeling any concealed lower opening. No temporary fencing/hoarding/plant, no unsupported replacement or exact finish claim. One verified aperture review only; if no evidence, HOLD rather than invent. |
| E3 — West oriel/attic follow-up | SideReturns owns dressed street-west return/oriel/attic geometry; WestEscape owns separately registered six-flight stair and clearance; neither modifies other owner geometry. No broad replication. | 2018 window schedule three-face oriel 648/1238/648 x 2550 mm and 2020 65-D/E06-C plus current corner photographs; exact stone/render break, projected sill and attic narrow window/coping. Record uncertainties and no inferred concealed opening. | Matched west oblique Noon/Night contact sheet; confirmed photo-supported silhouette and material transitions, stair clearance all four sill levels, no changed rear/east geometry or Google footprint. Independent visual and asset gates before any further scope expansion. |

Integration owner ViewerGate only after frozen masks/assets; separate approved branch checkout, one commit per scoped milestone, disjoint write ownership. Lookdev keeps weather color on separate UV1/multiply only: no source UV0, normals, roughness, AO or five locked assets. Test actual Building hydration, clear fallback on failure, same-camera pixel/ROI isolation and hash/asset sizes, cache and hardware orbit, existing user controls/share; native Maps and physical cellular are separate explicit gates before release. Do not widen flatteners across canal or neighboring block. No production or RFI contact from this proposal without Colin's approval.

**Colin: are you happy with V3's fuller carved entrance pillars in Noon and Night (the real-photo comparison shows the change), and do you approve moving on to a single evidence-matched east re-entrant bay prototype only? Or tell us which pillar details still need changing before proceeding.**
