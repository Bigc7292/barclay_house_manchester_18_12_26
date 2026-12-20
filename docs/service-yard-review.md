# West service yard and Building finishes | 20 December 2026

## Maps decision

Production was READY on main at 1dc47d2. Only docs/ASTRA-HANDOVER.md changed after 29113ff. A local backup branch references 1dc47d2. Git connectivity and the heritage model checksum matched the handover.

Reproduced the marked area on the production domain in Chrome WebGL at 920 × 650. Use the [project view](https://barclayhousemanchestergf.vercel.app/?space=map3d&preset=aerial&tod=noon&model=project&camera=53.47431%2C-2.24465%2C40%2C166%2C52%2C85) and [Google original](https://barclayhousemanchestergf.vercel.app/?space=map3d&preset=aerial&tod=noon&model=google&camera=53.47431%2C-2.24465%2C40%2C166%2C52%2C85).

At 52° tilt and range 85 the roof and rear windows change. The blue tower and red hoist remain beside the building in both views. The adjacent white object and canal edge must survive removal. The project side wall also looks very dark. At the original 12° tilt and range 52, a model and flattener were attached but the project roof was not visually confirmed in the capture. Use the oblique view to check model readiness.

Reviewed M21K, M22H and M25C. The proposed 6094 mm clearance and 1000 mm setback do not locate the hoist. No verified third control point or current utility boundary was established. No mask was applied. Before any clipping test, register permanent corners independently, check a third surveyed point and identify the white structure. Reject any cut affecting the retaining wall, utilities, neighbour or towpath.

## Building preview

The two named Burmantofts materials share the limestone normal and roughness textures. Retain the colour, maps and joint layout. Use roughness 0.59 and normal scale 0.11 on both glazed finishes only. These are visual settings. The lower Portland stone material stays unchanged. Use filtered directional shadows and fade the stage shadow to zero beyond the model bounds over 12 scene units. No extra light or reflection pass.

Local Windows checks used npm with legacy peer resolution and no lockfile write after Bun failed with EBADF in its temporary directory. Run the frozen Bun install in a compatible environment before release. Type check, tests and build passed on baseline (37 tests) and preview (38 tests). Build warnings include large chunks and Vite config compatibility. Compare front noon and night, roof and canal in software WebGL. Physical device performance remains open.

No changes to the shared GLB, Maps placement, basement, water, routes or interiors. Roll back by reverting the preview change. Production remains separate.
