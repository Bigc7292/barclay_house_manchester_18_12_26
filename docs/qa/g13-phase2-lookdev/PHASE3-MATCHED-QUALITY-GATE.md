# Phase3 4cm seed matched quality gate — HOLD

76,916-point untrained phase3 local seed, exact NPZ SHA178ad78af10389cf7a15c9467e9d81e6710633c64292d532b345c8591bb09aa9; PLY SHAadd0f163f6856c70cf8131bd64b721e022f2ad06296573760324ffd21e655295, 5,230,703 bytes. Phase3 source-aware known-plane gate passed in MaterialParity; exact prior 74,958 reps retained; arbitrary-surface and partial request ledger HOLD. No new raw capture/training.

16 matched CPU raster evaluations (8 longitudinal headings ×2 resolutions) using exact same earlier projection/evaluation, 10px/20px radius cap, verified quantized reference pixel equality, no final reserve inputs. Local, single below-normal core, 33.811s. Old seed/fitted metrics used exact prior matched results. No original asset or prior fitted/integrated app change. New raw data, screenshots, metrics masks and predicted rasters stay laptop.

| Split/resolution | 75K seed PSNR/SSIM | 76.9K seed PSNR/SSIM | 75K fitted PSNR/SSIM | new support pp | lost support pp |
|--|--|--|--|--|--|
| val 160x107 |20.1643/.69202|20.2152/.69627|20.9303/.72099|.74474|0|
| test 160x107 |19.6275/.71202|19.6836/.71524|20.2868/.74375|.34171|0|
| val 320x213 |20.2481/.72569|20.3107/.72669|20.7151/.73483|.76034|0|
| test 320x213 |19.4784/.73529|19.5432/.73677|19.8415/.74476|.35065|0|

320x213 test no-projection 24.1219% -> 23.7713%, opaque coverage 70.9877 -> 71.6549%; val improvement mainly c02-a2 (+2.974pp new support) rather than all target views. Strong reference top-decile finite-difference edge diagnostic on quantized PNG: test edge MAE .112094 -> .112519 (slightly worse), contrast ratio .315124 -> .317225. No sharpness claim.

MaterialParity preregistered review rectangles on old references only, before new phase3 eval. **All six opaque ROI rectangles gained 0 projected support** at 320x213. c05-a0 left wall still 100% no-point/0 opaque; c05-a2 right partition 97.20% no-point/0.70% opaque; c31-a2 right return 64.62% no-point/25.52% opaque. c31-a2 upper rear wall and c05-a0 TV wall and c41-a2 window corner already covered and unchanged. Two separate transparent context diagnostics still 100% no-point, not treated as opaque repair targets. 76.9K seed is therefore not a targeted fix, not promotion candidate, not worth blindly retraining. 75K fitted local interactive link remains the best measured available. No production mutation.

Next distinct experiment, only when authorized: re-unproject original 56 train-only validated captures into 3cm rather than 4cm voxel pooling, same source-aware geometric gates and exact input hashes, no new capture/no reserve. Do not subdivide representatives or invent surfaces. Measure actual density count/memory; fail closed if above safe bound (suggest <=150K; if capped, report exact deterministic selection). Compare same original 27x27x8mm scale and spacing-proportional 20.25x20.25x8mm separately if safe. Same matched 160/320 ROI, incidence, strong-edge quality; density may sharpen existing support, cannot manufacture missing observations. Keep 4cm/75K fit untouched. Local reports and separate source checkpoint, no new push pending exact scope approval.
