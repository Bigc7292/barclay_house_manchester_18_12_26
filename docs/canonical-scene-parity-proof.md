# One canonical exterior scene — geometry parity proof / HOLD appearance

**Scope:** exact full review 182ed2bd8b810e4699055f8c73ca4381747b130d, isolated branch review/canonical-scene-parity-2026-12-22. No production, Maps request, default routing, source asset or renderer change. The one scene manifest defines topology and feature scope; canonical and native artifacts are derived in one deterministic run, not edited independently.

## Source of truth

`docs/canonical-scene-manifest.json` (semantic SHA 5eff71894b41130c72d62eacfc87f09402f058d8f0e17e1c96d8ac6958146783; local file SHA ab8176dde7f5a9b3e94181f9347a218abfb7f33357ddc8becb63fa54296f39f8) freezes exact stage/plain.glb, original AO binary/layout, baseline side/rear overlay, native v4 appearance source, the six add-ins, and existing manifest `src/three/externalFirstManifest.json` (SHA 3e6d38e4af55ad93fc3fe8044ddf590f137571b219c07b7a306a7beceec9cd47; exact Windows checkout byte hash). The existing review manifest is the sole list of triangle ordinals and overlay order; canonical manifest adds ownership and source locks, not duplicated manual ordinal lists.

The current combined native f5611ca references SHA a0b3dda10cbd9c6175358a56c8f2d3679c261f40352efc955045a3253101e15c, 18,154,576 B, 121,226 triangles. Actual decoded asset contains eastern 20-window correction, four AB reliefs, **no** corrected 24 rear-window nodes, WFG10, E1, entrance V3, corrected coping. Full review 149,335 triangles therefore differs by 28,109 triangles. Do not call that previous candidate full parity.

All six ordered reviewed overlays remain evidence-limited: WFG10 1,022 tris (one arch only); shifted west escape 2,580 (historic visual proxy, not confirmed current installation; no older rear stair); east narrow 2,372 (20 openings, five each floor 1–4, F4 inferred); upper/rear/E1 11,770 (24 rear glass groups, six per floor: two broad/four narrow; one E1 W/F3/37; retained upper closure includes explicitly unverified blank east skin); corrected coping112; entrance V3 31,696. No extra geometry, unverified full front replication, hoarding, graffiti/tarpaulin or wider flattener. The exact west escape baseline node is hidden, never double-stacked. All 21 canonical and 3 baseline overlay mask targets validated by exact triangle cardinality; mesh25/p0 east 29–32 plus rear/upper33–34; mesh35/p1 V3 6264 removed; mesh39/p0 coping64 removed. A fully masked primitive is removed from both proof assets rather than generating illegal zero-count GLB accessor. Same visible geometry as runtime filtered empty index.

## Canonical geometry and native adapter

The native v4 input is an explicitly hashed appearance donor with verified exact original canonical nodes/position/normal/index data plus the matching old side/rear overlay; first gate validates semantic geometry equivalence against original canonical+overlay, then applies the **same** mask set to both before adding the identical ordered overlays. No hand-maintained native-only geometry. Each append mechanically remaps bufferViews, accessors, images, samplers, textures, materials, meshes, nodes, children and scene roots. Entire source BIN bytes preserved except appended new masked index buffers; no source deletion or texture resample. All native extensions/URI rejected.

Canonical geometry coordinates metres, X east/Y up/Z south. Root origin translation [-5.677028656005859,0,-3.3740439414978027]. All overlay roots attach at scene top-level, never under origin wrapper. Existing standalone renderer applies inverse-origin outer model shift purely for camera framing; native retains intrinsic recenter and existing Google orientation, no placement/flatten changes.

