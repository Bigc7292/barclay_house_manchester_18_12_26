# Bronze3 V5 — exterior horizontal detector calibration, actual
Date 26 December 2026 GST. Review-only. Exact predecessor `2f2702850b17b8ed584e81591601052b14597d1e`; immutable backup `backup/pre-bronze3-exterior-detector-2f27028-2026-12-26`. No public release.

## Method
- Restored exact original matched detector scene with the verified achromatic signed analytic CIE world (not the diagnostic RGB path-tag world), previous optical pass receipts, source shell and ideal Lambertian receiver with reflectance 0.5 and zero roughness. All original shell mesh and material node/link fingerprints and world fingerprint checked before and after saved-case reload. Only archived receiver placement, size, diagnostic camera, sample count and output configuration vary. Partial furnishings remain hidden in this shell-only calibration; no lights or beauty/model/exposure changes.
- Original archived exterior horizontal probe and normal retained. Source shell upper z bound 2.49000001 m is below the receiver plane 3.5 m, so no shell intersection in the upper hemisphere; all five detector-to-camera patch rays independently recast clear. Orthographic coverage leaves central 32×32 ROI fully within the detector at both sizes.
- Scene-linear no-denoise 64×64 EXR, Blender 4.3.2 Cycles CPU, one thread, Raw, exposure 0 and gamma 1 on diagnostics only. Same seed 0 throughout. Three separately archived cases in order: 5 mm/128 spp, 5 mm/512 spp, 10 mm/512 spp. This isolates finite sample count at fixed size and receiver size at fixed sampling; identical same-seed results are expected in the unoccluded distant-world test, not evidence that all interior probes will converge.
- The sky's normalized upward irradiance is one. Ideal Lambertian predicted radiance L = 0.5/π = 0.15915494309189535; detector-derived normalized E = π×mean L/0.5. This is dimensionless relative calibration; the earlier Radiance hypothetical exterior reference is not a site measurement or proposed absolute lux value.
- Preregistered gates: mean E error <=2.5% at 128 spp, <=1.5% at 512 spp; spatial pixel CV <=7%/5%, quadrant deviation <=2.5%/1.5%, mean RGB channel difference <=1e-6. Five-mm 128→512 spp normalized E relative change <=2%; 5 vs 10 mm same 512 spp relative deviation <=1.5%. Stop first failure; no repeat.

## Actual results, all three PASS
| case | mean scene-linear L | normalized E | absolute E error | pixel CV | max quadrant deviation | render seconds |
|---|---:|---:|---:|---:|---:|---:|
| 5 mm 128 spp | .159154033084633 | .999994282255739 | 5.717744e−6 | .001594238 | 7.874750e−6 | 5.201 |
| 5 mm 512 spp | .159154798107920 | .999999089038818 | 9.109612e−7 | .000420936 | 4.591190e−6 | 10.559 |
| 10 mm 512 spp | .159154798107920 | .999999089038818 | 9.109612e−7 | .000420936 | 4.591190e−6 | 11.417 |

Actual finite sampling change at 5 mm = 4.8067875e−6 relative; same-seed 512 spp receiver-size change = 0.0. All achromatic gates passed. Observed ROI CV and quadrant deviation describe spatial sample dispersion, not a formal confidence interval. Total measured render wall time 27.177 s on one thread, separate from preparation/transfer. All three were archived before any next case. No paid compute.

## Immutable recovery references (SHA-256)
- Source pole-safe base `84a96bd74df685bd4299ebb19f56052c5c95584f6110ed4c0133cf87131d5f10`.
- Dry package including exact input, three saved cases, runner and manifest (1,116,735 bytes): `840c3ba24531f03865739e457f6091f83e52551a17fd9f2ed1d8e18fff34218f`.
- 5 mm/128 raw and receipt package `5eb477e960bea541d8aacbf6ca936d883b2c0fc940ee8996c88179a0717a6084`.
- 5 mm/512 raw and receipt package `e1ba3bd0b6e080a2a14a9bc0cf3d07f462bb4764a99e5c19b25b0e7a4817cf8c`.
- 10 mm/512 raw and receipt package `a5f2837787fd1e5d3a729d76878c3d7f227f2a3033dc38c6bbbcb15149ec2dfa`.
All private package metadata and byte-identical round-trip verified. No original model export, raw geometry, or private archive IDs published. Review commit documents only; revert to predecessor/base restores previous state.

## Next bounded gate, HOLD
Exterior normalization and optical transfer are now independently verified on the analytic calibration scene. The actual scene interior is not yet validated. Prepare separately dry shell-only kitchen or living horizontal probe at exact archived location/normal; recast camera/patch rays, test 5 and 10 mm at matched 512 spp with finite-sample evidence and diffuse-bounce convergence, and normalize E to exact exterior reference before comparing relative daylight factor to the matching independent Radiance shell result. Compare uncertainty, not an arbitrary threshold fitted after seeing the image. Do not generalize to deeper rooms, furnished scene, original V4 lighting or visual acceptance. No changes to beauty or EV based on this calibration.
