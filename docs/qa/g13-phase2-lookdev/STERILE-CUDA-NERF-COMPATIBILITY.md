# Sterile CUDA NeRF compatibility gate — PASS (23 Dec 2026)

A completely original, generic analytic two-sphere dataset is generated on the worker (8 train, 2 disjoint novel directions, 32x32). No real property, G.13 input, drawings, photos, masks, camera calibration, private files, user credentials, external assets, network, volume, hosted result or weight export. It demonstrates a genuine learned dense ray-integrated density/radiance field using official Nerfstudio NerfactoField and tiny-cuda-nn hash encoding with actual CUDA finite gradients. It does not demonstrate the full Nerfacto trainer/proposal sampler, property fidelity, real-room quality, or scalability.

## Setup failure and bounded correction ledger

* Source SHA256 7189594e2ea7712db43377fdd8cf7bb31eefbe4a27fb2a811fe30451573aa847. Official pinned Nerfstudio 1.1.5 image digest b59b8e1012d7a43679d3234b3de9c8416a4b8435fcbf21b9d8c4494b8563f19e; [official package manifest](https://github.com/nerfstudio-project/nerfstudio/pkgs/container/nerfstudio/303944381?tag=1.1.5), CUDA 11.8.
* First invocation failed before image/GPU due Windows local CP1252 CLI checkmark encoding. App stopped, zero tasks. Process-only UTF-8 correction, no system/profile changes. Source re-hashed in clean one-file working folder, original preserved.
* Corrected Functions invocation built official base image im-mAt1ttqLWwCNe2LKppAUb4 (216.52s) and entrypoint-only derivative im-7jR7R5ICYjYIcjkDJRATJP (6.51s), then Modal 1.7.1 rejected Python 3.10 Function image, before GPU scheduling. Exact error: "The Image for the smoke Function ... uses Python 3.10, which is not supported by Modal client 1.7.0.dev0+. Use an Image with a newer Python version." App stopped, zero tasks. No arbitrary pip install, no rebuild retries, no GPU training.
* [Modal 1.7 release notes](https://modal.com/docs/sdk/py/releases) explicitly confirm incompatible Python versions remain supported in Sandboxes. Reuse cached official derived image by ID; no older SDK downgrade or changed source training body. Standalone launcher SHA ef2a8e576f366c59400531777e30bf35324330d051e9f7ef00a95aaeda1aa4d8, pure synthetic payload SHA ad39db5c669294cbb6df9c48d2a2e0191c187793d36ac4e83577ded24077c7bb. Local source syntax/hash/SDK preflight PASS; single-use one Sandbox with gVisor GPU fallback L4/A10/T4, two physical CPU, 8GiB cap, execution180s/loop140s, no runtime network, OIDC identity disabled, explicit finally termination.
* Successful GPU run actually allocated NVIDIA A10 SM86. PyTorch2.1.2+cu118, CUDA11.8, Nerfstudio1.1.5 and native tcnn backend assertions PASS. One worker, one Sandbox, one 96-step result. Duplicate stdout lines from stream plus explicit logger are not duplicate training. App span 13s (19:51:23–19:51:36 UAE), exact worker runtime 1.058227917s. Output exit0, explicit Sandbox teardown, all three exact apps verified STOPPED/0 tasks.

## Actual learned-field evidence

| Measurement | Result |
|---|---:|
| Train steps | 96 |
| Early 8-step mean loss | 0.12933732476085424 |
| Late 8-step mean loss | 0.0025906613882398233 |
| Novel camera 1 MSE pre → post | 0.18451468646526337 → 0.0032214883249253035 |
| Novel camera 2 MSE pre → post | 0.20746664702892303 → 0.0025438868906348944 |
| Changed hash/density base parameters abs sum | 28907.04296875 |
| Changed view RGB head parameters abs sum | 404.32489013671875 |
| Peak GPU torch allocated bytes | 14919168 |

On-worker generated synthetic arrays SHA d6b8beb5df227535d72a4413ef4309a3117db40374d7107aa9d125414ff51797. All per-step gradients finite for both learned parameter groups. This is a compatibility/learning gate only, not a high-res quality benchmark or genuine real-room pipeline. Credit use verified separately in owner workspace; no cash overage permitted. No promise of training duration from this toy dataset.

## Next gate

Preserve local learned v2 (quality HOLD) and 143,313 observed untrained splat preview, mesh, and other variants. Any actual cloud room pilot requires separately audited rights and exact payload inventory, authorized private destination and credit guardrails, deterministic train-only split and held-out/reserve kept offline, minimal authorized generated RGB/calibration, secure return and checksum of learned artifact. No raw G.13 transfer or live changes authorized by this sterile smoke. Full Nerfacto training involves additional proposal sampling, data loader, high-res rays, eval and checkpoint paths; avoid downloading extra weights/packages at runtime and verify resource bounds before real invocation.
