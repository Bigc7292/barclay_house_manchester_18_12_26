# One-room Zip-NeRF teacher / SMERF: feasibility gate

**Decision: HOLD execution; GO for the research decision only.** A small single-GPU teacher is technically plausible, but no measured one-room runtime, memory, checkpoint quality, or all-in cost exists. Do not start a research-scale job. Keep the current room, mesh interactions, materials, and production unchanged. No downloads, uploads, installations, payment changes, or GPU job were made.

## Exact evidence already available

- Previous decision: commit deb643f, docs/qa/generic-gaussian-cpu/NERF-VS-3DGS-DECISION-GATE.md. Its synthetic CPU proof is not NeRF training; its matched centre-disjoint quality and device gates still apply.
- Furnished original synthetic fixture c66187a5a2363e84144b8986aa77009024086a7c: 30 neutral 480x360 RGB frames, 20/5/5 unique camera centres, two warm diagnostic frames excluded, 3,783,082-byte filtered archive. No real G13, model/drawing/photo inputs or third-party texture rights. Its attempted GPU allocation stopped before upload/training; no quality numbers were obtained. See gpu-allocation-hold.
- Existing Gaussian smoke evidence is separate; no Zip-NeRF teacher checkpoint, student, baked SMERF or browser evidence for this room exists.

## Published configuration economics, not a room forecast

