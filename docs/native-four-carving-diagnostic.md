# Native Maps four-carving material diagnostics — HOLD

**Source**: isolated branch from 2632d61aa30d8189d5cf7671807db15b614ac0fe. No production, key/referrer, live deployment, main, Cline or protected assets changed.

## Observed fault

Actual current production Maps screenshot (prior run) `QA_BUG_AGENT_001_2026-12-22/production-map-key-recheck-20261222-190421/mobile-map-before.png` (780×1688) shows four jet-black silhouettes centered approximately (83,1091), (356,1082), (419,1079), (682,1066): end cartouches and two entrance lion masks. Other upper motifs are pale. The corresponding exact standalone 182ed2bd Noon image and earlier V3 Night show these four pale; no current proof of a standalone black carving. Real reference photos show limestone relief with cavities and local grime rather than black entire surfaces.

These four and only these four native primitives use material 17 `Portland_stone.002` (6864 ×2 lion tris; 5584 ×2 end RB cartouche tris). Native material 0 (`Portland_stone.001`) has identical material factors and identical base/MR/normal image bytes but independent texture object indices: 17 uses 23,24,22 respectively while 0 uses 1,2,0 respectively. Source albedo median RGB (207,198,179), no black pixels; normal and roughness mapped correctly in standalone. TBN deviations exist on some relief vertices but not the whole surface; material0 cornice has greater defect rate and remains pale. Lions UV0 are within [0,1]; corner cartouches repeat outside [0,1], so UV wrapping cannot by itself explain all four. Other upper carvings' native material 28/32 has textureless pale factor and no normal binding. Native Maps does not run Three.js masonry/lighting/patina/AO shader code. Exact failing importer mechanism is **not yet proven**.

## Reproducible offline variants

For each exact input, run:

```powershell
node scripts/native-carving-variants.mjs v4 <v4-source.glb> <new-local-output-dir>
node scripts/native-carving-variants.mjs v4-entrance-v3 <v3-source.glb> <another-new-local-output-dir>
```

Inputs:
- Original locked native v4 SHA a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80.
- Existing prior native V3 rollback SHA bd1a04a380cb536d9ea13b59387790adb15e200e7a6f58c9524e403051d71e65.

Modes, ordered by intended test rather than assumed efficacy:
- A-alias: change only material17 references from texture objects 22/23/24 to proven equivalent 0/1/2; all maps remain bound, no image data changed.
- B-no-normal: remove just normalTexture from material17, retaining original albedo and MR texture bindings. Tangent/normal/UV bytes and references remain exact.
- AB-alias-no-normal: combine A+B, retains actual albedo and MR; **preferred robust candidate for initial actual QA**, not approved production fix. Prefer A alone if it passes native visual comparison, because it preserves all mappings. B may help isolate causal binding issue.
- C-untextured: fail-safe diagnostic, remove base/MR/normal bindings, use channel median source albedo converted sRGB→linear × original baseColorFactor, roughness 211/255 median G, metallic0. Texture image bytes unchanged and unreferenced only on mat17. Do not claim C equivalent appearance until actual Maps comparison; patina grain is lost from C preview. Tangent binding remains; if C fails, investigate separate native tangent-binding elimination only with approval.

## Structural results

| Input | Mode | Size bytes | SHA-256 |
|---|---|---:|---|
| v4 | A | 20245304 | a8d72bfbcf65f1a3e6426479f4d6362b729b8a970b75474c2b723c7ae1e9b202 |
| v4 | B | 20245248 | 328308a2785d8e0b4ca983c6b416f5842c31e9802e6c46e076030f352e6e0272 |
| v4 | AB | 20245248 | e8afb5c64ce036c2329dc441376f836ac1d7a696f94a541e6389e16399e72372 |
| v4 | C | 20245224 | 6f890551b71577f72637569beb133795290b47d15fc6754ec396f46794cdf07d |
| V3 | A | 21474376 | 86b1dfeba3324756f25ecc9582dc9730eda7e6d0fae3ac92462b64f437156e3f |
| V3 | B | 21474324 | 1437688833b5a303df172014cca8c0e12da4ee43420b5b45b405aafe7feb3656 |
| V3 | AB | 21474320 | 372484a6fb5f6a563d9bdf4421a6b82bdbe776a11dd4a11a19f002bfe6a8e840 |
| V3 | C | 21474296 | 2190c81c8464016946a31503b59b154262784e0e8127870bb7a569c099468504 |

All eight full binary chunks exact; strict deep equality on entire JSON after restoring only material17. No mesh, transform, index, accessors, images, UV0, normals, tangent, roughness map, AO, geometry, footprint or lighting change. 10/10 standalone Node structural tests passed, including bad-source/unknown-mode rejection. Re-run via `$env:BH_CARVING_QA_INPUT_DIR='<directory containing both exact source GLBs>'; node --test scripts/native-carving-variants.test.mjs`. Five protected asset hashes and existing V3 rollback verified exact after generation.

Generated local variants are kept in sibling `qa/v3`, `qa/v4`, each with `structural-qa.json`; no binary committed. Runtime URL unchanged. A fresh actual authorized native Google viewer comparison is necessary: baseline, A, B, AB, C only if required, same browser and camera/framing/lighting, inspect both lions, both cartouches, upper ornaments, arch seam and adjacent stone. Retain minimal passing version, no production switch until native verified. Google key or referrer scope must never be circumvented. If native QA impossible at permitted origin, report HOLD, not a verified fix.


Independent FrontArch reviewer: all eight variants PASS (exact binary bytes, only material17 JSON changed, exactly four original meshes / 24,896 triangles; alias descriptors and C median factor verified). Record: QA sibling independent-native-variant-review.json. This is structural signoff, not native visual acceptance. Next if B/AB fails and A alone fails: optional MR-only ablation before C, retaining base-color map, with root approval.
