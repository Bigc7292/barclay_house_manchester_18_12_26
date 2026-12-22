# Local CPU Gaussian appearance-fitting proof

**Non-architectural pipeline smoke only.** Not G.13, not photorealism, not an as-built or final 3DGS solution. This is an original limited Gaussian implementation, not gsplat/Nerfstudio or Graphdeco. It optimizes RGB only. Means, scales, opacity and normals used for culling are fixed, initialized with samples from the synthetic dataset's own procedural box geometry. No color/pattern values from the procedural scene are used for initialization. This known-geometry advantage and low resolution prevent comparison to a full reconstruction from photographs.

- Source: immutable generic 24-frame dataset, exact manifest SHA-256 `15bfb6725a0e4640fb80faf8b02a1233ff3e3778a08ae16cfef7eeb1333f6530`, transforms `670c2fee3fd252c5625ff95e98122ac8dfcd1ea352a70cad0eec88abc14687ee` and all image SHA hashes verified before execution. Entire-centre 16 train / 4 val / 4 held-out test frames. Each 320x240 target is averaged to 80x60 to bound CPU. Exact OpenCV transforms and OpenGL matrix agreement checked. No test/val images used for gradient updates or parameter selection.
- Original CPU implementation: world-space isotropic Gaussian perspective covariance `J Sigma J^T` with a small pixel filter, depth sorting, alpha/transmittance compositing, conservative footprint truncation, back-face culling. 4,650 Gaussian samples, neutral initial RGB, 25 fixed train iterations, preconditioned analytic RGB gradient. Output `fitted-gaussians.npz` is a local diagnostic, not a browser-ready splat export.
- Actual measured single-thread (BLAS env caps) run: 11.47 CPU seconds / 11.82 elapsed. Execution checks 55s process-time and 60s wall budget between views/epochs. No package installation; torch/scipy/skimage/lpips unavailable in existing local Python.
- Mean per-frame PSNR (dB) and local SSIM (uniform 7x7 valid RGB, dynamic range 1, constants 0.01^2 / 0.03^2):

| Split | Initial PSNR | Fitted PSNR | Initial SSIM | Fitted SSIM |
|---|---:|---:|---:|---:|
| Train | 18.72 | 27.36 | .6283 | .8006 |
| Validation | 18.24 | 25.39 | .6347 | .7464 |
| Held-out test | 19.10 | 26.44 | .6321 | .7819 |

LPIPS not measured; package and pretrained weights are unavailable, no downloads allowed. Visual pairs show coherent coarse colors and object placement but considerable blur/ghosting and missing sharp surface details; NOT suitable for marketing. The four held-out pairs and contact sheet are actual results. Full per-view metrics/history are in `proof/metrics.json`. Independent finite-difference Jacobian, opacity/transmittance sanity, constant-color render and SSIM self-test pass.

## Reproduce

`python cpu_gaussian.py <immutable_generic_dataset_directory> new-proof`; refuses to overwrite existing output. `python test_cpu_gaussian.py` runs the four lightweight checks. Contact sheet script uses `proof/` by default. No cloud or GPU access, external input, third-party images or source project data. Original generic dataset remains unchanged. Existing proprietary G.13 capture remains on rights HOLD separately; this result does not clear it.

## Provider-side gate, before any cloud execution

Modal authenticated read-only checks in intended account confirmed zero metered and zero billed; owner dashboard reports $30 monthly credit. Credits and actual spend/usage controls are **different**: [Modal budgets](https://modal.com/docs/guide/budgets) documents total usage cap (before credit) and net spend cap (after credit). CLI did not expose the account's specific limits/payment state in the settings check. Need verified active cycle's usable credit >= $5, **net spend limit $0**, and total usage cap at most $5 beyond current metered amount (or equivalent provider-enforced all-in ceiling). No changing these limits/payment without explicit owner approval. The cap must include image build, CPU, GPU, memory, egress and storage; current workspace had no existing named prebuilt image. If owner wishes to leave settings unchanged, only execute if existing limits demonstrably meet this scope.

Single private ephemeral L4 worker only, no retry or durable endpoint/volumes, hard max lifetime 600 sec, CPU hard limit 2 physical cores and memory hard limit 8 GiB, local watchdog and stop on abort; output capped at tiny PNG/JSON. [Sandbox lifecycle](https://modal.com/docs/guide/sandbox-lifecycle) and [resource bounds](https://modal.com/docs/sdk/py/latest/Sandbox) document controls. At [published rates](https://modal.com/pricing), active resource ceiling approx $0.15 for 600 sec plus data costs; not an all-in guarantee because [image builds](https://modal.com/docs/guide/images) may occur before execution timer and standard functions can [reschedule crashing containers](https://modal.com/docs/guide/retries). Use prebuilt verified image or bounded setup internal to one capped sandbox and provider cap. No upload/source export, no second attempt or cloud action until gate passes. The only data eligible for an explicitly authorized smoke is generic synthetic frames with poses; no original user captures/source/credentials.
