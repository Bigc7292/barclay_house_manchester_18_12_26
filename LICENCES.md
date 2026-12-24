# Asset licences (interior/exterior furnishings)
Source of truth per item: `attribution` in src/data/furnishingManifest.ts.
- Poly Haven models/textures: CC0 (https://polyhaven.com/license) — no attribution required, credited anyway.
- Vinish models: CC BY 4.0 — attribution required; keep Vinish credit in app Sources panel + this file.
- Procedural in-app items: project-owned.
- 3DAssets items (soundbar, dishwasher, hob, LED strips): licence NOT yet documented — HOLD: prove licence or replace before commercial client use.
- /tex/* (teddy/oak/whitworth), env.hdr, plan images (apt02_fp.png, assets/aistudio/*): provenance NOT yet documented — HOLD as above; plan PDF is architect drawing, internal/demo use only until rights confirmed.
Manifest with bytes+sha256: docs/qa/interior-asset-manifest.json. Guard: scripts/check-assets.mjs.

- G.13 scanned linen review only: Poly Haven [Rough Linen](https://polyhaven.com/a/rough_linen), CC0 [license](https://polyhaven.com/license), colormass photography and Rico Cilliers processing; verified official 1K source files and derivative hashes/encoding in docs/g13-scanned-linen-manifest.json. This is licensed illustrative upholstery, not a verified physical sample from Barclay House.

- G.13 lounge-facing partition review only: Poly Haven [White Plaster 02](https://polyhaven.com/a/white_plaster_02), Rob Tuytel, CC0 [licence](https://polyhaven.com/license); exact 1K original file hashes and official metadata (including legacy scale discrepancy) in docs/g13-plaster-review-manifest.json. Licensed photo-based illustrative material, not a verified Barclay House finish.

- G.13 optional artisan scatter review: Shapespark handcrafted textiles pillow_01/pillow_03, [CC0 1.0](https://github.com/shapespark/shapespark-assets/blob/main/LICENSE), [official source](https://github.com/shapespark/shapespark-assets) pinned commit 0e55e42306dfa8d173c134094e019dc7ceb65b36. Rigidly aligned, uniformly fitted and quantized source geometry only; existing Poly Haven linen maps. See docs/g13-artisan-scatter-review-2026-12-25.md.
