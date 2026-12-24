# Browser-safe material and asset sourcing — 2026-12-24

Research shortlist, not an as-built finish schedule. All candidate assets require individual license/provenance verification, physical size and reference-image matching, and a bounded actual mobile render before release. No paid asset purchase or production changes in this research.

## Prioritized discovery

| Source | Useful for | Rights / gate |
| --- | --- | --- |
| [Poly Haven](https://polyhaven.com/license) | Photographed PBR materials, HDRIs, props | CC0; record actual asset authors, tile scale, maps and hashes |
| [ambientCG](https://ambientcg.com/) | PBR materials and models | CC0; distinguish procedural from scanned assets |
| [3Dassets.one](https://3dassets.one/about-site) | Human-made asset discovery across providers | Search index only; verify individual provider and license |
| [CGBookcase](https://www.cgbookcase.com/textures) | Carpet, parquet, fabric, curtain, tile, granite and metal | CC0; individual map and source quality check |
| [TextureCan](https://www.texturecan.com/terms/) | Wood, fabric, marble, tile | CC0 textures, redistribution with projects permitted; check trademarks |
| [PBRPX](https://pbrpx.com/) | CC0 materials, models, Blender and glTF | Verify individual geometry/format and source record |
| [3DTextures.me](https://3dtextures.me/about/) | 1K PBR materials | CC0; some higher-resolution formats are patron-only |
| [Blendkit](https://www.blendkit.com/docs/licenses/licensing-faq/) | Furniture and decor | Use CC0 items only for public asset delivery; royalty-free terms restrict easily extractable assets |
| [Sketchfab](https://www.sketchfab.com/blogs/community/refine-downloadable-model-searches-with-new-license-filters/) | Individual furniture/prop models | CC0 or CC BY with credit and modifications notice; resolve contradictory asset-license metadata before use |

## First candidate surfaces (not actual property material identification)

- [Rough Linen](https://polyhaven.com/a/rough_linen): photographed blue woven fabric; separate G13 sofa candidate, verify physical tile size and controlled same-camera hue/normal/roughness.
- [Oak Wood Planks](https://polyhaven.com/a/oak_wood_planks) and [Laminate Floor 03](https://polyhaven.com/a/laminate_floor_03): compare actual plank width, seams, color and sheen with reference before selection.
- [White Plaster 02](https://polyhaven.com/a/white_plaster_02): subtle matte interior plaster candidate; no global change or claim that it is the real finish.
- [Basic Carpet 01](https://www.cgbookcase.com/textures/basic-carpet-01): material candidate for close-range floor furnishings.
- [CGBookcase tile/fabric catalogue](https://www.cgbookcase.com/textures): select actual bathroom finish and curtain type first.

## Restricted sources (hold for raw web delivery)

[Fab Standard License](https://www.fab.com/eula) permits incorporating assets into projects but prohibits standalone redistribution. [ShareTextures](https://www.sharetextures.com/p/license) uses a custom CC0-based license with redistribution/hotlink/automation restrictions. Neither is an automatic green light to publish raw downloadable textures or GLBs in an open project. Verify rights and distribution design first; otherwise use open-license alternatives.

## Quality gates

Use reference photos and surveyed dimensions first, then actual PBR photoscans where available; generic assets remain provisional. Maintain measured physical UV tiling, color space (base color sRGB, normal/roughness linear), keep original geometry/UV0 and existing interaction state. Stage each candidate separately with a strict off switch and exact backups. Use 1K initially, validate total transfer and GPU costs rather than choosing 4K by default. [Khronos KHR_texture_basisu](https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_texture_basisu/README.md) is a future compression path, subject to matched image and browser performance measurements. Do not claim a photorealism improvement until a fixed-camera reference comparison and actual browser validation pass.

For site-specific material reproduction, use authorized original photos and [Material Maker](https://materialmaker.org/) to author/seam-test maps as needed; infer normal/roughness cautiously, and document if not physically measured. This is independent of the static lightmap pipeline and does not modify approved exterior geometry.
