# Actual G.13 learned 30K field — recovered diagnostic visuals PASS; fidelity HOLD

A separate authorized render-only job restored the exact final 30K model with strict state-dict parity. Exactly two private input files: output weights61,851,662B SHA d81c920548498bc899356c18603626f7f28cb41206e3c80d169383020391e1c9, authorized anonymous training camera manifest23,457B SHA6477072e91ed10ff9a00a12d71e3bc461b4343adc46ea9b83691c9551036ba6b. No RGB upload, no new training, no heldout or reserve poses, no source assets, internet, credentials, volume or public exposure. Exact source launcher SHA f11fb0c34185e0ac5d34c4bd2eafb8633f9e267a55854866574998f862ed38a7; worker SHA3b2534a0e9202ad5a6d1152725251e4bf6a66cd58263b22de4b94abff7ced3c0. Archived filenames differ from isolated launch folder (launch.py/worker.py); no actual data in repository.

- A10/PyTorch2.1.2+cu118/Nerfstudio1.1.5, cached official image. Exact 30K checkpoint load strict, normalized scale .4022988263202147, direction max error8.30e-8/origin6.92e-8. Float intrinsic type corrected. Eval/no-grad, no optimizer.
- Three train-pose rendered PNGs at640/640/1024 were bit-identical to original training job diagnostic render hashes. Three new interpolated train-only camera renders at640, no reference. All 6 images and reconstruction/render JSON retrieved and hashed incrementally, each acknowledged before next. Actual worker 28.557s, peak allocated149,443,072B, zero training steps, exit0; app created20:09:13 stopped20:10:24 UAE, STOPPED/0 tasks. All previous exact apps stopped too.
- First training + render work independently reported by coordinator as metered $0.29 credits/$0 cash; final render billing may lag, no cash permitted.

## Recovered render exact identity

| Render | SHA256 |
|---|---|
| Train00 640x427 | 7155d688f4bc54f6318c6f4925cc15f4aa30340edb20392cb669f47c10a51815 |
| Train18 640x427 | 94ba69a544679155bd672b8bad2b6934d2579314f33fc1ddd399006a893bd9dc |
| Train40 1024x683 | ea134a73224f0ff028f02e9aff54e49e94affcb471bbc1d5b45e3c7d1c3c33c5 |
| Novel03-09 640x427 | 67e37cf67017ce1c407c88679bd8566ff3f38bb167dab10c1ffce18d6ada53f1 |
| Novel08-24 640x427 | cc5b039557a85e8f03e2dde0a3e3da18cafbf146bdbffbe0e2ff12502a9d119b |
| Novel15-21 640x427 | 3421013fd8878a913e3fcf37616cd062e4e1bccc50e2ed79fa384db1ef41b4dd |

Independent local same-source train-pose comparison uses LANCZOS resized approved generated source RGB, quantized rendered PNG values, 7x7 uniform valid RGB SSIM (different from GPU torchmetrics SSIM), top decile absolute reference edge derivative.

| Train pose | PSNR | SSIM uniform | Edge MAE | Ref-edge ratio |
|---|---:|---:|---:|---:|
| 00 640x427 | 31.14348 | .866792 | .055160 | .731372 |
| 18 640x427 | 32.66404 | .885412 | .036326 | .656253 |
| 40 1024x683 | 34.13152 | .925653 | .015081 | .701639 |

The learned geometry is now recognizable and coherent, including windows, kitchen, hallway, TV wall and steps. Proxy block furniture, flat generated context and basic material detail are present in the training source; neural learning cannot add evidence-backed geometry/material resolution absent from those sources. Additional soft seams, waxy edges/grain and 66–73% recovered strong-edge contrast even on training cameras are learned-field defects. Novel interpolated views look spatially coherent but not externally verified, no novel PSNR/SSIM, no held-out metrics or production/photoreal claim. Keep exact learned checkpoint and existing untrained splat and mesh review paths. The small local static review gallery shows three source/prediction comparisons and three novel predictions; its image files stay on laptop, HTML source only backed up. Loopback launch not verified, direct local file remains usable. A gallery is not interactive field inference.

Further quality work: enrich actual source mesh/furnishings, measured PBR texture fidelity/light/glazing context first, then denser higher-res training-only cameras and a preregistered controlled matched baseline; independent pose-only final scoring with held-out RGB local and no tuning. Separate source deficiencies from neural blur via matched controls, edge diagnostics, train-vs-novel geometry and visual gate. Any new source transfer requires fresh rights/provenance review. No further GPU work launched.
