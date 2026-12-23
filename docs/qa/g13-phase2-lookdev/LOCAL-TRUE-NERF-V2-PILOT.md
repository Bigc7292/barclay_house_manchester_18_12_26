# G.13 true local NeRF v2 bounded pilot — quality HOLD (23 Dec 2026)

Source checkpoint: 8e3d3540cb512fa856cf116751360212e455ea15. Local-only data, no new cost, remote GPU, browser, capture, production change, or reserve access. This is an actual learned continuous volume field (not a Gaussian seed or an RGB-only splat fit). It learns density and view-dependent RGB using a NumPy 64-wide two-hidden-layer MLP with 24 uniform plus 24 measured-depth-guided training samples per ray; inference integrates along camera rays without measured depth or a projected point mask.

## Execution evidence

- Exactly 56 authorized training headings across 28 centres validated; all 56 seen; no reserved c03/c16/c20/c35 input reads.
- One CPU-only run ended at the 120 s boundary after 910 steps (120.286 s; no repeat). One below-normal-priority thread.
- Peak process memory 118,681,600 bytes; available RAM at end 2.492 GB.
- Early/late 20-step mean loss .0410407 → .018807; finite changed learned parameters, density wd mean absolute delta .11582, RGB wc .04939.
- Local checkpoint SHA256 c55ab2d1eb1f4e3c66284eba89e7b7690848ddc90dcbb2b2d3dff020aa7270a7. It remains on the authorized laptop only; checkpoint not a production artifact.
- Separate depth-free scorer stopped at 180.006 s wall cap with HOLD_PARTIAL_SCORE_WALL_CAP, 14 complete records; reserve reads zero. No repeat, no tuning, no new capture.

## Independent diagnostic fixed-camera comparison (previous learned field → v2)

All metrics in this table are same-reference/raster comparisons. PSNR in dB, higher better; SSIM higher better; edge MAE lower better; reference-edge contrast higher desirable (not a sufficient image-quality metric alone).

| Raster / complete split | PSNR | SSIM | Edge MAE | Edge contrast |
|---|---:|---:|---:|---:|
| 160 x 107 val (4) | 18.206806 → 17.342258 | .457480 → .455141 | .151987 → .157086 | .103037 → .062969 |
| 160 x 107 test (4) | 17.174601 → 16.333792 | .441791 → .426934 | .178228 → .183076 | .085150 → .052516 |
| 320 x 213 val (4) | 17.913494 → 17.093046 | .571126 → .582833 | .109962 → .111244 | .066409 → .057572 |
| 320 x 213 **partial test only (2)** | 17.663107 → 16.651372 | .594427 → .598534 | not reported | not reported |

The 320 test split and novel-camera diagnostic incomplete; no overall high-resolution or novel-view claim. v2 is worse on low-resolution PSNR/SSIM and edge contrast even though training loss fell. Average integrated v2 opacity val .992474/test .988742 at 160; no rays below .1. This is evidence of over-opacity risk, not a projected point support metric. The separately evaluated 143,313 **untrained observed splat** same-reference test 20.1303 dB/.732335 SSIM at 320 is still stronger and remains the current local review option. No model promotion; preserve previous learned, fitted splat, untrained splat, and mesh alternatives.

## Next experiment proposal; no execution authority implied

True learned high-detail field GPU path should use a compatible hash-grid accelerated training stack (Nerfacto/tiny-cuda-nn), distinct from gsplat CUDA optimization of Gaussian position, shape, rotation, opacity and appearance. Prior 4,650-point generic T4 gsplat pass only proves that pinned CUDA setup on generic data; cannot extrapolate full G.13 quality or runtime. One sterile compatible GPU smoke first, no G13 payload; then only if source rights, destination, precise training-only asset subset and zero-out-of-pocket credit safeguards are independently confirmed, one bounded GPU pilot. Keep reserve and all diagnostic holdouts local, use matched 160/320 and later 640 high-resolution offline scoring without tuning on tests. Require edge/contrast and visual improvement, no regressions on opaque wall coverage, no production integration or price/time promise before actual quality. Raw drawings, captures, masks, poses, checkpoints and dataset are not present in this report or repository update.

Public provider feasibility refs (checked 23 Dec 2026): [Modal rates](https://modal.com/pricing), [Modal budget restrictions](https://modal.com/docs/guide/budgets), [GPU types](https://modal.com/docs/guide/gpu), [Nerfstudio installation](https://docs.nerf.studio/quickstart/installation.html), [Kaggle accelerator guidance](https://www.kaggle.com/docs/efficient-gpu-usage), [Kaggle submission terms](https://www.kaggle.com/terms/en/20250622), [GCP trial constraints](https://docs.cloud.google.com/free/docs/free-cloud-features), [GCP GPU quotas](https://docs.cloud.google.com/compute/resource-usage), [GCP spend-cap limits](https://docs.cloud.google.com/billing/docs/how-to/budgets-spend-caps). Provider pricing is not runtime estimation; account-specific credit eligibility/capacity not established by public docs.
