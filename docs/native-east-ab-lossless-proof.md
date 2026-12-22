# Native combined East + AB + lossless proof — HOLD routing

Source branch review/native-east-ab-lossless-2026-12-22 from 9f7115ffc5bc08b7986c248c1051e1df6c3329a8 (isolated east window review, auto-deploy disabled). No runtime URL change, no browser, no network or deploy. Existing native AB independently passed Google for four carving target ROIs with 367,706 off-target pixels unchanged, but this **combined packed derivative has not been tested in real native Google Maps**. No flattener or other geometry addition.

## Exact sequence

1. Input v4 SHA a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80, 20,245,304 B. Exact east candidate from c459b0b/9f7115f SHA 262b60fd6227b57cd65e40cfc3f31183d50869747852ca3e36ed2cd95507144f, 20,482,420 B. Original BIN prefix exact, old nodes, attributes, images, textures, all 41 old materials intact; only 4 exact triangles removed from original mesh25 primitive0, 35 retained source triangles exact and five new east meshes.
2. Apply proven AB metadata to material17 only: relink baseColor texture 23→1 and roughness 24→2 to identical descriptors/source image bytes, delete only `normalTexture`; normal/TANGENT accessor references and bytes remain. Exactly four owning primitives: EntranceLionMask_left/right and HERO_end_RB_cartouche_left/right. Other materials, east nodes/indices and whole stage BIN exact. Preserve numeric signed-zero accessor extrema: JSON.rawJSON('-0') for every -0, because ordinary stringify would normalize to +0 and fail strict metadata comparison. Pinned AB stage SHA 9e66fd01bdd7a5e9ffed69f1734e44acdfc737a898869b35a45da9f613ef8c80, 20,482,332 B.
3. Adapt existing lossless packing b917383 to accept **only exact signed-zero-preserving stage hash**. Prune unreferenced views/accessors/images/textures, retain all material slots/samplers and nodes, deterministic mechanical remap. No extension compression or texture re-encoding. Exact every retained view bytes and reverse remap validation; all 338 resolved primitive references (POSITION, NORMAL, UV0, TANGENT, other active attributes and indices) and all 44 material slots verified with exact image hashes, sampler descriptors and all properties except intended mat17 binding. Signed-zero metadata retained in derivative and machine snapshot.

## Results

| Stage | Bytes | Local gzip6 bytes | SHA-256 |
|---|---:|---:|---|
| Original native V4 | 20,245,304 | 13,267,351 | a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80 |
| East geometry only | 20,482,420 | 13,309,075 | 262b60fd6227b57cd65e40cfc3f31183d50869747852ca3e36ed2cd95507144f |
| East + AB | 20,482,332 | 13,308,825 | 9e66fd01bdd7a5e9ffed69f1734e44acdfc737a898869b35a45da9f613ef8c80 |
| East + AB + lossless | 18,154,576 | 12,869,082 | a0b3dda10cbd9c6175358a56c8f2d3679c261f40352efc955045a3253101e15c |

Net raw -2,090,728 B (10.33%) against current original v4 despite adding 20 windows; -2,327,844 B (11.37%) vs east-only. Local gzip6 -398,269 B vs v4; actual wire depends on response encoding/cache, no actual native time claim. 64 nodes, 58 meshes, 44 material slots, 121,226 triangles; east five groups of meshes wall212/reveal176/frame1568/sill272/glass144=2,372 added triangles, 20 window groups exactly preserved. New east triangles: zero collapsed or tiny ≤1e-9 m²; min local area 0.00070522 m². Exact unchanged old zero-area exception: 12 triangle ordinals 0–11 in mesh6 primitive0 HERO_glazing_bar.011 (original v4/east/stage/final); independent NumPy scan confirmed identical. No new collapsed triangles; **not zero total**. Existing degenerate faces neither altered nor removed by this proof. No geometry beyond prior east review.

All five protected original asset hashes verified before/after, no source/UV0/normals/roughness image/AO changes. Existing source materials and images remain intact; only unused image buffers removed from derivative. No proprietary drawings/photos or binary generated assets committed. Machine-readable proof contains per-primitive references and data hashes.

## Reproduction (local Node 26, no installs)

```powershell
node scripts/native-east-ab-lossless.mjs <exact-public-dir> <exact-east-candidate.glb> <new-empty-output-dir>
$env:BH_COMBINED_QA_PUBLIC_DIR='<folder containing all five locked assets and exact east candidate>'
node --test scripts/native-east-ab-lossless.test.mjs
```

The output directory must not exist. Six tests passed: exact combined snapshot and signed-zero preservation; source v4 tamper; east index pointer tamper; alias tamper; wrong material17 primitive tamper; repacker rejects unpatched/tampered stage. Inputs are fail-closed pinned SHA gates. Generated binaries and full QA JSON in sibling qa-combined-final; root may back up code/manifest only. Audit HOLD integration/default/production until actual authorized native Google A/B, visual acceptance and timing of combined model. Preserve known original and AB-only rollback.
