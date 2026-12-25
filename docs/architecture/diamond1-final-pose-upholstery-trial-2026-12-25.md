# Final installed-orientation sewn upholstery trial (Diamond 1, review-only)

## Scope and decision
**HOLD**. An isolated, single back cushion was physically simulated under gravity in the actual installed orientation, instead of solving horizontally and rotating afterward. The purpose was to establish whether original sewn pattern geometry, shaped support and actual neighbouring source colliders can produce a useful free-CPU diagnostic. This is not a finished sofa, not an accepted apartment, and not a visual realism score.

Source: exact V5b generated model SHA256 `90a6a156f1b823a47b5766a3b3324da7b44d94786468d2115d25d660f83f0108`. The preceding diagnostic is [documented here](diamond1-sofa-macro-diagnostic-2026-12-25.md). Protect all prior approved frame, plinth, feet, owner placement, room geometry, interaction anchors and runtime collision logic. No physical measurement of real furniture is implied. No source photos/plan data, proprietary geometry, or private archive access links are in this repository.

## Dry authoring and repeatable method
- Actual source mesh POSITION accessors and their node translations were used for the bounds, not an estimated marketing dimension. Parent fit/yaw and all outside-owner geometry remain original.
- Eight original connected two-panel sewn cover dry patterns, each with joined boxing and a shaped internal foam proxy, were generated. All dry shell/support vertices lie within their respective V5b component source AABBs. Closed-edge topology (each edge belongs to two faces) and signed volume checks passed. This does not establish self-intersection or final collision safety. Back and decorative cushions use their installed orientation from the beginning.
- Original Poly Haven CC0 Rough Linen material roles and tile scale remain the intended choice; the private dry patterns carry physical rest UV charts. The isolated physical sample is geometry-only, not a verified textured render. No arbitrary external dark piping was added.
- The first back-cushion trial fitted the local starting back/bottom limits just inside the original component envelope, ahead of the old rear-frame front plane and above the actual old seat surface. This is a documented illustrative fit correction, not a survey or change to the installed sofa position.
- Collider meshes were directly decoded from existing GLB positions and triangle indices for rear frame, plinth, both seats, both arms and other back cushion, then converted into Blender local coordinates. The internal shaped foam is a static rigid support, not an independently validated foam constitutive simulation.
- Initial BVH triangle-overlap gate: zero for each exact source support and the internal foam. The closed sewn cushion settled in Blender 4.3.2 under actual downward gravity at final pose. Fixed CPU thread=1, frame count=24, no renderer, no GPU, pressure 0.27, moderate cloth stiffness/damping, collision and self-collision enabled. Internal walltime bound 65s; outer timeout 75s. Preserve raw frame checkpoints and editable pre/settled project, never rotate or rescale baked geometry afterward.

## Actual measured sample
| Observation | Measured |
|---|---:|
| Completed frames | 24/24 |
| Script elapsed at final frame | 2.29557 s |
| Process exit | 0 |
| Evaluated vertices | 1,118 |
| Final non-manifold edges | 0 |
| Volume at frame 1 / 24 | 0.0231018 / 0.0217222 m³ |
| Final p95 / maximum displacement from initial authored cover | 34.151 / 45.659 mm |
| Approximate top settling | 22 mm |
| Final triangle overlaps, every neighbouring source support | 0 |
| Final triangle overlaps, internal foam proxy | 2 |
| Component source AABB overrun, approximately | 1.76 mm lateral, 10.18 mm forward |
| Paid credits | 0 |

No overlap with the tested neighbouring source triangles is encouraging but insufficient to establish stable contact, correct enclosed geometry or complete native clearance. Entire previous sofa AABB appears to retain containment, but local component overrun and foam triangle intersections fail the stricter gate. Displacement does not prove that folds look natural. Native seat/stand/return and the actual multi-angle fabric appearance were not tested. **Do not claim a pass or render improvement**.

## Recovery and reproducibility
Immutable predecessor `a43433563faadd5945c152d2680350d0a47a2c00`; exact backup ref `backup/pre-final-pose-upholstery-a434335-2026-12-25`. The private recovery archives stay outside Git; names/hashes identify byte-exact snapshots, not share links:
- V5b physical texture/camera source archive SHA256 `ec670a5e24ed706447eaa321814fab1fd665ea758d79fd7c1e8d9e52150de17a`
- Dry pattern archive, 668,803 bytes, SHA256 `6391afdd8b9fd4e0a2297a15777430d3431a5cd5d93f045fad24a144d2a6d83b`
- Dry pattern authoring script SHA256 `84f26aa8c5d74713bff478d47a6698a269d2a99a38e5396d3b082cf15f6d2ac4`
- Exact dry geometry JSON SHA256 `0e743b86e3feb682c824b2197ca6315eaba9d232573db2e04d0861fbe681f23e`
- Pre-run archive, 4,597 bytes, SHA256 `3c337f474751fa7f72352305bd74e7b70ea806ff7c04fb326d2aab965643b121`
- Actual trial script SHA256 `f3bd62a1c20be03ea37aa91c7e61ac6df232a780bd4a32f42574845b1e43892f`
- Actual result archive, 1,456,575 bytes, SHA256 `a1432b924ee5277326c9d0c5f658e9ac4f88790818bbbfe5f2e74f40047a7aa7`; contains exact raw log, frame receipt, script, editable pre-/post-solve Blender files and individual file hash manifest. Archive verified/saved immediately after completion.

## Next correction (not performed)
Preserve this exact experiment. First measure signed distances, direction and depth at the two foam contacts and the local AABB extrema; check self-intersections and actual independently fitted contact. Revise the original pattern/support with more physical collision allowance and a bounded source-envelope restraint/tailoring, rather than squeezing or clipping the evaluated mesh afterward. Consider locally softer support geometry and seam tension, and start from an appropriate pre-run safe position. Revalidate exact original support triangles and owner geometry; do not shrink the native body collider. If a bounded correction passes numerically, review fixed raw multi-angle visual material/skin shape and actual native sit/stand/return under the existing strict independent quality gate. Only then consider the remaining cushions; no production release by this review.

No second run, no model change, no asset upload to an external renderer, no public deployment.
