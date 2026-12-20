# Barclay House · technical continuation handover — 20 December 2026

## Working target and constraints

Repository: Bigc7292/barclay_house_manchester_18_12_26
Development branch: chatgpt/barclay-house
Stable branch preview: https://barclayhousemanchester181226-git-2c4ba0-colin-loaders-projects.vercel.app/
Production: https://barclayhousemanchestergf.vercel.app/ (not modified by this continuation)

Continue in the isolated preview branch only. The basement is explicitly out of scope. Keep release and rollback logs, source-level backups, and the Vercel/GitHub commit in sync. Do not merge or publish production without the owner's explicit instruction. No new paid APIs/services were activated in this continuation. No secrets are in the repo.

## What was inherited and what changed

| Revision | Change | Verification |
| --- | --- | --- |
| `9a23b9d` | Astra baseline: Maps custom GLB + native flattener, Google original/model comparison, standalone exterior, viewing modes and tour; initial orientation was sideways | Earlier report, 18 tests |
| `f77b954` | Maps-only tilt 270 degrees (world Y-up to geographic Z-up); original Google default until project model selected; address bar follows active view/preset and share link | 18 tests, build, desktop/mobile-width share browser checks; owner screenshot verified upright front, entrance visible |
| `6635065` | Embedded lead-grey membrane seams, dark enclosure ribbing and lighter stone on Map overlay | 18 tests, Blender before/after, zero glTF errors, preview READY |
| `59df73e` | Proposed drawing-based repositioned six-corner stepped roof core; transform parent frame correctly; Maps/Building consume one generated GLB | 20 tests incl. plan corner check, build, glTF 0 errors, Blender and actual standalone browser load |
| Current revision | Building-wide scanned stone and glazing; authored metric UVs and tangent frames, roughness, normal, local dirt/variation and upper backing-plane joint pattern | See detailed validation record below |

Original source `public/hero4c.glb` is unchanged. `scripts/prepare-map.mjs` generates `public/hybrid/barclay-maps.glb` from it during dev/test/build. Modules `roof-finish.mjs`, `plan-enclosure.mjs`, and `facade-finish.mjs` are deterministic. The standalone exterior compensates for the map asset's recentering so its previous camera coordinates remain valid. No changes to apartment meshes, the basement, map mask dimensions or Google terrain placement.

## Sources and evidence quality

- Building photo references: Enviroply Roofing's completed project case study and street/canal photos, https://www.enviroplyroofing.co.uk/case-study/barclay-house/. Contractor describes lead-grey waterproofing, seam welds and roof drainage. Photos support visible dark cladding and perimeter details, not measured geometry.
- Owner-supplied architectural drawing 12982/2017 Rev A, 30 July 2025, Proposed 5th Floor/Roof Plan, Building Regulations issue, scale 1:50 A0. Grid extents not building exterior dimensions. Enclosure shape and XY position are plan-derived, height is from the prior model and remains provisional. Do not treat the plan as as-built or convert its benchmark to WGS84 without survey datum reconciliation. The private plan and reference image are not committed or redistributed. Owner also supplied a visual stonework/masonry/material reference sheet (not a verified specification).
- Scanned stone: Rob Tuytel / Poly Haven Sandstone Cracks, CC0, processed to compact embedded maps. Comparable sandstone, not a scan of Barclay House. The row/joint pattern, weathering and glazing tints are illustrative. See [material notes](../assets-handoff/barclay-3d/materials/README.md).
- Owner reports demo API's original roof remains outdated. Google's official Map Tiles page says Photorealistic 3D Tiles shares the 3D map source with Google Earth. Paid billing/subscriptions are not evidence of newer imagery. Public viewers in this cloud browser lacked WebGL; separate paid-map actual capture at this location not verified. No new key or platform plan was purchased.

## Standalone Blender/asset work (not part of the deployed source)

One representative bay, not a reconstruction of exact existing openings, served as a local prototype. Modeled rusticated joints, segmental opening, mullions, deep reveals, cornice/dentils/corbels. v02 Blender master has packed CC0 scan maps and procedural color, bump and dirt layers. Separate test GLBs: core maps file (3,330,784 bytes); Draco Three.js version (1,350,752 bytes). Both validated with 0 errors, same 26,616 triangles, eight real Three.js draw calls, same bounds. Do not use Draco in native Google Maps. The approved material treatment informed this rollout; the approximate bay was not repeated across actual architectural geometry.

Tools installed and verified in an isolated Linux cloud workspace:
- Blender 4.3.2 with Python/Cycles; 3D World Building skill available. Existing project-local UV and export tools.
- TexTools 1.6.1 registered 59 UV operators; reopened isolated preferences and measured/set a 1 m UV test plane from 512 to 256 px/m. Bake operator registration tested, not a complete TexTools bake.
- Bob 0.1.10 verified publisher SHA-256; standalone demo generated a watertight bevelled stone GLB with zero validator errors/warnings and a render. No equivalent whole-façade performance benchmark. Keep Blender as editable master; Bob is optional for rapid experiments.
- glTF Transform, Draco, Khronos validator, and Three.js used for actual browser export verification.
- Scenario Skills was reviewed but not connected (hosted API requires paid access; current Blender plugin needs Blender 5.0+). No extra paid convenience addon or no-source photogrammetry workflow was installed. No new credentials requested.

