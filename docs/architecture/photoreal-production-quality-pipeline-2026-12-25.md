# Photoreal production quality pipeline v1

CPU-only intake/review method, not an app change, not a marketing-grade render and not a production authorization. Target at least 90/100 with zero critical defects, native walking and real interactions, fixed-camera evidence and Colin's exact-scope visual YES. A proxy shell is never a completed unit. Reuse the method, not copied geometry or one material setting for every layout.

## Quick start (each candidate, private workspace)

1. Preserve immutable accepted layout/footprint, transforms, candidate and parent commit/asset digest. Private photos, plan trace, coordinates and source/evidence ledgers stay private. Plan fixed hero and reverse cameras, close camera of each failing asset, window/contact/fixture shots. Camera hash includes transform, FOV, viewport. Record renderer, resolution, color transform, white balance/exposure and exact light/interaction state. Compare raw renders, not AI-retouched images.
2. Run actual GLB CPU scanner before expensive renders and create a deliberately HOLD-only receipt from observed **active** slots and image digests:

   ~~~powershell
   python scripts/quality/inspect_glb.py PRIVATE_CANDIDATE.glb
   python scripts/quality/create_receipt_template.py PRIVATE_CANDIDATE.glb | Set-Content -Encoding utf8 PRIVATE_EVIDENCE/receipt.json
   python scripts/quality/validate_realism.py PRIVATE_EVIDENCE/receipt.json --glb PRIVATE_CANDIDATE.glb --evidence-root PRIVATE_EVIDENCE
   python -m unittest discover -s scripts/quality -p "test_realism.py" -v
   ~~~

   Scanner counts active scene instances, not unused donors. Triangle and primitive instance counts are not measured browser draw calls; base-level RGBA bytes are approximate, not actual GPU/mip residency. Passing this is not Khronos conformance or visual approval. Each capture must declare engine and camera, cameraHash and identical baselineCameraHash, candidate artifactSha256, raw=true, rendererVersion, colorTransform, exposure, whiteBalance, width, height, lightState, image and baselineImage {path,sha256}. baselineSettings must equal the seven candidate settings above, and actual image headers must match dimensions. For example stage workbench and camera hero, then eevee/cycles/runtime plus reverse; never use one engine output four times. The actual Khronos JSON report must contain issues.numErrors=0. Evidence paths resolve under private root.
3. Complete the actual source/licence and commercial/redistribution proof per asset and material/map. Include derivative/source hash, attribution, UV metric repeat and tangent normal/color space; constant base color authored deliberately can be legitimate with evidence as a reviewed-authored exception. Do not invent map texture just to tick a box. Registry ranges are illustrative not measured specifications. Explicit documented exceptions need independent visual approval.
4. Use a verified compatible donor or authored geometry. Preserve exact fit, physically plausible contact/clearance, true hinges, approved bedframes/throws/sofa interaction and native collision. Bake seam/cloth results into static glTF; retain editable solver/cache provenance. No live browser simulation. Inspect actual silhouette from multiple views, not only a flattering camera.
5. Use Workbench (proportions/clearance/silhouette), EEVEE (PBR, shadows, color/glare), Cycles (physical bounce/contact/glazing, when budget allows) and actual browser target (same cameras, no renderer-only illusion). Same state/source/baseline per engine. CPU structural preflight and active-only donor prune before explicitly bounded Patch cloud job. Actual engine version and expense only; never claim offline still equals browser quality.
6. Actual trusted native robot: entrance → every room → wardrobe/appliance/shower → return, sit/stand, TV/lights/lamps/curtains/fridge/freezer hinges, safe negative collision cases. Measure first meaningful frame, worst frame and P95 interaction on desktop/laptop/mobile versus accepted baseline; preserve old state/rollback. No visual-safety shortcuts or smaller collision avatar. Outside front and single left bay remain protected.
7. Independent reviewer examines actual proofs and ratings. Gate checks digest binding, observed material/texture correspondence, required rights/evidence, budgets, matched fixed camera sequence and measured review completeness; HOLD or EVIDENCE_PACKET_ELIGIBLE_FOR_REVIEW only, never automatic release. An evidence file with a valid hash does not establish its truth. Owner YES may authorize exact design review without authorizing publication.

## Prioritize geometry and physical scale before retouching lighting

- **Two dining chairs only (not accepted sofa)**: replace box silhouette with genuinely separate padded seat/shaped back, distinct frame, tapered/curved supports, seam and corner tuck, natural compression, plausible floor contact and compact clearance. Chair geometry should read from side and front. Add textile micro-normal/roughness and appropriate veneer at real UV scale. Protect table/sofa and walking envelope. Changing navy tint alone is not a solution.
- Sofa: pressure-sewn individual seat/back cushions, asymmetry support and actual seams; navy cloth sheen restrained and colored, not white grazing highlights. Fit separately to L or straight layout; retain seating anchor, collision and TV function.
- Bed: keep approved bedframe and bottom throw; make quilts white, physically draped/pressure supported, broad folds, seams, relaxed pillows with natural compression and neatness requested for each room. No repeated procedural ripple masquerading as cloth.
- Rugs, curtains, wardrobe garments: family-specific cloth parameters, edge binding, textile scale, gravity folds, track/hanger anchor and thickness. Curtains have true visible/retractable native states. No single material/pressure setting across fabrics.
- Cabinetry: real plank grain scale/direction, bevel/light catching edges, joinery, normal/roughness; no giant texture repeat. Real inner wardrobe shelf/rail, not painted impression. Existing PBR and verified layout preserved. No unmarked fixtures invented or claimed as-built.

