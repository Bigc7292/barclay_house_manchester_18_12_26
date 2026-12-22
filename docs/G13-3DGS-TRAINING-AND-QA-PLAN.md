# G13 3DGS pilot — local preparation / NO TRAINING

**Status:** Research and metadata conversion preparation, not a trained model, upload permission, or release gate. Nothing was installed, fetched as a file, uploaded, or trained. Existing repo/worktree/QA render files unchanged.

## Evidence and data path

- Existing INT-001 metadata contains camera matrices in **row-major already**, and the converter verified all 12 unique native PNGs (8 train, 2 validation, 2 untouched test) plus ignored one deterministic repeat-only frame. New INT-002 dense render set is expected to preserve identical metadata structure with explicit centre IDs and whole-centre held-out assignment.
- Run the following local command with the final dense metadata path and image directory supplied by the dataset agent. Do not supply output on first pass; this validates without writing. Only then use a new local sibling output path; converter refuses any existing directory, copies only the verified PNGs and writes transforms.json and conversion-audit.json, never modifies inputs.
- `python convert_g13_nerfstudio.py --metadata <dense-metadata.json> --raw-dir <dense-PNG-folder>`
- `python convert_g13_nerfstudio.py --metadata <dense-metadata.json> --raw-dir <dense-PNG-folder> --output <new-local-dataset>`
- Splits preserve all views at a centre. Interleave sorted predeclared held-out centres into validation and untouched test; e.g., eight held-out centres could be four each. Confirm these are spatially distributed throughout the intended walk area, not all clustered. Do not use final test results for selecting quality thresholds; report per-centre distributions and overall scores. Do not train repeat-QA-only or the holdout images. If there are multiple lighting states, train one independent fixed-light pilot rather than mix them. The synthetic reference is the current artistic model, not surveyed real-world capture.

## Camera and initialization

Three.js/OpenGL camera is right-handed (+X right, +Y up, -Z forward). Nerfstudio expects that camera-to-world convention. **Copy nested row-major c2wOpenGL directly**; never transpose a nested matrix or substitute OpenCV. Direct gsplat requires world-to-camera OpenCV (camera axes right/down/forward); F=diag(1,-1,-1,1); c2wCV=c2wGL·F; w2cCV=F·w2cGL. Native K is pixel-edge coordinate with top-left image origin, actual dimensions/focal lengths (not CSS viewport); no lens distortion. Source projection validates focal terms and principal point; if image resized, scale all four K quantities and dimensions by exact x/y ratios. No extra G13 world rotation. The native model is metric, Y-up; disable Nerfstudio pose reorientation, centering, and auto-scale. Verify returned parser transform identity and scale=1, compare fixed known points on counters/floor/walls in both rendered reference and prediction.

**Local-only seed**: deterministic area-weighted sample or depth/raycast back-projection from existing rights-cleared G13 opaque visible surfaces in native metre/world coordinates. Use only training camera rays if depth/raycast sampling; take RGB from corresponding training PNG in display-referred sRGB. Skip sky, transparency, mirror hits, clipped/temporary geometry, UI, and uncertain assets. Seed 30–50k unique points in 1–2 cm voxel buckets; ensure walls/floor/counter and furnishings representative, no holdout color leakage. Binary PLY with vertex xyz float32 and RGB uchar, e.g. sparse_pc.ply, in dataset root; set transforms.json "ply_file_path": "sparse_pc.ply" **only after** a nonempty PLY is verified. Parser supports this explicitly. Never upload original mesh. A sampled point cloud and renders remain proprietary derivatives, so rights and provider transfer clearance still required. If license unresolved, build a **separate clearly labelled rights-cleared scene** replacing uncertain objects/textures, capture and seed from that scene, and keep original QA data local. Do not mask/retexture heldout only.

## Proposed bounded training (after explicit approval only)