## Reproduce and verify

Use the branch above, existing Bun lockfile and Node 24: `bun install --frozen-lockfile`, `npm run lint`, `npm test`, `npm run build`. No build-time texture downloads; run the package build script, not Vite alone, to stage the generated GLB. Check `docs/GOOGLE-REVIEW.md` for details and rollback instructions.

Manual preview sequence: Building/Front and Building/Roof share the asset; Maps launches Google original by default. Select Show project model, then Street Front, Close Facade, Entrance, Aerial, Canal and Viaduct. Compare before/after; check material appearance, old Google mesh, foundation level, attribution, roof edge, and neighbouring buildings. Verify on mobile and WebGL-capable Chrome. Keep no-key fallback and interior controls intact. Paid Tiles comparison has not been visually verified.

## What to work on next

1. Review owner screenshots of live Maps shader appearance, especially opaque window reflections and the stone color against surrounding photogrammetry. Do not claim parity from Blender renders alone.
2. Obtain current as-built exterior elevations and roof sections before changing heights, rooftop rails or individual opening dimensions. Refurbishment photos show rails and fittings; proposed plan indicates provisional layout only.
3. Add finer, source-led ornament/sills and localized stains on measured geometry. If exact textures/photogrammetry are needed, request properly licensed owner/contractor photographs or survey data; do not reconstruct or extract Google's textures/geometry.
4. Optimize LOD and real-device performance. Keep the existing sites/branches, tour, interior routes and basement exclusions. Avoid broad changes to the Google mesh mask unless evidence confirms intrusion.

## Full exterior validation record

- `npm run lint`, **21/21 unit tests**, and `npm run build`: passed. Added source geometry/index identity regressions, a proof that upper plane/ornament triangle partition is lossless, tangent normalization/counts, embedded PBR maps and opaque exterior glazing checks. Existing roof six-point registration and rollback tests still pass.
- Generated GLB: 4,933,484 bytes (previous 4,085,756 bytes, +847,728). Khronos glTF Validator: zero errors; two existing generated tangent-space warnings on the older concrete textures, unchanged from the baseline. New stone tangents are explicit. No glTF extensions.
- Matched before/after Blender Cycles Street render and aerial render inspected. Real headless Chromium/WebGL standalone Front and Roof interactions loaded the exact SHA-256 of that revised GLB and had no page errors. Live Google Maps visual comparison remains pending.

## Follow-up: lighter canal/rear render (latest revision)

The front finish was committed as `fd7515797a91fb94394e34649d329b48f70306af`. A second reference-led pass corrects the dark-brown concrete texture on the two existing rear concrete-block materials to a light neutral matte render, based on contractor photographs rather than a measured material sample. A compact CC0 scan-derived color texture, metric UVs and subtle vertex weathering replace the previous coarse concrete maps. Roughness 0.84; no coarse normal. Rear and front geometry, roof, map placement, interiors and basement remain untouched.

Final validation supersedes the asset count above: 4,963,236-byte core-PBR GLB, zero Khronos validator errors **and zero warnings**. Type-check, all 21 tests and production build passed; standalone Canal and Front browser checks loaded the exact revised GLB with no page errors. Matched rear Blender renders were generated. The actual live Google Maps appearance is not verified. Roll back just the rear finish by reverting to the preceding front-finish commit's tree, without rewriting preview history. Main/production must remain untouched.

## Entrance inscription correction

Colin specifically requested the BARCLAY HOUSE lettering over the entrance. Existing glyph mesh `HERO_entrance_lettering` was lying horizontally at the building origin and the panel was dark. The new deterministic `scripts/entrance-finish.mjs` puts the original glyphs upright and centered onto the original entrance panel, gives the letters a darker matte carved-stone appearance and the backing a pale stone tone. Original glyph topology is retained; no door dimensions changed, lettering is not a measured historical engraving. The original source GLB is unchanged. Type-check, 22 tests, build and glTF validation (4,963,288 bytes; 0 errors/warnings) passed. Rollback rear-only state is preview commit `adbb0d41be2a9636c1c7152ce610c2ad8871de95`.

## Additional installed toolchain (20 December 2026)

Colin explicitly requested installation of the relevant Gemini recommendations. In the isolated cloud Blender 4.3.2 environment, MCP for Blender (upstream commit 4cae3ff6fd797c89a04a954a27f837d7dbcebc78, server 2.6.7), Poly Haven Assets v1.1.11 (compatible with Blender 4.3), and DeepBump v8 are now installed alongside TexTools and Bob. All four Blender add-ons reopened enabled. DeepBump ran a real CPU inference on CC0 project stone using ONNX Runtime 1.21.0 (compatible with Python 3.13), producing a finite 256x256 normal map. The MCP server initialized with 13 tools and the add-on directly inspected a scene; a live graphical Blender connection is **not** established because the cloud workflow is headless. The listener is opt-in and loopback-only, with telemetry off. Poly Haven asset-browser registration was verified, not live fetching. Existing genuine scan normals remain preferable to inferred normals. No third-party paid API or service was activated; Scenario/photogrammetry require additional access or suitable source data. The isolated toolchain is a separate backup with pinned release archives, dependency locks, smoke logs and restore instructions; no credentials or installed packages are committed to the web repository.