Explicit native appearance adaptations only:
- Frozen original v4 adapter: seven projected UV0 bindings (9:0,9:1,15:0,19:0,21:0,29:0,37:0), two changed UV1 (34:0/1), three additional UV1 on mesh25 (p2 fully masked in review), named legacy COLOR_0/TANGENT removal, native grade and fixed existing glass bank assignments. Original source stage's UV0/normals/roughness/AO unchanged. These differences are recorded per primitive; canonical active UV0 retained; native legacy UV0 projection is an explicitly identified difference rather than falsely claiming UV0 byte equality.
- Proven material17 AB only on exactly four legacy carvings; base/MR image identical alias indices1/2, normal binding removed, source normals/tangents intact. This AB operation passed separate actual Google visual gate but **combined scene remains untested**.
- East20 adopts native-east verified projected UV1 on wall and known native wall/glass material bindings, after asserting original east geometry/UV0/other attributes/indices exact to the independent prior east candidate. Native-east donor SHA 262b60fd... is never geometry authority. Three factor materials exact.
- Entrance V3 uses exactly prior native factor from 22/21 and UV0 instead of UV1 only after verifying identical copied UV data bytes.
- All other added materials' fully resolved image/sampler/descriptor hashes exactly equal across both proof assets (including rear upper source PBR).
- **Appearance HOLD:** canonical merged proof does not bottle up original standalone vertex AO sidecar, time-of-day, patina/rear finish, window-frame changes or custom rear E9/E10 shader. The original `applyExteriorReleaseAO` checks exact 65 meshes/138206 vertices on original stage before masks and overlays; continue using original stage + sidecar + shared manifest on standalone until a verified bake. Do not feed the merged proof into the original AO loader (counts are different), do not remove existing lighting/UI, and never sell this as perceptual parity. Native custom shader equivalent needs a distinct approved material adaptation, not unsupported glTF extensions or unverified blanket tint.

## Actual proof output

| | Canonical source-geometry merge | Native compatible core-PBR merge |
|---|---:|---:|
| Bytes | 29,192,616 | 31,199,884 |
| SHA256 | 1460d91b5250769564cd5c6b1fb995a1b302e1644b2b04182b21554adb0f4b79 | 091f9aa070727ecb2652617fb1ad2b83105e50ed8190a13b86967e907e2e4421 |
| Visible triangles | 149,335 | 149,335 |
| Visible mesh nodes / primitives | 105 /122 | 105 /122 |

Arithmetic 118,858 original visible – 16,495 masked – 2,580 old hidden west +49,552 additions =149,335. All 122 ordered primitive world triangle signatures, position/index/normal data, all active common accessor bytes/descriptors and transforms match except exact allowlisted backend attributes. All resolved material/image/texture/sampler hashes captured in machine report. Existing local zero-area triangles are only 10 old node6 Window_01_frame ordinals0–9 after WFG10 removes two from original 12; no newly collapsed geometry. Rear four-floor six groups asserted from actual names; East narrow exact registered source and 20 window references asserted via source identity and node/triangle byte parity, not fabricated individual mesh IDs.

7/7 fail-closed tests passed: exact output SHA / snapshot, missing rear node, changed position, native material drift, changed index count, both outputs missing same window, repeat generation byte-for-byte. Snapshot includes all resolved per-primitive active attributes (canonical/native), index, position, normal, world triangles, material hash and known backend difference. No model or raw reference committed. All five source locks retained; lossless packing and loader optimization should be separate deterministic post-pass with parity snapshot gate. This uncompressed proof is substantially larger than current east-only asset because scope increases; do not promote until native load-speed/visual QA. Core PBR no extensions; no Draco/KTX2/meshopt in native.

## Reproduce

```powershell
python scripts/canonical_scene_parity.py --public <exact-full-review-public> --east-native <exact-native-east-review.glb> --output <new-local-dir>
$env:BH_CANONICAL_PROOF_DIR='<new-local-dir>'
$env:BH_CANONICAL_PUBLIC_DIR='<exact-full-review-public>'
$env:BH_CANONICAL_EAST_NATIVE='<exact-native-east-review.glb>'
python scripts/test_canonical_scene_parity.py
```

Retain source workflow for standalone original stage and AO; recommended eventual integration is a shared canonical manifest in existing review runtime (or exact combined runtime base after diff review), native generated from that same manifest, not a second hand-maintained scene. Generated candidate, original and tests remain isolated. Native Google visual A/B, actual timing, wave-specific photos, outstanding 14-D/MS-B/2060-P5, device tests and owner acceptance remain HOLD.
