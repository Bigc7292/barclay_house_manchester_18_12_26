# Generic 4,650 learned Gaussian viewer — offline CPU proof

This is generic procedural smoke-test data only; no Barclay House geometry, interiors, customer imagery, keys, live app or Maps changes. No new dependencies, no network services, no paid compute; no physical browser opened. Source NPZ SHA-256 01edc4b59abb226224463ccf27a7315e0224f8dace9bb50f0cf2522cd7ba9436 and source manifest SHA 15bfb6725a0e4640fb80faf8b02a1233ff3e3778a08ae16cfef7eeb1333f6530.

**Open offline-viewer.html directly on the local computer.** It embeds the exact learned point data and 24 recorded calibrated cameras. Default is held-out test c05 view0; Previous/Next and dropdown change the recorded viewpoint. No server/download. CPU raster at 160x120 canvas, deliberately small. No free orbit, texture lighting, collisions, object picking, semantic units or floorplan. Browser DOM/Canvas script exercised through mocked native ImageData, real GPU/browser/mobile not measured.

Format: raw little-endian float32 stride14 = means XYZ (metres, right-handed Z up), scale XYZ (positive standard deviations), normalized quaternion WXYZ, straight opacity, straight RGB learned in display image space. NPZ validated exact schema, finite/ranges and quaternion length. 260,400 B raw, SHA d32f12377039a66586940d9f016e2030891279cf84f321fc80d6744cc8c815dd. PLY conventional degree0 export stores log scales, WXYZ, inverse-sigmoid alpha (epsilon-clamped endpoints), SH0=(RGB-.5)/0.28209479177387814. Numeric round trip max 4.48e-8 sigma and 5.97e-8 alpha/color; positions and quaternion exact.

CPU raster implementation: calibrated OpenCV W2C, K scaled from 320x240 to 160x120, near .05/far30m, covariance R diag(sigma²) R^T projected with perspective Jacobian and 0.3 pixel² floor. Depth-sort, front-to-back alpha compositing against .5 RGB, center samples x+.5/y+.5. No tone mapping; learned colors are display-domain values. Bounds 3.33 sigma and alpha threshold 1/255 are only an approximation of gsplat kernel/tile policy; output is tested against reference actual images, not assumed universal parity.

## Actual offline correctness
Four held-out actual gsplat GPU predictions at c05/view0,view1,c11/view0,view1: CPU raster vs GPU **max absolute channel error 1/255**, MAE .00012–.00030 RGB code, PSNR 83.43–87.28dB. CPU vs synthetic truth 28.61–29.81dB. Comparison PNG columns left to right truth, actual learned GPU, CPU viewer; rows c05/view0, c05/view1, c11/view0, c11/view1. No photorealism inference. One bounded Node CPU run across eight validation/test views 77–188ms (not FPS, physical-browser interaction, or mobile speed). Exact inline HTML executed in mocked DOM, all four held-out Canvas ImageData byte-identical to offline render, camera selection and Previous/Next pass.

## Existing Three 0.187 interoperability
The installed official Three addons **do** include GaussianSplatPLYLoader and GaussianSplat (no install). Actual parser tested on converted PLY in Node: 4650 positions exact, independent covariance max abs 1.604e-8 m², RGBA packing max abs .500/255. That is geometry/value import proof only. GaussianSplat explicitly requires WebGPURenderer (its forceWebGL backend is supported), **not** current project's WebGLRenderer. It may differ in sRGB/linear conversion/compositing, RGBA8 quantization, covariance and footprint cutoff (2σ in source), sorting implementation. GPU actual view quality and room-size speed remain untested; do not substitute renderer or production geometry. Independent CPU renderer demonstrated reference parity for this pilot, not arbitrary camera/scale.

## Reproduction
- python convert.py PATH_TO_LEARNED_NPZ PATH_TO_ORIGINAL_DATASET_MANIFEST
- node verify.mjs proof
- python compare.py PATH_TO_ACTUAL_CORRECTED_ONE_SHOT_OUTPUT
- node verify-inline.mjs
- node verify-three-loader.mjs PATH_TO_EXISTING_NODE_MODULES

Output files include self-contained HTML, f32 equivalent, conventional PLY, manifest, exact proof RGBA buffers, contact sheet and JSON. No source image archive copied. Keep this isolated.
Next gate: only authorized one-room inputs, separate benchmark; use same fixed camera registration and independent held-out views plus actual free-navigation/close-up controls and mobile performance. Test WebGPURenderer separately before considering room-scale preview; no claim CPU 4,650 point proof generalizes to millions, or splats can replace surveyed geometry/collision/interactive features.

## Actual isolated hardware browser addon check (one run; no retry)
The optional three-addon-viewer.html and verify-three-browser.mjs used only installed Three module files, local server and separate Chrome profile, external host resolution blocked. ForceWebGL WebGPURenderer backend ANGLE Intel Iris Xe Direct3D11, 4,650 splats. No page error; recorded c05/view0 visible. Init41ms, first renderer.render return174.2ms, second2.2ms, page JS proof340ms. These are CPU-wall return/initialization observations, not completed GPU duration or physical device FPS. Actual browser Canvas export 160x120 vs exact CPU viewer MAE 1.954/255, PSNR36.11dB. Similar learned scene but not pixel-identical. Pair left CPU reference/right actual addon. Set LinearSRGB output and no tone mapping to avoid obvious display RGB vs scene-linear mismatch; renderer kernel/quantization/composition differ. Do not import into current project renderer. One bounded local run, no production, no external services. Browser and server closed. Reproduce only separately authorized:
node verify-three-browser.mjs PATH_TO_EXISTING_NODE_MODULES NEW_QA_DIR
