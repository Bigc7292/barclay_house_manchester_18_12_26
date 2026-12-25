# Bronze3 V5 — matched shell-only kitchen detector, actual

26 December 2026 GST. Review-only. Exact predecessor `909d640fb3308c5ca8adce611ee4e3d48774ac3e`; immutable backup `backup/pre-bronze3-kitchen-detector-909d640-2026-12-26`. No model/runtime/production change.

## Exact inputs and scope

- Six input ZIP outer SHA-256 values, all inner member digests and CRCs verified. Archived Radiance octree/probe byte hashes matched both correlated replay receipts, with identical repeated ab3 raw results. Exact source material, shell opaque geometry, closed entry, two single-surface pane polygons and CIE sky source member digests matched the prior detector base provenance.
- Original achromatic pole-safe analytic CIE world and immutable 1,691 shell polygon source (1,688 opaque triangles + one entry closure and two glass polygons), source material node fingerprints including the assumed VLT 0.88 thin-pane model, and all source mesh/world fingerprints verified before and after each dry save/reopen. No furniture or artificial lights: partial V4 furnishing geometry hidden, one active Lambertian detector only. Archived horizontal kitchen probe plane point matched original Radiance source point within 1 μm, five detector-to-camera patch rays recast clear for both receiver sizes. No source geometry or material adjustment, no beauty/EV changes.
- Blender 4.3.2 Cycles 64×64 Raw scene-linear 32-bit EXR, central 32×32 ROI, seed 0, no denoise/adaptive sampling, one CPU thread, calibrated ideal detector reflectance 0.5. Each normalized irradiance channel E = πL/ρ divided by the previously measured exterior E = 0.9999990890388177. Relative daylight factor weights .265/.670/.065 match Radiance replay coefficients; ratios are not site lux or measured materials.
- Separate archived cases isolate finite sampling, additional bounce budget, then receiver size. Cycles diffuse caps 4 then 5 account for a scattering event at the detector; compared with Radiance ab3 and ab4 respectively. Cap labels are related, not asserted exactly path-depth-equivalent. Max total path bounces 12; identical other original settings. Radiance references ab3/ad1024 and ab4/ad2048, `-I+ -n 1 -u- -aa 0 -lw .0001`. Use the exact normalized relative solver reference for each case.
- Preregistered gates: positive finite RGB, ROI CV ≤35%/20% (128/512 spp), quadrant deviation ≤8%/4%, preliminary cross-engine weighted difference ≤20%/12%; sample convergence ≤3%, diffuse-cap convergence ≤4%, same-spp receiver-size convergence ≤2%; final weighted difference ≤5%, all RGB channels ≤6%. First failure stops. No post-result threshold adjustment.

## Actual results — all four PASS

| case | weighted relative DF percent | matched Radiance percent | relative error | ROI CV | max quadrant deviation | render sec |
|---|---:|---:|---:|---:|---:|---:|
| 5 mm / 128 spp / diffuse4 | 7.58137049 | 7.28000988 | 4.13956% | .11874563 | .00819794 | 9.482 |
| 5 mm / 512 spp / diffuse4 | 7.61967302 | 7.28000988 | 4.66570% | .05448229 | .00540948 | 20.670 |
| 5 mm / 512 spp / diffuse5 | 7.68059701 | 7.39326319 | 3.88643% | .05436311 | .00398400 | 22.117 |
| 10 mm / 512 spp / diffuse5 | 7.68245868 | 7.39326319 | 3.91161% | .05426652 | .00493920 | 21.328 |

Finite sample relative change 0.50522%; Cycles diffuse-cap change 0.79956%; 5→10 mm receiver relative change 0.024239%. Final normalized RGB fractions [.0781268132343, .0765196719979, .0746584775420]; matching independent RGB fractions from [4.181336,4.114110,4.032964]/55.81636. Final channel differences 4.29093%, 3.81467%, 3.32759%, all below preregistered 6% gate. Observed spatial sample dispersion is not formal CI. Radiance's independent ab3→ab4 near-window change was approx. 1.53%; distinct algorithms and depth caps remain approximations. Total actual render time 73.597 s on one CPU thread, no paid execution, no retries.

## Recovery (SHA-256)

- Pole-safe base unchanged: `84a96bd74df685bd4299ebb19f56052c5c95584f6110ed4c0133cf87131d5f10`.
- Exact 20-member dry recovery package (1,392,402 B), including immutable base, reference receipt, runner, four configured cases and manifest: `163a9e6651912ca8d68ff084c65b4e0345fbdb9c9d00a5e6d4ec76055902c5d1`.
- 5mm/128/diffuse4 raw/receipt: `4f4529f9f1fa81762fc3fcfc6e6a2664a8e5d118fc1aee55267c6c7172e3c351`.
- 5mm/512/diffuse4 raw/receipt: `ee3299430d5f6de1ead9072d6b57b7c60441ece82a243ee569e92c7db1a6832b`.
- 5mm/512/diffuse5 raw/receipt: `83f233c5b01cfe50a4c9e5263f9ad03b0f74390fdccb5bac2fcc3102c5be74e6`.
- 10mm/512/diffuse5 raw/receipt: `36e3c8f623af10dfa5f09eb90b16fea30ef12a2b54403928c91692a9f46b15d5`.
- Every recovery package saved before proceeding to next run, Library readback byte identical and identity verified. Private archive IDs/coordinates/source geometry not published. Revert to exact predecessor restores previous documentation state, original assets remain unchanged.

## Implication / next acceptance gate

This is an actual independent relative daylight-factor comparison PASS at one exact shell-only near-window kitchen location under the archived CIE/assumed glazing/closed-entry source conditions. It supports the diagnostic method; does not validate as-built glass, site illuminance, furnished/deep rooms, original V4 lighting, subjective realism, camera exposure or public runtime. A separately matched partial-furnishing cabinet/living measurement can now be prepared if comparison conditions/probe orientation and convergent Radiance reference are proven; respect earlier deeper-room convergence HOLD and require actual matched linear beauty/guide passes and independent realism/native checks before any tuned model release. No generalized brightness or exposure adjustment.