Apache-2.0 **Nerfstudio + gsplat** root licenses verified. Pin exact upstream tested commits and transitive dependencies (including render and metrics model-weight rights) before install. No Graphdeco original train/rasterizer code, which is noncommercial research/evaluation only. Training can proceed on owned local CUDA GPU if available, or commercial-use authorized provider after budget/data authorization. CPU/Iris Xe is not a supported CUDA training device; not a reason to auto-upload.

Source config verification: Nerfstudio current main supports splatfacto-mcmc, max_gs_num, stop_split_at, SH degree, camera optimizer and full-image caching; command below is **proposed, not executed**. Confirm CLI flags in exact pinned version via help; if unavailable use the same fields in a saved config, not uncontrolled training. First smoke run 500 iterations, then at most 5,000-step run with validation at 500/1,000/2,000/5,000; one fixed seed. Single L4/A10 24 GB or T4 16 GB if environment compatible. First compare low-res projection and training losses. Stop on OOM or budget/point/runtime limits rather than retry uncontrolled. A conservative 150k Gaussian cap, 1 SH degree, single image batch, CPU uint8 image cache, 640ish-pixel width during early iterations or the native data if manageable. 1 initial downscale, double at 2k iterations; densification ends 3.5k. Keep exact camera calibration (no pose or appearance optimization). Canonical classic rasterization for broad classic PLY viewer compatibility. Training cost and convergence unknown until measured. Start with full-resolution native PNGs and no input resize; schedule progressively resizes in model. If OOM, lower point cap / derive exact resized images and intrinsics as a new dataset version (never quietly crop/resize).

```bash
ns-train splatfacto-mcmc --data <local-dataset> \
  --max-num-iterations 5000 --steps-per-save 1000 \
  --vis tensorboard --machine.seed 42 --machine.num-devices 1 \
  --pipeline.datamanager.cache-images cpu \
  --pipeline.model.camera-optimizer.mode off \
  --pipeline.model.max-gs-num 150000 \
  --pipeline.model.sh-degree 1 \
  --pipeline.model.num-downscales 1 \
  --pipeline.model.resolution-schedule 2000 \
  --pipeline.model.stop-split-at 3500 \
  --pipeline.model.rasterize-mode classic \
  nerfstudio-data --orientation-method none --center-method none \
  --auto-scale-poses False --downscale-factor 1 --load-3D-points True
```

Note CLI spelling varies by release; --help before running. Training reads explicit train_filenames and evaluates val_filenames; check actual parser split selected in pinned `ns-eval --help` and run separate untouched test split only after choosing model. Preserve checkpoint/config/environment/seed/hash. Report peak allocated VRAM, wall clock, actual GPU cost, training/validation losses, count and render failures, not extrapolated benchmark claims. No external telemetry/tracking (local TensorBoard). 
`ns-export gaussian-splat --load-config <selected-config.yml> --output-dir <isolated-exports>` creates PLY; verify world axes from known native markers after export. Since parser transform identity, any viewer axis conversion must be explicit and documented. Export canonical PLY and compare before compression.

## Validation and browser test (proposed, no results)

