# Reusable fabric-realism pipeline — Barclay House and future SaaS

Date: 25 Dec 2026. Owner direction: investigate whether the bedding method can be reused for sofas, wardrobe clothes, rugs, curtains and other textiles; preserve the decisions, evidence and reproducible logic for the future SaaS.

## Core principle

Do compute-intensive appearance authoring offline (cloth simulation, controlled pressure, physical drape, scanning or artist mesh fitting), then **bake the chosen settled shape to an optimized static browser asset**. Keep procedural interactions (opening wardrobe, opening/closing curtains, sitting, light toggles) separate from cloth geometry. Do not simulate full cloth continuously inside the browser by default. Reuse the pipeline and quality gates, not one identical generic fabric physics preset.

Approved scene geometry, exact protected objects, authored dimensions, placement and collision envelopes are immutable inputs unless explicitly authorized. A marketing photo establishes style, not exact surveyed measurements.

## Asset families / recommended method

| Family | Offline workflow | Runtime representation | Protect / checks |
|---|---|---|---|
| Duvet, bed sheets, quilts, throws | Fit actual mattress and runner surfaces as colliders. Sew or simulate panels with gravity and self-collision; pins/tucks only where supported, use rounded fill and preserve free edge drape. Loose asymmetric folds over existing support; actual thickness and seam. | Baked settled mesh; matte woven PBR, normal detail and correct scale. Minimize materials/draw calls; no runtime solver. | Keep frames/mattress/approved runner, original collision, no floating, penetration or hard dark hem; identical protected pixel crops. |
| Sleeping/decorative pillows | Closed sewn panels with finite loft/pressure, natural tapered pinched corners, compression against bed/other pillows. Licensed scanned or authored donor geometry may outperform procedural bevels; fit and validate actual contact. | Baked pillow mesh, seam contours in geometry, fine cotton/linen normal and roughness. | No block/pebble shape, overlapping or hovering pillows. Distinguish sleeping and decorative proportions; preserve approved layout and colors. |
| Upholstered sofa / chair | Model structural frame and foam support, then tension/sew upholstery over it; separate pillows/cushions with compressions along contacts. Scan/donor fabric geometry when legally usable; use cloth simulation for loose throws/cushions, not entire rigid frame. | Mostly static baked surfaces/soft normals, independent sit-camera/interaction geometry and measured collider. | Retain approved sofa shape/color and exact sitting/collider/footprint; cushions cannot block access or invent new furniture. Avoid expensive shader material count. |
| Folded and hanging wardrobe clothes | Patterns draped over a hanger/rail or folded around actual shelf/other garments. Use pre-settled meshes and a small library of licensed styles. Wardrobe can open/close independently. | Static clothing groups; cull when wardrobe closed if proven not visible, load only on demand where measured; preserve real opening animation. | Size/length relative to verified shelf/rail, no clothing through door or shelves, no copyrighted brands, no live full solver. |
| Rugs | Start from measured footprint, small thickness, slight edge roll/wave or soft wrinkles where reference supports. Simulate drape only for curled/folded edges; floor-wide cloth solve usually unnecessary. Scan PBR loops/pile for close detail. | Thin static mesh, texture-based fiber detail and subtle pile normal, use bounded draw count. | No trip-height invented, avoid Z-fighting/visible floating edge; correct physical UV scale and maintain walking collision. |
| Curtains | Hang/sew fabric from real track with accurate pleat count, gravity/self-collision; simulate open and closed positions separately. Keep existing opening controls; interpolate validated poses/shape keys or baked animation clips when appropriate. | Baked static/open-closed vertex poses or compact animation; existing UI/state retained. | Keep track orientation and actual window dimensions; no wall/window collisions or unexpected transparency; match open/closed control and visual reveal. |

Do not modify other units or approved assets without owner review. The G13 bedding is the pilot; extend only after acceptance.

## SaaS workflow / versioned contract