[SMERF paper section 7.5](https://arxiv.org/html/2312.07541#S7.SS5) reports two representative 16-A100 runs. The Garden run allocates 2/14/1 hours for teacher/student/bake; Alameda allocates 3/24/6. [Modal pricing](https://modal.com/pricing) read on this review lists A100 40GB $0.000608/s = $2.1888/h and 80GB $0.000747/s = $2.6892/h. Published wall hours x16 x hourly rate is the GPU-only arithmetic below, assuming all 16 billed throughout each stage; the paper does not establish identical Modal clocks, allocation, or exact A100 memory variant.

| Representative stage | GPU-hours | 40GB GPU-only | 80GB GPU-only |
| --- | ---: | ---: | ---: |
| Garden teacher | 32 | $70.04 | $86.05 |
| Garden distillation | 224 | $490.29 | $602.38 |
| Garden bake | 16 | $35.02 | $43.03 |
| Garden total | 272 | $595.35 | $731.46 |
| Alameda teacher | 48 | $105.06 | $129.08 |
| Alameda distillation | 384 | $840.50 | $1,032.65 |
| Alameda bake | 96 | $210.12 | $258.16 |
| Alameda total | 528 | $1,155.69 | $1,419.90 |

Against a hypothetical $30 compute budget, the modeled teacher-only shortfalls are $40.04/$56.05 Garden and $75.06/$99.08 Alameda; full-pipeline shortfalls $565.35/$701.46 and $1,125.69/$1,389.90 respectively. These are scenario calculations, neither invoices nor estimates for the furnished room. No account data is included; provider credit and settings must be checked separately before an authorized run.

GPU-only maximum theoretical time for a single A100 40/80GB is 13.71/11.16 hours, or on 16 GPUs 51.40/41.83 minutes; neither is an allowed job duration. Actual budgets must reserve CPU/RAM/preparation/other billing plus remaining credit and an enforced no-out-of-pocket cap. Example of a bounded proposal only: one explicit A100-40GB for at most 600s, 2 physical CPU cores, 8GiB RAM, base list rates, compute subtotal $0.391176 (GPU $0.3648 + CPU $0.01572 + RAM $0.010656). This does not guarantee a checkpoint of useful quality or even JAX compilation, and is not an all-in maximum. Nonpreemptible CPU/RAM multiplier, image builds, storage, and egress are excluded; no new allocation authorized.

## Compatibility and stages

- [Official CamP Zip-NeRF](https://github.com/jonbarron/camp_zipnerf) has a single-RTX-3080 reproduction strategy: batch and learning rate divided by eight, iterations multiplied by eight relative to the eight-V100 experiment. This supports a single-device route, not a measured speed or memory bound for a new room. Python 3.11, JAX GPU runtime, the specified pycolmap fork, unit tests, and pinned software/licenses need verification before attempting training; existing PyTorch/gsplat wheels do not establish JAX compatibility.
- Teacher is a per-scene offline density/radiance model. It must produce a compatible checkpoint/config and held-out RGB render; public benchmark weights do not model our geometry. [SMERF project](https://smerf-3d.github.io/) provides benchmark scene datasets/checkpoints under CC-BY 4.0 (attribution required), not a generic one-room pretrained teacher. [Camp source license](https://github.com/jonbarron/camp_zipnerf/blob/main/LICENSE) and [Google Research source licensing](https://github.com/google-research/google-research/blob/master/README.md) are Apache 2.0; final dependency/weight/license manifest remains necessary.
- The official [SMERF installation/training](https://github.com/google-research/google-research/blob/master/smerf/README.md) describes CUDA 12.3, cuDNN 8.9, JAX 0.4.23 GPU and Python 3.11, image pyramids/COLMAP camera data and a teacher checkpoint with Gin config. The [demo](https://github.com/google-research/google-research/blob/master/smerf/scripts/demo.sh) targets one RTX 3080 Ti 12GB, but its [memory-saving config](https://github.com/google-research/google-research/blob/master/smerf/configs/mipnerf360/rtx3080ti.gin) accumulates over 128 microbatches, explicitly a slow approach. This is student distillation of an existing benchmark teacher, not complete teacher creation or proven A100/L4/T4 runtime.
- Student distillation consumes teacher density/weights and color; baked grids are a separate export. The published WebGL viewer operates on baked submodel directories, not the teacher or a GLB. Single-room student could use a single submodel as in the paper's mip-NeRF360 cases; that does not guarantee a smaller GPU bill, output size, or real-time device performance.
- Input adapter: Zip-NeRF supports Blender-format dataset or a custom loader via [MultiNeRF](https://github.com/google-research/multinerf). Existing generic fixture has exact calibrated OpenGL camera-to-world poses and intrinsics; do not assume its manifest is already compatible. A new deterministic CPU adapter must preserve pose, image index/hash and intrinsics, export train/val/test split-specific transforms with correct focal/FOV and image names, and verify rays against original beyond numeric roundtrip. Use known poses, not unnecessary COLMAP estimation; for SMERF's LLFF/COLMAP loader a verified exact camera export or custom loader is needed. Never add validation/test images to the fit. Room camera-centre coverage remains limited, and smoothed novel views cannot prove real property realism.

## Gate before any independently approved one-room teacher trial

1. Pin Apache-compatible teacher/student code revision and environment plus license receipts; verify exact generic-only fixture, transform adapter, ray/matrix equivalence, split membership and no external/real room assets. No downloads now.
2. Check supported GPU/JAX environment locally or in the separately approved bounded single worker after confirmed current provider-enforced all-in and net-zero-spend caps. Keep existing consumed attempt locks untouched; unique app, allocation timeout including setup from app creation, no automatic retry, verify termination/zero tasks. Prior allocation stall makes start-up a blocker.
3. One short teacher-only profiling gate: measure compile, peak allocated VRAM, actual step time and checkpoint write/reload; hold if cannot get first valid finite-loss step and render under the agreed ceiling. No claim that a few hundred steps suffice. Stop before extending any cost/time; decide separately if measured extrapolation plus safety margin fits remaining credit and if validation warrants another explicit approval.
4. Validate complete teacher checkpoint on untouched centres: per-view PSNR/SSIM and blinded visual comparison with generic baseline (LPIPS only with verified weights/rights). Do not claim superiority without equal data/knowledge policy and separately measured matched comparison.
5. Only after a valid teacher and separate approval consider a bounded student/bake and browser comparison. Measure bytes, cold/warm ready, orbit/walk, phone/cellular, stable appearance, collision/share/lighting parity. Retain mesh-only fallback, no replacement, no live changes until separate release gate. Fixed-light radiance fields cannot inherently reproduce selectable finishes, time-of-day or measured geometry.

No useful one-room run time is measured, therefore no GPU start, student promise, or claim of savings is justified today. The only exact budget rejection is for the two published representative full-scene recipes under the current price assumptions.
