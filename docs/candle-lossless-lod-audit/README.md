# Candleholder transfer and LOD crop audit — HOLD

Exact source d1eba2b7; existing Poly Haven (CC0) attribution in furnishingManifest. Nothing staged into public, no runtime/default or original asset URI/bytes changes, no Cline, no GPU/browser/live network. Review branch deployment guard unchanged. Derived binaries and full CPU geometry JSON live outside the repo, in the private local proof directory; no original images duplicated. Reproduce with existing locked meshoptimizer 1.1.1, Three's existing production MeshoptDecoder, Python and NumPy:

    node scripts/probe-candle-geometry.mjs lossless <new-proof-dir>
    node scripts/probe-candle-geometry.mjs lod <new-proof-dir>
    node scripts/verify-candle-loader.mjs <proof-dir>
    python scripts/probe-candle-projection.py <proof-dir>

The source 15,631 B GLTF + 1,189,088 B BIN are guarded by two SHA-256 hashes. All 14 URI references (13 unique input images; duplicate flame is already shared) remain unchanged. Images contribute 8,298,487 compressed file bytes; estimated texture footprint with mipmaps is still 69.3 MiB, not measured VRAM. Both outputs leave the original texture resolution untouched. Preserve unmodified originals for any future comparison.

| Geometry payload | Bytes | Triangles per master | Three audited lounge slots | Saving vs 44,628,710 B full raw scene source |
|---|---:|---:|---:|---:|
| Source JSON + geometry BIN | 1,204,719 | 41,936 | 125,808 | none |
| Lossless compressed GLB | 897,404 | 41,936 | 125,808 | 307,315 B / 0.69% |
| Experimental LOD + compression | 499,204 | 21,664 | 64,992 | 705,515 B / 1.58% |

Those are requested file bytes before HTTP encoding/headers and static possible triangles, not measured actual network bytes, draw count or Walk improvement. LOD removes 48.34% of this prop's triangles and 3.13% of the earlier full furnished static clone triangle estimate; no draw/material/shader count change. The generator keeps the actual source nodes and materials, never moves retained vertices, and leaves flames/wax untouched while decimating only the three candle-holder supports. Lossless GLTFLoader proof compares all seven primitive matrices, positions, normals, UVs, indices and material names exactly. Real decoder ran offline with placeholder textures solely to avoid DOM/requests; actual external textures were not re-rendered.

LOD CPU comparison uses 160/320 square orthographic projections (four differing heights/azimuths each), depth-selected per-pixel interpolated normals, UVs and materials, without lighting or normal map sampling. Same masks/shaders are not inferred. Silhouette IoU 99.43–99.73%, same material ≥99.9779%; zero degenerate triangles in both, and only one extremal boundary moves 0.062mm in source units (~0.011mm at size-normalized scene scale). Common same-material pixels: normal p95 4.26–5.60°, p99 7.58–12.05°; UV p95 1.10–1.96 original texels; rare UV outliers hundreds of texels and depth separation 31–57 pixel-equivalent units indicate altered surface/occlusion in thin parts under the geometric proxy. Those tails are not a textured screenshot verdict; they block a defensible close-up parity claim, especially for brass highlight behavior.

Disposition: **HOLD runtime/production**. Lossless is verified but too small to justify adding a route as a Walk fix; the LOD fails to establish close-up parity and the unchanged texture residency dominates this prop. If revisited within a group of small props, retain an exact close-up baseline and compare actual device Walk traces and representative material/normal renders before shipping. Do not use the LOD to claim improvement in first-shader work or Ground Floor Walk. No optional path was added merely to demonstrate a small transfer saving.
