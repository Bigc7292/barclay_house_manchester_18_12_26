# West service yard and Building finishes | 20 December 2026

## Corner and yard cleanup · 21 December 2026

The initial four-strip trial fbe9e22 crossed the red neighbouring wall in close view. Retracted the western edge by roughly 1.1 scene metres and tightened its regression bound.

Reduced the 20-panel experiment fad1c92 to four longitudinal strips after slow browser captures. The exact cause of the delay is unconfirmed.

The three yellow annotations identify additional temporary materials. The project default now includes the corner return and opposite yard edge. Use yard=middle for the earlier tower-only treatment (9d1a630), yard=corner to omit the opposite edge and paving, or yard=off to disable all yard changes. Show Google original removes the project overlays. Restore 9d1a630 for the prior code.

Test 583ce69 cleared the raised corner but exposed construction colours at ground level. Trial dc2888b covered the marks in three obvious patches. The final treatment uses illustrative panels with a darker margin along Barclay House. These cover the old white site item and containers within the marked area. The screenshots identify temporary material, not surveyed utility locations. Panel dimensions and colours are presentation choices. Retain the gate, neighbouring building and canal wall. Check for texture bleed and raised edges after Google imagery updates.

## 21 December 2026 update · preview only

Supersedes the earlier decision below. The project view uses a second flattener along the west wall. Open with yard=off to compare the previous project footprint or model=google to see the original capture. Roll back to 657620b on a new branch for the pre-trial code. Both masks and the model detach together on error.

Checked the existing west endpoints and northwest return against [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ways 100646649, 100646688, 100646671 and 449235693. The three building points agree within about 0.11 m in project coordinates. This confirms registration to the same mapping source, not survey accuracy or utility positions. The mask offsets are visual settings. The original main polygon, surrounding model, basement and GLB are unchanged.

Trial 17401a9 left a blue fragment even when widened. In 42dc9cb the longer 2.4 m test left a red upright. The 2.8 m canal end with 3.2 m farther along the wall cleared both tall structures. Compared at heading 166°, 52° tilt / 85 range, 30° / 68 and 5° / 84. The neighbour, wall, white block and canal edge remained visible. Some residual ground colour and a very dark west elevation remain. Avoid widening into the utilities. Recheck after imagery updates.

## Maps decision

Production was READY on main at 1dc47d2. Only docs/ASTRA-HANDOVER.md changed after 29113ff. A local backup branch references 1dc47d2. Git connectivity and the heritage model checksum matched the handover.

Reproduced the marked area on the production domain in Chrome WebGL at 920 × 650. Use the [project view](https://barclayhousemanchestergf.vercel.app/?space=map3d&preset=aerial&tod=noon&model=project&camera=53.47431%2C-2.24465%2C40%2C166%2C52%2C85) and [Google original](https://barclayhousemanchestergf.vercel.app/?space=map3d&preset=aerial&tod=noon&model=google&camera=53.47431%2C-2.24465%2C40%2C166%2C52%2C85).

At 52° tilt and range 85 the roof and rear windows change. The blue tower and red hoist remain beside the building in both views. The adjacent white object and canal edge must survive removal. The project side wall also looks very dark. At the original 12° tilt and range 52, a model and flattener were attached but the project roof was not visually confirmed in the capture. Use the oblique view to check model readiness.

Reviewed M21K, M22H and M25C. The proposed 6094 mm clearance and 1000 mm setback do not locate the hoist. No verified third control point or current utility boundary was established. No mask was applied. Before any clipping test, register permanent corners independently, check a third surveyed point and identify the white structure. Reject any cut affecting the retaining wall, utilities, neighbour or towpath.

## Building preview

The two named Burmantofts materials share the limestone normal and roughness textures. Retain the colour, maps and joint layout. Use roughness 0.59 and normal scale 0.11 on both glazed finishes only. These are visual settings. The lower Portland stone material stays unchanged. Use filtered directional shadows and fade the stage shadow to zero beyond the model bounds over 12 scene units. No extra light or reflection pass.

Local Windows checks used npm with legacy peer resolution and no lockfile write after Bun failed with EBADF in its temporary directory. Run the frozen Bun install in a compatible environment before release. Type check, tests and build passed on baseline (37 tests) and preview (38 tests). Build warnings include large chunks and Vite config compatibility. Compare front noon and night, roof and canal in software WebGL. Physical device performance remains open.

No changes to the shared GLB, Maps placement, basement, water, routes or interiors. Roll back by reverting the preview change. Production remains separate.


## North façade overlap diagnostic (opt-in)

At the 213° Maps view, Google's old blue window grid bleeds through the project façade. This opt-in adds a second, convex flattener overlapping only a narrow band inside the existing OSM 100646649 building ring. It tests whether a separate ring avoids incomplete flattening at the rear edge. The band is diagnostic, not a survey or a new building footprint. No point is north of the existing rear wall segment, and the existing main and west yard masks, model, paving, and default view remain unchanged.

Append `&north=inside` to the 213° project preview link, compare against the same link without the flag, then repeat at an oblique canal view. Reject the candidate unless the blue strip is visibly reduced, window detail and both permanent canal edges are preserved, and Show Google original is unchanged. Remove the flag to roll back immediately. This does not target the east corner/yellow marking, where the stair and access geometry are not independently resolved. No visual outcome is claimed until an authenticated Maps render has been compared.

## West elevation and paving
The Maps-only finish adds weathered concrete, lighter west glazing and lower wall shading. The generated paving uses a 0.48 local vertical offset for display clearance, not an as-built level. The old four strips remain underneath as fallback. Use finish=legacy to compare. The standalone GLB, tower controls and north diagnostic remain intact. Previous preview dfa9acc. The integrated local suite passed 43 tests.

## East passage preview
From 292fb08. Two separate Maps flatteners follow the east elevation and street return. Clearance margins are visual approximations. Preserve the access recess and original model. Compare with east=off at camera 53.4742441,-2.2440472,32.4412497,178.0216029,21.9246196,68.4043561. All 44 tests passed.
At a702886 the windows cleared but street-end ground imagery remained. Added an illustrative ground-clamped paving strip and widened only that short mask. Same east=off rollback.
At 9f9780b detailed tiles still showed a pile outside the recess. Added a third narrow strip continuing the long wall past its tip. No change to the recess itself.
At 2088265 the outer strip was visible beside the remaining pile. Extend ground colour only toward the short return. Raised access features are not targeted.
