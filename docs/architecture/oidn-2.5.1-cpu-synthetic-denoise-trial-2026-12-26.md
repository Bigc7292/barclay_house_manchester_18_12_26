# Intel Open Image Denoise 2.5.1 bounded synthetic CPU trial

**Result:** mechanism PASS on original synthetic fixture, actual apartment quality **HOLD** until exact matched undenoised linear beauty, same-frame albedo and normal guides, and a reference are available. No project source/model/render changes; no paid compute or GPU. Do not run an extra denoiser on a final display-encoded PNG or use this test as a photorealism score.

## Reproducibility and rights

- Official [v2.5.1 release](https://github.com/RenderKit/oidn/releases/tag/v2.5.1), commit 6602ee2; [official asset list](https://github.com/RenderKit/oidn/releases/expanded_assets/v2.5.1), Linux x86-64 package `oidn-2.5.1.x86_64.linux.tar.gz`, downloaded from the release URL with SHA256 `743c3e2aff8c220d5d70fe6cb970fb3d36f2702d2693c61d1d148e404cf37cd6`, checksum succeeded; archive paths inspected. [Apache-2.0 licence for exact tag](https://github.com/RenderKit/oidn/blob/v2.5.1/LICENSE.txt); software and weights have permissive terms, retain the official package's LICENSE and third-party notices if redistributed. This trial did not redistribute the package or weights. The synthetic scene/scripts are original and no private photo/geometry/media was input.
- Official [RT filter documentation](https://www.openimagedenoise.org/documentation.html): floating HDR nonnegative beauty, linear albedo [0,1], world/view normal [-1,1], same pixel reconstruction; cleanAux only when auxiliary passes are noise-free. The test uses real first-hit clean guides under same fixed primary samples (not manufactured image-derived normals or unrelated texture).
- Runtime log confirms OIDN 2.5.1 Release, Linux x86-64, AMD EPYC 7763, CPU AVX2, TBB2023.1, **2 threads**, non-affinitized; no GPU or device fallback. Source fixture generation used one thread, ~1.455 s. All scene rays local and no upload to provider.
- Synthetic input generator SHA `71517dc0764b9f92a5ec27e66cee208e8168f02da59e2df1bd579683a47da7a9`; metric script SHA `db9aed066e13c0a5bb3a1fdf68afaee978fdafa5dc7381dea63516db2c0a0f6b`. Exact input backup SHA `99cc0df932d863ffcbe1346fa0dc057d2504df4df319f06cabbcae59c5813d17`; full final evidence ZIP SHA `ae970fab0aefd519131f2db525ed9b3bfe43b1ef412d1e6db407f5a6b9864f30` stored separately with the user; not raw project material. It contains all input PFMs, reference split, guides, masks, denoised PFMs, scripts, actual logs, metric receipt and labeled comparison; independent public binary is recovered by the official URL/checksum.

## Actual tiny paired synthetic experiment

128×128 orthographic scene: plane/two opaque matte spheres, real ray intersection, uniform rectangular area-emitter samples per primary subpixel, sphere shadow-ray occlusion. Lambertian direct lighting with explicitly declared constant .018 ambient. Deliberate procedural cross-weave-like resolved pattern on plane, edge and flat ROIs. No injected photo noise, no learned source scene, no fake building screenshot, no reflections/transmission. Exact fixed 2×2 subpixel primary positions averaged in all three beauty/guide arms; independent seeded Monte Carlo emitter rays: 4 low samples/pixel, two independent128 spp reference split images averaged to finite256 spp reference. The split disagreement RMSE=.027959, estimated finite256 reference noise=.013980 (not exact ground truth). Guide albedo range .11–.72, normal −.984–1, reference peak 1.444431.

Identical low sample linear float input in both RT high-quality runs:

```bash
oidnDenoise -d cpu --threads 2 --affinity 0 -f RT -q high \
  --hdr noisy-4spp.pfm -o denoised-color-only.pfm -n 1 -v 2
oidnDenoise -d cpu --threads 2 --affinity 0 -f RT -q high \
  --hdr noisy-4spp.pfm --alb albedo-clean.pfm --nrm normal-clean.pfm \
  --clean_aux -o denoised-guided.pfm -n 1 -v 2
```

Each call has a 30-second watchdog. Actual outputs:
- raw 4 spp PFM SHA338d789d7df4ba8bfc4ab570d99a8843484d596172fed1e23094926640181f88
- albedo SHA3db7fa64ee96e2d6b5c96b13799ead0b521ee5ba268160b6c517133fd2f14a83, normal SHAf72c79f9d3dc71822442dba5c8be9709e4765258f220ef587804d1ab6d24f3df
- finite reference SHA3203a398fe5468aff2031b6ffceefe5c9d1c8e8f4bf7c11b4c84d722bf38e22f
- color-only SHA18e855fe7c4284e32eda24e064ef0d99029e666b25c7f7d01dea6a03e3ad06bf
- guided SHA40eac1b10698a86198a9706572822ec20687dd4511e61bace02d481f9f612b90

## Measured results

Metrics from untouched linear PFM (not PNG); RMSE lower better. ROI masks fixed from synthetic first-hit IDs and known surface, independent of output. PSNR peak fixed to actual reference peak, not assuming display white. No negative pixels in either output.

| Metric | Raw 4 spp | Color-only | Matching clean-guided |
|---|---:|---:|---:|
| Whole image RMSE | .111131 | .022398 | .018755 |
| Whole MAE | .073853 | .014743 | .011979 |
| PSNR dB | 22.277 | 36.190 | 37.732 |
| Edge RMSE (1038 px) | .115975 | .039558 | .029454 |
| Flat ROI RMSE (832 px) | .113362 | .019965 | .018674 |
| Pattern ROI RMSE (2679 px) | .045661 | .015109 | .006536 |
| Pattern luma high-pass RMS / ref (2475 inner px) | 497.8% (noise) | 20.2% | 72.4% |
| Pattern luma high-pass correlation with ref | .150 | .364 | .785 |
| Pattern high-pass RMSE | .048055 | .009220 | .006067 |
| Filter-only execution millis | N/A | 100.598 | 163.993 |
| Filter init millis | N/A | 76.788 | 75.314 |
| Reported filter memory bytes | N/A | 12,594,720 | 26,971,936 |

Guided RMSE drops ~83.1% from noisy and ~16.3% from color-only, edges ~25.5% better than color-only. Pattern amplitude still below finite reference; do not claim perfect reconstruction. Color-only erases most pattern amplitude. Guide benefit visibly clear in labeled comparison (one shared display transform and nearest-neighbour enlargement for all panes; metrics not computed on the PNG). Exact comparison SHA `b51c1f0d55508df34cf8d57ba03f088b0133589f763eff370ad0d0aa36a5a75e`; metric receipt SHA `1cd7e3614f6fe5aac550ada1146f203d949eabf5ff61cc24800c1e6a6057feea`. Two single executions, not a performance benchmark, no statistical timing confidence or mobile/browser latency extrapolation.

## Adoption decision

1. Retain raw undenoised beauty and exact matching guide passes from **actual** fixed apartment render, same linear color pipeline, pose, reconstruction filter and geometry. Keep prior renderer/donor/source backup, exact render settings and hashes, no display PNG-as-HDR workaround, no unrelated maps as guides, no duplicate denoising already denoised image. If AOVs unavailable or noisy, HOLD; the documentation offers a validated auxiliary prefilter mode, but it requires separate explicit proof.
2. A/B licensed exact render pipeline with and without denoiser and with valid guides, use independent high-spp reference where practicable, matching visual zoom and actual physical thread scale. Measure edge/material contact, pattern gradient/contrast preservation, local light and fine texture. Inspect raw whole room/closeups, preserve matte/velvet fabrics and physically correct geometry. Denoising cannot invent weave below Nyquist, fix plastic-looking cushion shapes, fake lighting, or improve a geometrically wrong silhouette.
3. No quality shortcuts: actual ray-traced offline render is distinct from current native WebGL viewer. Do not add this library to production or browser bundles on strength of this CPU fixture. Any later integration is separately reversible and must have independent strict visual/native/performance/rights/owner gates. No numerical apartment score, release or deployment here.
