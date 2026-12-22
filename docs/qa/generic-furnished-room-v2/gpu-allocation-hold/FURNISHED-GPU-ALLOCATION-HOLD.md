# Furnished generic gsplat benchmark — allocation HOLD, one attempt consumed

This is a separate original procedural-room fixture, not the real G13 or Barclay House, with no proprietary data. No real building claim, no NeRF comparison, no training result.

## Prepared and validated
- Exact source dataset commit c66187a5a2363e84144b8986aa77009024086a7c.
- Source manifest SHA256 0d75aa2f44684df5f4933709fa547fe9ec16118ef9c93609ced2d96b44f1ea64; transforms 081316543ce0a6b8007f193d2a3fb4c42829ce169a5c5523e9b128c4e0d45516.
- 30 neutral 480x360 RGB images, 20/5/5 distinct camera centers. The two warm-shift diagnostics excluded completely from the outbound archive. Filtered manifest SHA 36a3119ece452095b4adc57df9754b98a235ee8d2c19a94126aec18fdd712139.
- 3,783,082 byte archive, SHA 777bb8dfd0747b0850d588f37b6f6e40baee4bd4e6920ea64697602a98b056a6; deterministic ZIP timestamps; verified every input image hash and pose, 17,224 original generic geometry surface points (0.16 m spacing, no authored RGB initialization), valid train/validation/test split. CPU numerical equivalence of valid uniform 7x7 RGB SSIM integral implementation against sliding-window original passed to 1e-12.
- Worker SHA c4d7387bc99a7dd0ec719467151293d3f0ba9232d01d652ddfd189a8d5468c58; launcher SHA 2a41bc50e558bbf96b0c362125a680b3a36c65ae94977832ed3adce57585ca04. 1,200 steps planned, 140s training cutoff, >=400 partial steps if bounded, one 600s sandbox ceiling plus local watchdog. Fixed-count Gaussian fit learns means, scales, WXYZ quaternion, opacity, RGB. No densification, LPIPS unavailable. Previously proven pinned torch2.4.0+cu124, gsplat1.5.3+pt24cu124, T4; no alternate runtime or retry. Predeclared heldout criterion 27dB provisional plus no severe floaters/holes; not product approval.
- Provider credit and usage cap guard verified; explicit zero net-spend guard saved before attempt. No payment changes.

## Actual result
- The single approved app was created, but allocation/create remained pending without returning a worker ID. No setup output or uploaded dataset/worker existed, zero tasks at read-only check. Explicit stop at 9m32s after app creation, under ten-minute requested bound. Provider verified STOPPED, zero tasks. Exact unique local launcher subsequently stopped; heartbeat confirmed stopped app. No active worker. No new metered charge shown by immediate post-stop reconciliation (billing lag possible).
- No PSNR, SSIM, LPIPS, model, GPU train time, render or quality claim. Prior lower-resolution generic smoke remains separate successful proof; not this dataset.
- No retry authorized. Attempt lock remains consumed intact. Cause not established: provider sandbox create/scheduling/control path stalled; do not assume specific quota, payment guard, or hardware availability.
- Before any separately authorized retry, require explicit client-side allocation deadline and cancellation watchdog from app creation (not only post-allocation), one-attempt lock in new isolated folder, bounded resource and cap checks, provider-supported troubleshooting for the stalled creation. Do not change cap, use real data, or repeat without authorization.

Private provider account, app ID, exact financial records and evidence not included in this report; never publish local billing or account IDs.
