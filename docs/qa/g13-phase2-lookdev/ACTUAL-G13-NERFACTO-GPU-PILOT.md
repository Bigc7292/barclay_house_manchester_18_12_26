# Actual private G.13 learned NeRF GPU pilot — trained PASS, diagnostic render HOLD

23 Dec 2026. Authorized rights-audited generated training-only RGB and anonymous camera data, exact 57 files / 31,037,159 bytes, manifest SHA256 6477072e91ed10ff9a00a12d71e3bc461b4343adc46ea9b83691c9551036ba6b. No original photos/drawings, depth, masks, client metadata, diagnostic/holdout/reserve images, persistent volume or network. All PNG alpha channels constant255, converted to RGB in worker.

## Execution

- Approved private Modal GPU Sandbox using exact pinned official Nerfstudio1.1.5 cached derivative; A10 SM86, CUDA11.8/PyTorch2.1.2. One actual job. Runtime/private filesystem preflight before exact upload. Source-only backup c1202234b28cbefbfea0a6db5e7902b1d92880e1.
- Remote exact data and camera gate PASS, OpenCV c2w right multiply diag(1,-1,-1,1); normalized ray direction max error8.30019e-8 and origin6.91797e-8. Dataparser orientation none, centre poses, scale .4022988263202147, no camera optimization, original1024x683.
- Official NerfactoModel, two CUDA hash-grid proposal networks, official sample weighting and RGB/interlevel/distortion losses. 16 levels/max resolution2048/log2 hash19; 4096 rays/step, proposal128/64, field48, bounded near .02/far8 in normalized coordinates, no appearance embedding, no pose fitting. LPIPS intentionally unavailable because no external weights/network. All56 train-only; no heldout score claimed.
- Achieved exactly30,000/30,000 steps, 500.988963783 GPU training seconds, 122,880,000 training rays, all56 seen, finite losses and gradient norm, peak allocated572,473,344 bytes. Early100 RGB MSE .01273963158018887 → late100 .000605102377012372. Completed planned step cap, not timeout.
- All five 61,851,662-byte learned checkpoints returned to private local proof folder with remote/local SHA verification, total309,258,310 bytes; no uploaded checkpoint in this source backup.

| Step | SHA256 |
|---:|---|
| 1,000 | 4e1f0042974480c40fc1245128601e27331800a5957c68684d8ac68b9c9270c8 |
| 5,000 | 1b859c354b39d5c60d80939cd422afacbad7e0470d812271494c8f7240f3c19d |
| 10,000 | 0b403b12ccd5d0052fdc8f1cfc7f404676a2fb54bdf499d37c1961f0b0871c34 |
| 20,000 | a54761cb6f5a1cf5b656cdfe09b734417b3c484c0e9fba43cf8fc41dfdc70c4c |
| 30,000 | d81c920548498bc899356c18603626f7f28cb41206e3c80d169383020391e1c9 |

## Actual render diagnostics (training reference only; not held-out)

| Render | PSNR | SSIM |
|---|---:|---:|
| Train00 640x427 | 31.151258610104176 | .8785490989685059 |
| Train18 640x427 | 32.67515916424244 | .8973252177238464 |
| Train40 1024x683 | 34.1457027224074 | .9371402859687805 |

These three true GPU render metrics were logged before the novel-camera diagnostic failed with an integer intrinsic type: Nerfstudio Cameras demands float/tensor cx, received Python int (pixel centre512). The final result index and PNGs/config were not returned before automatic teardown, so actual local visual inspection and novel camera results remain HOLD. Do not report these train-only metrics as generalization, sharpness or marketing quality. Existing local untrained splat and mesh alternatives remain unaffected. No retraining or retry performed.

Actual job explicit Sandbox termination readback STOPPED/zero tasks, app span 574s, all preceding sterile runs stopped. Billing independently checked by owner coordinator, actual latest amount pending usage posting, no out-of-pocket permitted. Next step is separate authorized **inference only** from exact 30,000-step local weight, same model/camera normalization and float scalar intrinsics; return images incrementally before optional novel diagnostics, then private local gallery for visual comparison. Only authorized camera metadata and limited original generated reference RGB if permitted, no heldout pixels or reserved centres; no model retraining.
