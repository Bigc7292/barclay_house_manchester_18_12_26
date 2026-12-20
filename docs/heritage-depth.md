# Exterior shading study | 21 December 2026

Parent preview aa6d6ee. Keep the previous deployment and the intact heritage GLB for comparison. Production remains separate.

The asset preparation script reads the shared heritage model, builds a spatial index of its triangles, and samples occlusion around 38,641 masonry vertices. The 0.48 scene-unit sampling radius, 0.009 offset and 43% maximum attenuation are artistic settings. The result is static even as the sun moves. Coarse triangles may smooth out detail or spread shadow too far. Check cornices and sill edges at close range.

Both renderers use the same generated core GLB. Glazed ceramic roughness and normal scale now travel in that file. There is no additional browser rendering pass. The bake adds build time. The source remains public/barclay-heritage.glb and the generated asset is public/hybrid/heritage-depth.glb. Run node scripts/prepare-map.mjs before a standalone Vite invocation. The package scripts include this step.

Local checks used the existing npm dependencies. Type checking, asset preparation, the Vite build and 39 tests passed. The source checksum stays pinned. The new comparison verifies all binary bytes outside the selected colour channels and checks the JSON apart from the intended ceramic properties. Software WebGL captures cover front noon, entrance, night and canal. Check live Maps after preview deployment, including Google original and project mode. Revert this change on a new branch from the preview to restore the earlier asset path.

No changes to construction masks, footprint, roof, openings, basement or water. No external imagery used. Video production and capture-based reconstruction remain separate from this study.
