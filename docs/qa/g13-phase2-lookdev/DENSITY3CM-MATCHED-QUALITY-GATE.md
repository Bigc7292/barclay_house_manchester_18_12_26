# 3cm density-only matched quality gate — mixed, proportional strongest untrained

Exact 56 existing training views and 1,620,970 accepted observations, no new capture and no reserve. Source-aware re-unprojection by MaterialParity retained 133,709 exact 3cm integer voxel representatives, +73.84% vs phase3 76,916 at 4cm, no cap/truncation. Both local PLY payloads 9,092,628 bytes and NPZ fixed SHA decead9335913950151cb859c4124b318de5c91fe45930271455cd32786e7a9f; proportional SHA 340e07da0a4a651f326fe4bff8526aa1e10a48d8f40061e9972771a3440d2f41. Same geometry, colors, opacity, quats and normal width; only tangential scales differ (fixed 27x27x8mm vs proportional 20.25x20.25x8mm). No model fitting, no browser/GPU or offsite raw.

Same 8 longitudinal views ×2 resolutions ×2 density variants, exact reference PNG parity, same pixel-space cap (10px/20px). 32 sequential below-normal CPU rasters in 95.046s; maximum process working set 505,049,088B (below 2GiB cap), available RAM gate 1.5GiB before each raster. Point cap 150K not hit. Previous 4cm/75K fitted outputs and user preview unchanged.

| Split/resolution | 76.9K seed 4cm PSNR/SSIM | 75K fitted PSNR/SSIM | 3cm fixed PSNR/SSIM | 3cm proportional PSNR/SSIM |
|--|--|--|--|--|
| val 160x107 |20.2152/.69627|20.9303/.72099|19.7544/.66694|20.2216/.70920|
| test 160x107 |19.6836/.71524|20.2868/.74375|19.2736/.68748|19.9191/.72607|
| val 320x213 |20.3107/.72669|20.7151/.73483|19.9137/.70614|20.5198/.74471|
| test 320x213 |19.5432/.73677|19.8415/.74476|19.2340/.71752|19.9182/.75534|

High-res test strong reference top-decile gradient contrast ratios: 4cm untrained .317225, fitted75 .293892, 3cm fixed .290436, 3cm proportional .369674. Gradient MAE .112519/.107865/.117299/.110506 respectively. Proportional tangential footprint improves measured mean contrast, PSNR and SSIM versus 4cm untrained; high-res mean PSNR/SSIM also slightly exceeds fitted75, but gradient MAE is worse than fitted75 and low-res metrics remain below it. Not proof of full perceptual quality.

High-res test no projected support 4cm23.7713%, 3cm fixed23.4859%, prop24.5690% (prop lost .83847pp prior projected support and gained only .04071pp). Opaque coverage 4cm71.6549%, fixed72.9236%, prop71.8970%. More opaque means alpha accumulation, not necessarily complete true geometry. Average CPU raster test 4.449s fixed/2.892s prop, projection samples 2.213M/1.433M, not browser FPS. 6 preregistered opaque ROI rectangles proportional gained ZERO new support. Left wall c05-a0 still 100% void; right partition c05-a2 97.20% -> 97.76% no-point; right return c31-a2 64.62% -> 67.79%. Already-covered TV wall prop PSNR37.55 ->40.65, upper rear wall42.80 ->43.83, window surround30.25 ->30.96; fitted75 still stronger at TV and window (41.52/33.04). Fixed only gains .21pp in right partition, lower whole-frame quality. Transparent context remains missing as expected; no inferred geometry.

Decision: fixed HOLD. Proportional is a worthwhile separate untrained edge/detail candidate, not an opaque-gap remedy, not evidence of photorealism or mobile performance, not a replacement for fitted75. Before any further fit, a narrow actual native comparison at same registered view and measured user-device responsiveness is the useful next gate when authorized. No additional captures/more density blindly; unresolved opaque holes need genuinely observed source rays or corrected source/visibility audit. All raw payloads, screenshots, masks and fit weights stay laptop. Local source checkpoint, no new push absent exact approval.
