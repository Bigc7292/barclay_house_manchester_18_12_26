# Barclay House • review branch • 20 December 2026

Source is Bigc7292/barclay_house_manchester_18_12_26 at 3c1769f. The starting Git tree matched ff68667cdceb2dcf4bad2fa25219dbfff0b17e98. Review only on chatgpt/barclay-house. No new dependencies, no edits to apartment geometry, no private drawings, no keys or downloaded Google content.

## What changed

- Maps 3D retains Google's surroundings and adds a reversible project-model comparison. The project footprint defines a flattening zone, separate from the GLB. Both are removed on a reported load error or when switching to the original. Silent rendering or alignment errors need a visual check.
- The dev, test and build scripts generate public/hybrid/barclay-maps.glb from the existing hero4c.glb using core glTF materials and the project origin. The lead-grey finish is informed by the [roofing case study](https://www.enviroplyroofing.co.uk/case-study-barclay-house/). The dark enclosure and glazing are indicative. No photograph is embedded. The geometry remains unverified against current construction.
- Building opens the standalone viewer with four presets and simulated lighting. Maps, building and apartment views load on demand. Without a configured browser key, the home page opens Building. Direct Maps navigation explains missing configuration. Auth errors are distinguished from quota errors.
- Labels and movement panels start retracted. Opening Move retracts the dock. Desktop camera buttons can wrap. Destination markers appear with route exploration. The Routes library loads on destination selection. Partial and illustrative journeys no longer display Google travel times. Places, Solar, Weather and separate Tiles calls are not activated in this change.

## Reproduce and check

Use Node 24 and the existing project dependencies. Run npm run lint, npm test and npm run build. Use the package build script so the model is staged before Vite. See [local test log](./GOOGLE-CHECKS.txt). The tests include mock map attachment, rollback and unsupported API cases. A shared Three.js chunk still exceeds the Vite size warning threshold.

Set VITE_GOOGLE_MAPS_API_KEY in the existing Vercel project's branch-specific Preview environment. Browser keys are visible to clients. Allow only the exact preview origin and needed services (Maps JavaScript API plus Routes API for journeys). Rebuild after configuration changes. Never print credentials. Keep production settings separate.

1. Open /?space=map3d and alternate Show Google original and Show project model. Check the roof from above, street and canal. Look for displaced foundations, missing tiles, surviving old roof fragments and damage to neighbours.
2. Check /?space=building&preset=roof and front, canal and overview. Exercise the tour, the original interiors, share links and narrow screens. Confirm attribution remains readable.
3. Test walking and driving separately. Verify the result or the illustrative-path warning. Check Google Cloud usage and applicable credits before wider access.
4. Review the current geometry against dated evidence before sign-off. Live Google alignment, mobile performance and account configuration are outside the local test run. Revert the review commit on this branch to roll back.

[Mesh flattening](https://developers.google.com/maps/documentation/javascript/3d/mesh-flattening) · [glTF models](https://developers.google.com/maps/documentation/javascript/3d/models) · [Vercel environments](https://vercel.com/docs/environment-variables)

## Viewing modes and preview configuration

The first preview built from fe798d3. The project already serves barclayhousemanchestergf.vercel.app. A VITE_GOOGLE_MAPS_API_KEY override was added for Preview on chatgpt/barclay-house only, using the existing browser key. No changes to production configuration or Google restrictions. Exact preview host for Google referrers is barclayhousemanchester181226-git-2c4ba0-colin-loaders-projects.vercel.app. Localhost access is unnecessary.

Explore starts with general navigation and plans. Professional exposes measurement, inspection, wall and section tools in supported interiors. Presentation starts the existing tour, requests fullscreen where supported, hides the main toolbars and pauses on tab changes. Use the close button or Escape to leave. Check mode changes, pause, replay, share and exit on desktop and mobile before approval. The existing canal illustration and west photograph are different assets. A matched photographic canal view is still missing. No new geometry is inferred.

## Follow-up: map alignment and shareable views

- The Maps-only model now requests a 270° clockwise tilt about X. This is the testable conversion from the project GLB's east/up/south axes to east/north/up at the map anchor. The shared asset, scale, ground clamp and flattening footprint are unchanged. See the [Maps orientation reference](https://developers.google.com/maps/documentation/javascript/reference/coordinates#Orientation3DLiteral).
- The preview starts with Google original. Choose **Show project model** to check the replacement. Verify vertical walls and the Whitworth Street entrance, ground contact and surviving Google mesh at Street Front, Close Facade, Entrance, Aerial and Rochdale Canal. Only tune altitude or footprint after these checks; widening the mask could affect neighbouring geometry.
- The address bar now follows the active view and camera preset without creating a history entry for every change. The copy button uses the same URL.
- The roof remains indicative. The original setting in this app already uses Maps JavaScript 3D under the existing Google Maps Platform key; that does not establish the Manchester imagery capture date or a newer paid imagery tier. Compare the original view with dated, current references before drawing a conclusion.
- No production or basement changes.

## Reference-led exterior finish

Street Front and a high-angle preview capture confirmed the model was upright, with the correct frontage and a readable entrance. The images did not establish survey-grade placement or justify expanding the Google mesh mask. Orientation, position, footprint, and original map defaults are unchanged.

The roofer's [completed-work case study](https://www.enviroplyroofing.co.uk/case-study/barclay-house/) and [street-side](https://www.enviroplyroofing.co.uk/wp-content/uploads/2026/09/Barclay-House-1-1024x576.jpg) and [canal-side](https://www.enviroplyroofing.co.uk/wp-content/uploads/2026/09/Barclay-House-2-1024x576.jpg) photographs show welded lead-grey membrane, vertical enclosure ribs, and lighter stone. The Maps GLB uses small generated, embedded textures for the membrane and enclosure and a lighter stone colour. Texture repeat sizes and colours are indicative, not a measured match; the source photos are not embedded.

The model does not add railings, plant, drainage positions, or alter enclosure geometry without measurements or additional evidence. The standalone model, interiors and basement are unchanged. Compare the preview in Aerial and Street Front, checking for visible seams and ribs without moiré and for a brighter, less yellow frontage.

Validation: type-check, all 18 tests and the production build passed. Khronos glTF Validator reported zero errors and the same three existing tangent warnings as the previous overlay; the GLB grew by 4,768 bytes. Live Google Maps texture rendering still needs a preview check.

## Drawing-based rooftop enclosure

- Source: Howard & Seddon drawing 12982/2017 Rev A, *Proposed 5th Floor / Roof Plan*, Building Regulations issue, 30 July 2025, 1:50 at A0. The written 1–10 and A–G grid chains establish plan scale; they are not external roof dimensions.
- Traced only the schematic exterior envelope of the stepped roof core. Registered it from the west end of the Whitworth Street roof edge using the existing base mesh’s eastward edge direction, then checked all six corners against the existing 13-point deck. The export converts from the roof body’s frame to the enclosure node’s parent frame, and a regression test checks the six points after that transform. Coordinates are a drawing-based approximation, not survey coordinates. The private drawing, shaft layouts and original photos are not included in the repository or build.
- Preserved the previous vertical bounds because the plan does not verify the enclosure or parapet heights. No new roof slopes, plant, vents, rails, drainage geometry, street footprint or neighbouring mesh changes are represented in this pass.
- Maps and the standalone Building/Roof views now load the same generated exterior GLB. The standalone camera retains its original coordinate frame. Interior models, basement, original GLB, Google fallback, mask, altitude, and production are unchanged.
- Rollback point: preview commit `6635065086d3954c0a19e17d7c73503a649424c5`, the previously deployed exterior finish. Revert this change on the preview branch rather than rewriting its history. Build from the exact repository revision to regenerate the model with the Bun lockfile; the generated GLB is not committed.

Validation: TypeScript and all 20 unit tests passed. Khronos glTF Validator reported 0 errors and 2 existing tangent warnings. The signed-in Google Maps renderer still needs a live visual check.

## Full façade finish rollout

The approved single-bay study informed the finish, not the building dimensions. The existing complete exterior retains all original position/normal accessors and its triangle geometry; the stepped rooftop enclosure and georeferenced mask/anchor/rotation are unchanged. A combined upper façade mesh is partitioned into its original backing-plane triangles and ornament triangles using source-local depth and normal tests; its triangles are preserved exactly (regression tested). The flat backing receives an indicative staggered joint texture without double-painting the existing lower rustication or cornice/ornament.

- Independent CC0 Sandstone Cracks maps from Rob Tuytel / Poly Haven: diffuse, roughness, OpenGL normal, and an author-generated upper ashlar variant. These are comparable materials, not a site scan. The [material source notes](../assets-handoff/barclay-3d/materials/README.md) explain the processing. No external network fetch is required at build time.
- Metric local-coordinate UVs, authored tangent frames for the new stone normals, conservative vertex-color changes for broad mineral variation, lower-level dampness, and sheltered surfaces. Painted dark frames are slightly satin. The glass uses opaque blue-grey core PBR with variation and a lowered roughness, rather than uniform black; this is an exterior-only reflection approximation, not an accurate view into apartments.
- Maps uses standard embedded glTF PBR only; no Draco, transmission extension or downloaded Google data. Building and Roof views reuse the same generated asset as Maps. Existing interiors and basement are unchanged.
- Demo-map original roof is reportedly still outdated (Colin's check). Google's official Tile API page describes the same source as Google Earth; a paid plan is not evidence of newer imagery. Do not assert that a separate paid feed was visually verified.
- Rollback: revert this commit on the preview branch, or recover the preceding source commit `59df73e` and regenerate with the Bun lockfile. No main/production changes.

Validation: type-check, 21 tests and build passed. Generated GLB 4,933,484 bytes; zero glTF validator errors and two pre-existing tangent warnings. Matched Blender comparisons and local standalone Front/Roof browser load passed. Live Google Maps visual verification remains pending.

## Canal and rear elevation finish

Following the front-face rollout, compared the canal-side Blender render against the contractor's completed-project photographs. The original dark-brown concrete diffuse was visually inconsistent with the lighter neutral rendered rear elevation. The two existing concrete-block materials now share an independent low-contrast, neutral grey render texture derived from the same CC0 source, at roughness 0.84, with broad vertex weathering and no coarse stone normal. This is a visually informed approximation, not a verified render specification. No rear geometry, openings, placement, roof or interiors changed.

Final generated core-PBR GLB: 4,963,236 bytes, zero Khronos glTF validator errors or warnings. Type-check, all 21 tests, build, and actual standalone Canal and Front browser loads of the exact asset passed. Blender rear comparison rendered. Live Google Maps rendering still requires owner visual review. Roll back the rear-only pass to preview commit `fd7515797a91fb94394e34649d329b48f70306af` by reverting the follow-up, not rewriting history.

## Entrance inscription

The original `HERO_entrance_lettering` mesh was exported horizontally at the building origin rather than on its doorway panel. Reoriented and registered its existing glyph mesh onto the existing `HERO_entrance_sign` plane, centered within the panel, with a pale stone backing and dark, matte carved-letter appearance informed by Colin's reference. Existing letter shapes were retained; exact historical font, engraving depth and dimensions are not independently measured. No new doorway structural geometry. Regression confirms orientation, centered position, placement on the sign face and contrast. Type-check, 22 tests, build, and core glTF validator (4,963,288 bytes, 0 errors/0 warnings) passed.
