# Generic procedural synthetic room — local pipeline proof only

**Not Barclay House / G.13, not an architectural model, not as-built or photorealistic evidence.** This deliberately invented abstract room is suitable only for checking the ingestion/pose/split/reconstruction pipeline. No upload or cloud processing has been made.

## Provenance ledger

| Scope | Origin | External dependence |
|---|---|---|
| Scene geometry | 13 axis-aligned boxes authored in `generate.py` for this test; four arbitrary room walls, floor, ceiling, blocks and flat decorative rectangles | None; no plans, photos, scans, model files, original project geometry, real-world dimensions or source meshes |
| Appearance | Numeric RGB literals and simple analytic grid/stripe/sine modulation, diffuse directional shading in newly authored code | No images, textures, fonts, logos, furnishings, asset downloads or license-unknown materials |
| Camera centres and poses | Invented ellipse of 12 centres and two generated targets for each, pinhole projection, exact matrices | No user-supplied camera data, GPS or proprietary metadata |
| PNGs and camera metadata | Deterministic local CPU ray/box renderer, `generate.py`; exact hashes in `dataset/manifest.json` | Python 3, installed NumPy 2.5.4 and Pillow 13.0.0 used solely as general-purpose computation/PNG libraries; neither package nor code is included in dataset |
| Prior captured G.13 dataset | Unchanged and separate; unknown third-party asset/image rights unresolved | HOLD, never substitute this generic dataset as clearance for the prior captures |

The generated dataset contains only synthetic PNGs and two JSON metadata files. No third-party input asset is included or read by the generator. The ledger describes origin and scope; it does not grant publication rights from others or authorize provider processing. If approved, transfer only the 26 dataset files, not the project or user materials. The exact transfer authorization, account credit and no-out-of-pocket cap must still be verified in advance. No Modal action, credential access, GPU, network, installation or spend occurred in preparation.

## Reproduction and QA

Run `python generate.py new-dataset` to create a new folder; it deliberately refuses to overwrite an existing directory. Then `python validate.py new-dataset`. Reference run: 24 unique 320×240 RGB images, entire-centre 8/2/2 splits (16/4/4 images), camera matrices in OpenGL and OpenCV conventions, top-left pixel-edge origin, right-handed metre/world Z-up. `dataset/transforms.json` is a Nerfstudio-format candidate with explicit filenames by split, no distortion. No actual trainer import has yet been executed, so backend schema compatibility remains a runtime gate. Reprojection and inverse consistency passed, all 24 image hashes checked, no duplicate train/test or shifted centre assignment. A visual sample verified the deliberately abstract geometric scene. PNG encoding and floating-point rounding may differ across library builds; compare exact manifest hashes only under the same environment.

Runtime smoke plan (not executed): use only this generic dataset, an approved commercial-compatible implementation, private worker/storage, a deterministic bounded single test, exact held-out centres (never train or tune on test), log PSNR/SSIM and optionally LPIPS if rights/availability and memory budget permit. If the selected trainer requires initialization points, propose separately authorizing an analytical generic point sample instead of uploading original G.13 meshes. Confirm the provider hard timeout, payment cap, actual unlocked credit, and transfer consent first. A successful generic smoke cannot establish G.13 accuracy, realism, scale or performance.