- Compare same held-out centre rays against native PNGs at exact unchanged K/pose, fixed Noon, no handpicked frames. Native 3D scene vs same native target is deterministic upper bound, not proof of increased photorealism. Check median and worst centre PSNR higher, RGB SSIM higher, LPIPS lower (declare version, network and normalize input). Evaluate all at matched resolution; no background/crop exclusion except a declared fixed mask applied to every method. Use original PNG domain sRGB [0,1] for PSNR/SSIM, normalize LPIPS per library. Candidate initial *review* goals PSNR≥25 dB median, SSIM≥0.85, LPIPS≤0.15; not guarantee, set thresholds on validation beforehand, test only final. Record edges, fine cabinetry, lighting gradient, reflections, floaters, translucent artifacts and crop leakage; contact sheets + a local path through intervening / unseen viewpoints.
- Native WebGL kitchen remains production, collision geometry and UI/walk/interaction unchanged. Splat is a view-dependent fixed-light approximation, not relightable editable geometry; do not claim time-of-day, dimension or real-world fidelity.
- Start viewer proof isolated (mkkellogg/GaussianSplats3D MIT and PlayCanvas splat-transform MIT; verify exact versions/dependencies before shipping). Use actual G13 coordinates and camera tests; no public online viewer upload. Compare raw PLY vs compressed payload with per-view metrics and visual check. 150k points: classic PLY with xyz+normals(6), DC(3), SH1 rest(9), opacity(1), scale(3), quat(4)=26 float32 ×150k ≈15.6 MB plus header; without normals or unused fields smaller; SH3 grows to about 37 MB at 150k. File sizes are theoretical. Compression e.g. local converter SOG / compressed PLY or KSplat where reader supports it, not glTF Draco. Record measured file bytes, first navigable draw median of three cold/warm runs, decode memory, FPS/p95 frame times for Iris Xe and real phone. Proposed goal ≤20 MB raw or ≤10 MB compressed with no material degradation, ≥30 FPS desktop and ≥24 phone, no blank or crash; physical cellular remains pending, no claims. Fallback native exact scene when unsupported WebGL/too slow; no separate release until user visual comparison passes.

## Provider and transfer gates

- Kaggle prohibited commercial-purpose use under its terms; reject unless written permission explicitly covers project.
- Modal business terms and pay-as-you-go pricing describe a commercial service. Starter's nominal $30 credits/month do not prove this account's eligibility/remaining credits or zero bill. L4 $0.000206/s (0.7416/hr) GPU only; with 2 physical CPU cores and 8 GiB RAM at listed rates, example total $0.90/hr before storage/egress/taxes and compile/retries. T4 $0.54/hr GPU-only; A10 $0.99/hr GPU-only. These are arithmetic examples from listed rates, not job duration or quote.
- Modal separate gross workspace usage cap vs net out-of-pocket spend cap; explicit $0 cap must be confirmed in owner dashboard and sufficient applicable credits, no credit card/term changes by agent, bounded function timeout, retries disabled, containers=1; teardown temporary approved datasets after retention plan. Environment budgets are Team/Enterprise. If zero cap unavailable, re-approval of fixed maximum is mandatory. No cloud account/login/upload initiated. GCP existing credits may be alternative, but verify eligible SKU, quota, actual credits and a real cost control (budget alerts alone are not a strict stop). No data transfer without owner's explicit provider/dataset purpose, asset licenses and privacy/regional retention checks.
- Existing source rights blockers reported by dataset agent: two 3DAssets license unknown; oak/teddy image provenance unresolved. Do not assume licensed by Apache trainer. Verify assets/textures/photos, model derivatives, training/reproduction rights and customer confidentiality before release or transfer. Keep data local pending clearance or replace with demonstrably cleared equivalents and distinguish pilot scope.

## Official sources

- https://github.com/nerfstudio-project/gsplat/blob/main/LICENSE
- https://github.com/nerfstudio-project/nerfstudio/blob/main/LICENSE
- https://github.com/nerfstudio-project/nerfstudio/blob/main/nerfstudio/data/dataparsers/nerfstudio_dataparser.py
- https://docs.nerf.studio/quickstart/data_conventions.html
- https://github.com/nerfstudio-project/nerfstudio/blob/main/nerfstudio/models/splatfacto.py
- https://github.com/nerfstudio-project/nerfstudio/blob/main/nerfstudio/configs/method_configs.py
- https://docs.nerf.studio/nerfology/methods/splat.html
- https://docs.nerf.studio/reference/cli/ns_train.html
- https://docs.gsplat.studio/main/tests/eval.html
- https://github.com/graphdeco-inria/gaussian-splatting/blob/main/LICENSE.md
- https://github.com/mkkellogg/GaussianSplats3D/blob/main/LICENSE
- https://github.com/playcanvas/splat-transform
- https://www.kaggle.com/terms
- https://modal.com/legal/terms
- https://modal.com/pricing
- https://modal.com/docs/guide/budgets

