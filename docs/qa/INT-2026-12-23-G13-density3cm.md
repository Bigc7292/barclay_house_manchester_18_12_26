# G.13 exact 3cm train-only density test — 23 December 2026

Root approved bounded local-only 3cm re-unprojection after 4cm Phase3 quality gate HOLD: prior matched 320x213 support +0.351pp, PSNR +.065dB, all six preregistered opaque review ROIs gained zero newly covered pixels. No more broad capture to hide missing rays. This proof isolates observed-surface seed density/scale, does not reconstruct invisible regions or promote a model. All previous 4cm seed/captures/fit remain intact. No reserve or longitudinal image inputs to seeding, new capture, browser/GPU/fit, offsite transfer, production mutation or additional cost.

## Exact source and pooling proof

`g13-density3cm-pool.py` pins the four original validated capture metadata SHAs, existing scene/plan/source hashes and previous full 4cm geometry SHA c6c4ebfd44b14ff25604e88e2b28a690720b47bace836f33c2c077b96469c373 before and after. Rehashed all 60 actual RGB/depth pairs (56 unique training headings across 28 centres and four exact QA repeats), old longitudinal and unused reserve centres explicitly excluded. Re-ran existing calibrated metric depth unprojection, identical source room/occlusion/discontinuity/normal filters, same source-aware Phase3 known-datum gate and unchanged 5mm median/10mm p95 thresholds; all raw accepted counts exactly match prior. Bounded CPU one thread / below-normal priority, actual 36.936s, sequential four stages with 90s per-stage and 240s aggregate guard. Each stage retained exact int32 voxel keys from original float64 world sample coordinates; deterministic first observed XYZ/RGB/normal representative for each 3cm key. Global union of these per-stage keys is equivalent to pooling all accepted original samples by exact key, without reconstructing invented samples or trusting 4cm reps as raw data. Independent dictionary checked all exact key counts and global first source representative indices, then binary NPZ readback confirmed all arrays exact. No float32 rekeying; two reps would change key across float32 serialization, explicitly kept original authoritative keys. No cap applied.

| Stage | Training views | Raw accepted samples | Exact 3cm keys |
| --- | ---: | ---: | ---: |
| Original | 12 | 380,540 | 101,501 |
| Alternate | 12 | 382,560 | 69,461 |
| Phase2 | 16 | 451,532 | 100,581 |
| Phase3 logical combined | 16 | 406,338 | 87,309 |
| **Global union** | **56** | **1,620,970** | **133,709** |

Full 3cm points 133,709 vs 4cm 76,916 (+73.8377%), below approved 150K limit, **no truncation**. Stage original/alternate/Phase2 original known-slab p95 residuals 1.395/.880/1.068mm respectively; Phase3 legacy mixed floor/rug/fixture p95 14.474mm FAIL remains explicitly recorded, corrected exact source-aware bare median/p95 .298/.794mm, rug .217/.418mm and fixtures .214/1.551mm PASS with same thresholds (all input samples retained). Arbitrary-surface raycast HOLD and original partial Phase3 request ledger HOLD unchanged; local-only rights HOLD. No claims of geometry survey accuracy or learning.

Full combined geometry NPZ SHA256 220da5eb18e617715613335169925c7d3372e186d8a253a9fffb93db52018e95, compressed2,605,115 bytes, uncompressed retained keys/count/XYZ/RGB/normals arrays6,284,323 bytes. Density aggregate local report SHA c62c18ce6b81b70fb46f3091b69d42fadfdf36b22b1890820eba156d76ede21e. All four stage outputs preserved separately; old 4cm model hash unchanged. No original data/pose/weight assets pushed.

## Two untrained scale variants (exact controlled comparison)

 `g13-depth-init-export.py` exports all 133,709 points in both candidates, cap 150K nonbinding. Same observed XYZ/RGB/normal WXYZ and .85 opacity, same 8mm normal sigma, exact binary-numerical parity of non-scale arrays and z/normal scale; only tangent sigma differs. Both degree0 untrained, tangent27mm control retains 4cm seed width, 20.25mm proportional tangent test scales by 3/4. Both PLY 9,092,628 bytes and actual float32 Gaussian arrays/f32 payload 7,487,704 bytes. These measured array/file sizes are not browser/GPU memory footprints (allocation/render buffers and raster sorting can grow substantially); Lookdev to enforce resource guards in matched eval. Fixed compressed Gaussian NPZ 2,654,661 bytes, proportional2,654,663 bytes. Actual max numeric roundtrip RGB5.96e-8, alpha0, scale1.86e-9 fixed /9.31e-10 proportional, rotated-normal vector error .0002441. No fabricated samples, no fit/renderer in this lane.

| Variant | Gaussian NPZ SHA256 | PLY SHA256 |
| --- | --- | --- |
| Fixed 27x27x8mm | decead9335913950151cb859c4124b318de5c91fe45930271455cd32786e7a9f | fd67760f11bdfb6659b9c272d7c10af100caf37123f93dfdecb25aba47db41d2 |
| Proportional 20.25x20.25x8mm | 340e07da0a4a651f326fe4bff8526aa1e10a48d8f40061e9972771a3440d2f41 | 91946f29644ca5a8aa06a3c0276e481165b91fd8627e4633cdc746918b9a5a7f |

Next assigned Lookdev matched old 4cm seed vs both exact 3cm variants at same longitudinal 160x107 / high-res 320x213 with fixed renderer caps, full-frame metrics and preregistered opaque ROI numeric checks; avoid mistaking wider kernel overlap as observed geometry completeness. Density may improve edges, not cure entirely absent opaque observations or transparent exterior context. No reserve access. Do not fit or promote unless actual quality/runtime evidence and root scope permit. Preserve mesh fallback and earlier tested views.
