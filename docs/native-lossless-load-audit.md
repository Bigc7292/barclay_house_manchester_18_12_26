# Native Maps GLB load-speed audit — lossless candidate

**Scope:** review/native-lossless-load-2026-12-22 from exact 2632d61aa30d8189d5cf7671807db15b614ac0fe. This is an isolated offline candidate; no runtime pointer changes, no credentials, no production, no carving material fix, no poster. Native visual/runtime speed verification remains HOLD.

## Verified renderer contract

[Google Maps JavaScript Models](https://developers.google.com/maps/documentation/javascript/3d/models) and [Model3DElement reference](https://developers.google.com/maps/documentation/javascript/reference/3d-map-draw) specify core glTF PBR only, with no extension support. Therefore **KHR_draco_mesh_compression, KHR_texture_basisu/KTX2 and EXT_meshopt_compression are not supported native delivery options**. [Google 3D best practices](https://developers.google.com/maps/documentation/javascript/3d/best-practices) recommends keeping model files ideally under 5 MB. This target cannot safely be reached by the proven no-quality-loss pruning alone. The separate standalone Three.js renderer has different support, but its current Draco variants had collapsed cornice triangles and are not part of this native optimization.

## Actual source asset breakdown

| Metric | Original native v4 | Native v4 + entrance V3 |
|---|---:|---:|
| Total GLB bytes | 20,245,304 | 21,474,380 |
| JSON bytes | 87,268 | 90,116 |
| BIN bytes | 20,158,008 | 21,384,236 |
| Encoded image-view bytes | 11,088,600 | 11,190,498 |
| Remaining BIN bytes (geometry/accessors/padding) | 9,069,408 | 10,193,738 |
| Unused view bytes | 2,321,810 | 2,370,122 |
| Native rendered triangle count | 118,858 | 144,290 |

Largest active PNGs are 1,024×1,024: rusticated normal 1,554,092; limestone normal 1,308,890; dark-steel normal 1,185,301; render normal 1,182,646; dark-steel roughness 934,542; limestone roughness 845,413; rusticated roughness 845,199; render roughness 591,655 bytes. Together four normals ~5.23 MB and four roughness ~3.22 MB. Source public headers from prior native production capture showed 131,072-byte range preflight then HTTP 200 full response Content-Length 20,245,304; browser ResourceTiming only exposed range, not full native model transfer. Do not infer actual compressed bytes from local gzip.

## Lossless derivative

The generator fail-closes on both exact source hashes, removes unreachable texture/image/accessor/bufferView entries, compacts retained bufferViews with 4-byte alignment and remaps references. It keeps all material slots and alias distinctions (no dedup of referenced texture objects), all node transforms, mesh primitive order, material assignments, triangle ordering, UV0, normals, tangents, active vertex attributes, all active texture/image bytes and sampler parameters. Every retained view byte is exactly preserved. The reverse remap restores identical source metadata when pruned tables are reinserted. No active imagery is re-encoded. No vertex welding, quantization, format extension, or source model modification.

Four unused images removed as unreachable in this native derivative: indicative upper ashlar joint pattern; neutral rear-render approximation; indicative welded lead-grey membrane; original painted-render basecolor (native binds weather derivative instead). Source files retain all originals.

| Metric | Lossless v4 | Lossless V3 |
|---|---:|---:|
| GLB bytes | 17,917,996 | 19,098,620 |
| Exact raw bytes saved | 2,327,308 (11.50%) | 2,375,760 (11.06%) |
| Local gzip6 size before → after | 13,267,351 → 12,827,716 | 13,733,591 → 13,255,768 |
| SHA256 | 2251909c80cdd12a722c593aa9edba34d26e95f98b716903a89f44ee9b4ef7ca | 88176d5bef13afab481c900f06700f2eaa0b1cabcfda9f281156ac612d6606df |
| Triangles (exact) | 118,858 | 144,290 |
| Textures / images | 44→25 /26→22 | 45→26 /27→23 |
| Accessors / views | 346→313 /372→335 | 355→321 /382→344 |
| Repack CPU time measured once | 138 ms | 148 ms |

Local gzip sizes illustrate wire savings only if that encoding is served; raw HTTP transfer savings match raw file bytes. Repack CPU timing is offline computation, not measured load time. No claim of native render-speed reduction until actual native authorized origin comparison. Existing native four-black-carving issue is separate and not addressed here.

An independent Python parser also verified all per-primitive resolved index/attribute hashes and descriptors (318 refs v4, 328 V3), resolved all material slots including exact image bytes + sampler objects (41/43), nodes/scenes unchanged. Node regression suite 4/4 passes including exact SHA and bad input rejection.

### Reproduce

```powershell
node scripts/native-lossless-repack.mjs v4 <exact-v4-source.glb> <new-output.glb>
node scripts/native-lossless-repack.mjs v4-entrance-v3 <exact-v3-source.glb> <new-output.glb>
$env:BH_NATIVE_QA_INPUT_DIR='<folder containing the two exact source files>'
node --test scripts/native-lossless-repack.test.mjs
```

Generated output and JSON audit in sibling `qa`, not committed binary. Input source SHA v4 a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80; prior V3 bd1a04a380cb536d9ea13b59387790adb15e200e7a6f58c9524e403051d71e65. Source hashes are pinned in code. Five protected assets unchanged in original workspace, no AO sidecar accessed by derivative.

## Other options (not implemented)

- Exact duplicated full bufferView bytes only ~16.7 KB potential and exact per-vertex duplicate tuples ~190 KB; unreachable V3 vertex tuples ~115 KB. Avoid introducing geometry connectivity/index changes or renderer-specific alias effects over this small gain.
- Read-only PNG zlib level 9 probe on identical inflated IDAT stream showed four active roughness maps could individually save 219,188, 231,270, 210,570 and 218,799 bytes (total 879,827 B). No optimized image output made; changing encoded map bytes would require explicit permission despite exact pixels, and may not save wire bytes under HTTP compression. Do not change existing roughness map bytes.
- To approach Google's <5 MB target requires an explicitly quality-traded LOD or texture resolution reduction; not authorized now. Consider native progressive low/high detail only after actual visual and network evaluation; must not falsely count a poster/fallback as real model.
- Real native performance gate: exact approved domain and scoped key, no broadening/spoofing. Compare same cache conditions, device, camera and city state; measure full asset request byte count/range, network end, first native **actual building draw**, time to interactive orbit, cache repeats, no partial blank/flicker, full matched Front/Entrance/Roof/Canal and sides. Baseline vs lossless candidate remains HOLD until this is measured.