1. **Ingest and verify.** Record building, unit, room, object identifier; source model/plan revision, actual supported envelope/colliders, coordinate system and unit conversion, approved protected source object/primitive IDs and hashes; calibrated reference/photo provenance and license.
2. **Classify.** Choose textile family and intended states. A per-family template declares pattern or donor origin, fabric weight, tension/compression, bending, friction, self-collision, pressure where appropriate, pin groups, fill supports, target frame, material roughness/normal and physical texture repeat. Do not infer unsurveyed room sizes.
3. **Offline authoring.** Use deterministic seeds, solver/tool version, source-collider hashes, exact frame/steps, CPU/GPU job and cost limits. Save original source, intermediate and selected final geometry and diagnostics. Artist adjusts visible defects at source (not global blur or smoothing to fake realism).
4. **Bake and export.** Retain major crease/silhouette/sewn-edge shape in geometry; UV unwrap; capture smaller crease or weave into tangent-space normal/AO/roughness maps. Optimize vertex/face count and material reuse, compressed textures, content-addressed outputs and verified glTF/GLB; version immutable. Never bake changing lights, open doors/curtains or interactive shadows into a fixed visual when that would break behavior. No external copyrighted photos/textures in published assets without license; user inputs separate.
5. **Validate automatically.** Verify finite positive geometry, manifold/closed thickness as appropriate, winding/normal/UV orientation, no self-intersection or near-coincident layers, dense contact/clearance rays, protected triangle/material/frame/runner byte equality, exact collision/footprint, file hash/size and all dependency identities. Fail closed on unknown source, incomplete textures or invalid geometry. A successful solver is not a passed appearance gate.
6. **Verify actual browser.** Same route, room preset, camera pose, time-of-day, lights, materials and readiness including actual full asset settles. Screenshot/close-up before/after, protected-region pixel check, inspect all visible edges, material texture and contact. Verify relevant user interactions and actual load, input timing and first meaningful frame on desktop/mobile; compare like-for-like cold/warm. Goal: convincing fabric without breaking existing speed work. QA score materials/shape/contact/reference/lighting/performance; owner visual approval remains explicit.
7. **Release and recover.** Each isolated source branch, exact prior commit/hash and rollback route; separate experimental feature gate. Record actual tested commit, screenshots privately, measured performance and approximations, Vercel environment and deployment alias. Promote only verified assets; never overwrite/delete approved inputs. Keep immutable snapshots and expose version history and revert in SaaS workflow. Log actual outputs and decisions rather than unsupported marketing claims.

Suggested future SaaS job record (illustrative fields, not yet implemented):

```json
{
  "jobId": "...",
  "projectId": "...",
  "unitId": "G13",
  "objectIds": ["g13_bed1", "g13_bed2"],
  "family": "sewn_duvet_and_pillow",
  "referenceInputs": [{"id":"...","license":"...","hash":"..."}],
  "protectedAssetHashes": [],
  "solver": {"name":"Blender Cloth","version":"...","seed":0,"frames":44,"limits":{"timeSeconds":0,"costUsd":0}},
  "parameters": {"collision":{},"pinGroups":[],"fabricProfile":"..."},
  "outputs": [{"uri":"...","sha256":"...","bytes":0,"triangles":0}],
  "qa": {"geometry":"pending","contact":"pending","visual":"pending","performance":"pending","ownerApproval":"pending"},
  "release": {"priorCommit":"...","candidateCommit":"...","deployment":"review","rollback":"..."}
}
```

## Current G13 evidence and lessons

- Earlier procedural attempts V1 f8db713 and v2 5e78882 improved softness but looked moulded, hard hem/ripple detail unconvincing; owner rejected realism. Neither live. This is important evidence that procedural bevels alone are inadequate.
- Actual physical solve 734a4c0 uses real G13 mattress/frame/runner support, two local Blender gravity/collision simulations (44 frames, 23.13/25.67s, 2 CPU threads), held support under the runner; prior rectangular fill proxy rejected, smoother fill and softened pin transition. Actual donor CC0 Poly Haven Throw Pillows 01 geometry isolated and fitted, existing matte scanned Rough Linen maps. Exact support rays, dense coverage, frame/throw/collision preserved. Actual browser matched bedroom shots markedly improved fabric; bed2 accent floating noted and corrected as separate small pose review (pending at this checkpoint). No visual approval or production bedding release yet. See review/g13-physical-bedding-2026-12-25 and docs/g13-physical-bedding-review-2026-12-25.md. Do not call it photoreal before owner review.
- Speed: approved public c543559 includes exact Building cache/manifest and supported desktop LowerGF shader optimizations. Render/interaction quality and speed must remain protected. Offline cloth baking avoids adding runtime solver load.

## Industry references (primary sources)

