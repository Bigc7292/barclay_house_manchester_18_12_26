# Bronze3 V5 — isolated optical transfer calibration, actual
Date: 26 December 2026 (GST). Review-only. Predecessor `c3b882feba57d08a84786c5754642abb9b42d736`; backup `backup/pre-bronze3-optical-c3b882f-2026-12-26` exact predecessor. No production, V4 beauty, original analytic sky, EV, furnishing or runtime change.

## What was tested
- Archived pole-safe signed analytic normalized CIE sky and exact matched thin-pane material were restored and checked against SHA-256 and internal manifests. The already-passed actual zenith/nadir raw receipts provide the 0° directional references.
- Four separately saved and reloaded dry diagnostic configurations: 60° upper direct reference, 60° lower reflected direction reference, 0° pane coupon, 60° pane coupon. Original source geometry and exact material node/link fingerprint unchanged in all four; source shell/media/detector hidden for these synthetic cases, no lights, fixed orthographic camera, full 1 m single diagnostic planar surface for coupon only.
- To distinguish transmission and reflection rather than fit one mixed-radiance result, the diagnostic world retained the same signed angular profile and tagged its upper hemisphere into red, lower into green, and the original profile into blue. For a camera ray through the coupon, raw red = T × upper directional radiance, raw green = R × lower directional radiance, blue = red + green. Synthetic channel tags are a measurement device, not proposed visible colors. Actual no-pane 60° references tested separability, direction, and profile.
- Analytical optics: assumed effective normal photopic VLT 0.88 (not verified glass specification); IOR 1.52; single traversal transmissivity 0.958415433. Unpolarized parallel-interface Fresnel and path absorption are the same receipt equations, with no refitting. A=1−T−R is derived, not independently directly measured.
- Blender 4.3.2 Cycles CPU, one thread, 64×64 linear EXR, Raw, EV 0 and gamma 1 on diagnostics only, no denoise or adaptive sampling, 64 spp directional refs and 256 spp coupons, central 48×48 pixels. Per-case fail-closed raw archive before proceeding; no reruns.
- Preregistered gates: reference active mean relative error ≤1.5%, absent channel ≤1e−7, CV ≤2%; coupon T relative ≤2.5%, R ≤3.5%, inferred A absolute ≤0.012, combined radiance error ≤1.5%, max quadrant T/R relative departure ≤8%; per-pixel raw blue−red−green abs ≤2e−6 and energy bound.

## Actual results — all four passed
| case | scene-linear measured RGB means | expected direction/transfer | CPU wall seconds |
|---|---|---|---:|
| upper 60° reference | 0.273169815540 / 0 / 0.273169815540 | upper analytic 0.273169945466; relative 4.76e−7 | 4.227 |
| lower 60° reference | 0 / 0.063770309091 / 0.063770309091 | lower analytic 0.063770356837; relative 7.49e−7 | 3.863 |
| normal coupon | 0.360657588061 / 0.005005218694 / 0.365662833145 | direct/reflected normalized by actual prior pole means 0.409837573767 / 0.063770480454 | 5.224 |
| 60° coupon | 0.218499458751 / 0.009568473300 / 0.228067961056 | direct/reflected normalized by actual same-session references above | 5.078 |

Both no-pane references had absent-channel max=0 and active-channel CV=0. Total measured renderer wall time 18.392 s over four one-thread runs (does not include preparation/archiving); no paid execution.

| incidence | independently estimated T / R / inferred A | analytical T / R / A | relative T / R error |
|---|---|---|---|
| 0° | .8800012765 / .0784880192 / .0415107043 | .8799999980 / .0784922003 / .0415078017 | 1.45e−6 / 5.33e−5 |
| 60° | .7998667727 / .1500458981 / .0500873292 | .7998682753 / .1500452494 / .0500864754 | 1.88e−6 / 4.32e−6 |

Combined radiance relative errors 7.76e−7 and 1.49e−6. Max quadrant relative departure from respective full central ROIs 6.04e−5 and 3.22e−5; these describe observed spatial consistency, not a formal confidence interval. All source-dependent gates, per-pixel channel additivity and energy checks passed. No claim of a measured real glazing property, site illuminance, photoreal score, detector result or final lighting acceptance.

## Exact private recovery references (SHA-256)
- Pole-safe immutable source archive `aea0e6599ab580bc87fd7ab076ac6eaa60f9c2bcbe1c915c4874aa2245c7ed37`; base blend `84a96bd74df685bd4299ebb19f56052c5c95584f6110ed4c0133cf87131d5f10`.
- Dry four-case package + exact runner/receipt/manifest (1,386,627 bytes): `a29a6b80715e3f3f3437eb6550174a54c75530e008245a35afffb6490b3821f5`.
- Upper raw/receipt archive `5949e8d8c04d6800c420304052608c686d8a18dae1a6c8dffee4ee332581d7d4`.
- Lower raw/receipt archive `04976bc9d6c3a30f91c1e812fc29dde89b30f0104826a5007c13bc5cec5e2be3`.
- Normal raw/receipt archive `4eba5c883e66b3a0aae4d32cec28a4a967225ef21fedba2f91a564c49ad7d9aa`.
- 60° raw/receipt archive `97109d128af44381f62668fb75fef11e08dcfc3f6a2f66180984ab22ae8f2fa4`.
All five new private archives were read back byte-identical and metadata verified. No private geometry, archive IDs, raw material files, or source plan attached to this repository. Rollback is use exact predecessor/base; this review has documentation only.

## Next bounded gate (HOLD)
Actual same-geometry detector irradiance remains untested. Prepare new achromatic (not RGB tag) isolated detector configuration on exact pole-safe analytic base. Use the verified ideal matte detector ρ=0.5, two sizes 5 and 10 mm and same source geometry/medium, paired exterior reference and each targeted interior probe; raw linear L→E=πL/ρ, normalize exterior. Require clear source ray checks and both size/convergence before comparing derived relative daylight factors to Radiance, with no invented absolute site lux. Start with paired exterior only and stop first divergence. Partial furnishing, deeper-zone convergence, and photo/QA still HOLD. Do not alter V4 exposure/appearance merely because optical calibration passed.