## Material/lighting registry

scripts/quality/realism-presets-v1.json and its schema set illustrative families and PBR role examples; sRGB for color/emission, linear for data (normal/roughness/metallic/occlusion), tangent normal. Packed glTF roughness/metallic image may serve both roles; no inference that metallic factor must be nonzero. glTF does not carry Blender image color-space labels as generic metadata so verify source-node settings/UV and browser output, not simply image format. Source/licence + permission for SaaS derivatives must be recorded for each role.

Daylight through actual aperture, neutral fill/bounce with separate practicals; no global tint or blanket exposure fix to hide artifacts. Check white detail, contrast, deep navy visibility, wall material texture, contact and coherent reflections/glazing. Source photographs may provide a stylistic target, **not measured lux, exact as-built materials, or controlled exposure**. Use raw fixed-camera ROI crops (e.g. wall/sofa/wood/window/white bedding); compare local display-referred Y, highlight/dark clipping and chroma. Example prior Bronze style trial wall around Y160–185 is merely provisional; verify actual scene and source category. No permanent baked moving-leaf shadows or fake window lighting.

   ~~~powershell
   # Optional local Pillow dependency; same camera/exposure/lighting/ROI required.
   python scripts/quality/compare_crops.py --baseline PRIVATE_BASELINE.png --candidate PRIVATE_CANDIDATE.png --regions PRIVATE_ROIS.json
   ~~~

   ROI JSON is named integer pixel boxes [x0,y0,x1,y1], exclusive upper bounds. The tool rejects different dimensions/profile, reports image hashes, mean/median/p05/p95 Y, SD, RGB/chroma, clipped fractions; does **not** score quality or infer physical luminance. Raw RGB metric is display-referred; verify same renderer/color and independent inspection. Choose device budgets relative to accepted baseline before testing, never degrade image quality solely to satisfy arbitrary numbers.

## Owner-aligned rating

| Area | Max | Required evidence |
|---|---:|---|
| Materials | 25 | rights, role/scale, close seam/wood/cloth crops, natural reflections |
| Lighting | 25 | fixed raw day/practical states, contact, white balance, local contrast, aperture |
| Geometry | 15 | source overlay, evidence tier, actual fitted silhouette/joinery, no blocked routes |
| Reference fidelity | 20 | private style/plan comparisons and documented uncertain/as-built boundaries, filled but uncluttered |
| Browser performance | 15 | actual first frame, frame/interaction timing, baseline and native controls on each target viewport |

Missing/unrun evidence is HOLD: no invented score, no claim of 90, and no numerical mass-release gate overriding critical visual, collision, rights, authenticity or performance defects.

## Skills tied to stages

- floorplan-to-3d / planwalk / house-plan-designer: intake and source overlay, calibrate, shell. Preserve canonical adapter and never override validated plan or guess dimension; architectural-concept-design checks circulation, not survey truth.
- 3d-worldbuilding: Workbench, EEVEE, Cycles and inspect_blender_scene.py on saved .blend; source uncertainty, shared datablocks and versioned metrics. Prior reusable-fabric guide for seam support/contact and baked solver.
- Patch cloud Blender: active scene prune and private pack (cloud-production 78f7838 and render method 79cba12), preflight dry-run first and exact authorized credit budget. No paid jobs by this quality lane.
- Browser/robot: actual visible/functional/render parity and device timing from real input. Render screenshot alone is insufficient.
- Missing capability: complete glTF conformance beyond the narrow scanner. Khronos glTF-Validator official Apache-2.0 local CLI or Node package verifies GLB/accessors/images/extensions; use pinned reviewed local validator and report, not external model upload. No untrusted external skill execution. Cloth and material built-in Blender workflows preferred over paid or speculative third-party tools.

Primary references to consult:
- https://docs.blender.org/manual/en/latest/render/shader_nodes/shader/principled.html
- https://docs.blender.org/manual/en/latest/physics/cloth/examples.html
- https://docs.blender.org/manual/en/latest/addons/scene_gltf2.html
- https://github.com/KhronosGroup/glTF-Validator
- https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html

Related isolated branches: reusable-fabric-realism-pipeline-2026-12-25.md (e5d88a5); saas-layout-pipeline-v2-2026-12-25.md (2bbc91b); patch-cloud-private-render-method-2026-12-25.md (79cba12). Private raw source/receipts deliberately excluded. No runtime/application deployment.