- Marvelous Designer official support on fabric items/interior props and collision dummies: https://www.marvelousdesigner.com/en-ca/faq/articles/47358260731929
- Evan Coates (artist's firsthand bedding workflow), tailored pins/patterns/sewn blanket panels over mattress: https://www.evancoates3d.com/blog/a-hrefhttpsevan-coatessquarespacecomblog2022130marvelous-designer-bed-sheetsmarvelous-designer-beda
- Blender official cloth physics: https://docs.blender.org/manual/en/latest/physics/cloth/settings/physical_properties.html and https://docs.blender.org/manual/en/4.4/physics/cloth/settings/collisions.html ; sewing/pins https://docs.blender.org/manual/en/5.0/physics/cloth/settings/shape.html
- Blender official baking: https://docs.blender.org/manual/en/latest/render/cycles/baking.html?highlight=bake ; Epic real-time optimization https://dev.epicgames.com/documentation/unreal-engine/guidelines-for-optimizing-rendering-for-realtime-in-unreal-engine .
- Poly Haven official CC0 asset license https://polyhaven.com/license ; verified donor https://polyhaven.com/a/throw_pillows_01 and scanned matte material https://polyhaven.com/a/rough_linen ; source attribution and derivative hash in project docs.

This is a proposed future reusable engineering workflow; SaaS service, automated fitting and quality approval have not yet been implemented. 

## 13:38 GST final physical pilot review checkpoint

Exact candidate code 41bdc40f3a2901de52bdb8721e7c4e4be4f387c9; final actual QA docs bc8cc66b51b10c1e41c4287d868f316954f219dd on review/g13-physical-bedding-2026-12-25. Actual same overview→room matched camera and close-ups, both exact physical geometry+fabric source owner markers, all 162 responses HTTP200 and pending zero, no page/shader errors, faster supported LowerGF runtime/unified active; before→after protected frame and throw close-up crops exact. Bed2 overstacked ivory pillow corrected by translating only 1,621 donor position vertices by +.155m toward foot and -.0813m vertically; actual quilt direct contact min1mm, 52 near-contact vertices vs13 before. All other binary bytes including solver quilt and other donor meshes exact masked SHA; bed1 binary exact and prior two entire room/close frames pixel-identical. Final room nav765/875ms, wheel median54.5 max79ms in one local pair, first ready6.203s, settle11.656s (not isolated performance causal validation). Dataset and two authorized geometry assets hash-verified; actual CC0 material/donor source, physical solver files and reproducible scripts documented in isolated branch. Publication preview only dpl_3T86MEEHRd7Nv28eyEc7wd6asTWt READY: https://barclayhousemanchester181226-allcsmtud-colin-loaders-projects.vercel.app/?space=lowergf&unit=g13&preset=lgf_all&walk=0&tod=noon&model=project&interiorHud=1&lowerGfDock=1&g13PhysicalBeddingReview=1 . Owner review requested; public production remains c543559 until explicit visual satisfaction. No other textiles changed.

Owner further clarified 'obviously not the same settings', 'just the method'. Reuse workflow and per-family parameter/constraint templates only. This is the SaaS product design direction; no runtime-wide duplicate fabric settings, no automatic roll-out to other units without verification and acceptance.

## 14:29 GST — pressure-sewn quilt and approved-looking G13 tidy checkpoint

The owner rejected the first physical drape as still insufficient. The actual comparison showed a thin, smooth sheet rather than filled bedding, and generic planar weave lost source pillow crease detail. V4 used two closed pressure-supported casing solves tailored to the exact support meshes (36 frames, bounded local 2-thread CPU), internal springs, gravity, constrained runner clearance and animated pillow contact. Final central median loft 83.8/81.9 mm and max 128.6/122.7 mm, volume about 83.83/83.41 litres; exact 680 runner rays clear, coverage and manifold checks passed. Restored actual CC0 Throw Pillows 01 donor UV/normals/roughness and baked contact AO; actual cotton Stretch Poplin normal/roughness at physical scale .291 x .2808 m, not arbitrary global lighting or repeated cloth parameters. Option-only two geometry assets and five maps total about 2.59 MB. Earlier drape, V4 exact QA 804f719f9099d057cb99f39481a27f9722a47614, and unapproved V5 gathered quilt experiment 5d537e3 are retained separately. V5 was stopped at CPU checkpoint when owner preferred V4; don't promote it.

Colin's 14:19 feedback on the actual V4 comparison: "lots better just make the pillows more neater on the 2nd bedroom". Targeted rigid placement of four Bed2 pillows only, maintaining exact donor shapes, texture/UV/index bytes, rear pair and entire quilt; local contact AO updated for moved cushions, triangle BVH zero intersections and sampled support contact. Bed1 room and close screenshots each 921,600 pixels exact, Bed2 headboard/throw crops exact. Five focused tests, TypeScript, build and actual Iris Xe 164 HTTP200/no page or shader errors, correct owners and renderer flags. Exact source 3e43fc27b194bfd8eec67facce21cce0f4830859, QA docs 5f5e23c9cce5b850d2e2a27e69e47aab8a3d1ebb, branch review/g13-neat-bedroom2-pillows-2026-12-25, doc https://github.com/Bigc7292/barclay_house_manchester_18_12_26/blob/5f5e23c9cce5b850d2e2a27e69e47aab8a3d1ebb/docs/g13-bedroom2-pillow-tidy-review-2026-12-25.md. Protected preview dpl_7RFTRZkpSzuAymspmsnBs8XWcWFu READY, no main changes at this checkpoint. User responded "oikay and the other units beds??"; preparing accepted G13 scoped default with explicit rollback and individually fitting G12/G11 only, not changing their frames, throws, layout, collisions or styling indiscriminately.

SaaS lesson: select the textile construction model before solver parameters (e.g. filled sewn shell vs free single drape); preserve original donor UVs when using scanned appearance; distinguish shape/pose changes from baked material changes; store support geometry hash, physical profile, contact/coverage proof, owner-specific IDs, nearest-contact and exact protected-pixel checks. A positive numerical gate isn't sufficient: owner actual visual approval supersedes further experimental exploration. Offline output only; no live simulation and no SaaS service implementation yet.
