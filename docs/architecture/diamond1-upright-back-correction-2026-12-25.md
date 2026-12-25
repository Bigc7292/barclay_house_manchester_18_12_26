# Installed back cushion: bounded correction (review only)
**HOLD — not geometry or visual acceptance.** Reference [first installed-orientation trial](diamond1-final-pose-upholstery-trial-2026-12-25.md), exact predecessor 0a009b7265f5346acb35834f5ad59e5988e8ed10; backup `backup/pre-upright-back-correction-0a009b7-2026-12-25`. No production, scene runtime, source images, or public model changes.

## Controlled method
The original V5b generated asset (SHA 90a6a156f1b823a47b5766a3b3324da7b44d94786468d2115d25d660f83f0108), dry pattern archive and first actual pre/settled archive were verified byte exact. One authorized correction of back-L: pre-tailor the original installed-position starting pattern 4 mm inward each lateral edge and 16 mm inward at the forward extent, and inset the fixed inner foam proxy about the rest center by (.985,.985,.87). This is illustrative manufacturing allowance, not a measured real sofa or verified foam response. Same exact source rear/plinth/seat/arm/other-back triangle supports, pressure cloth settings, coordinate frame, 24 frames and one CPU thread. No post-solve squashing, rotation or rescaling; no other owner, native collider or anchor changes. Initial exact BVH overlap gate, same input source, final manifold check and component AABB test. Added actual nearest surface distances per vertex along with oriented nearest-normal dot as diagnostic; this is not an inside/outside proof.

## Actual outcome
| Metric | First trial | Correction |
|---|---:|---:|
| Completed frames | 24 | 24 |
| Script elapsed final frame | 2.296s | 2.001s |
| Evaluated vertices | 1118 | 1118 |
| Nonmanifold edges | 0 | 0 |
| Final volume | .0217222m³ | .0189555m³ |
| p95 displacement | 34.15mm | 37.34mm |
| Maximum displacement | 45.66mm | 45.94mm |
| Initial triangle overlaps | 0 | 0 |
| Final triangle overlaps with any unchanged source support | 0 | 0 |
| Final triangle overlaps with inner foam proxy | 2 | 4 |
| Lateral/vertical/forward component AABB violation | ~1.76/0/10.18mm | 0/0/5.94mm |

Corrected sample rear surface nearest vertex 0.041mm, old seat nearest 3.006mm, proxy nearest vertex 2.968mm. The foam has no vertices within 2mm by nearest test yet BVH finds four triangle pair overlaps: triangle-interior contact cannot be dismissed based on vertex distances. Need explicit triangle-pair intersection/penetration magnitude and a closed-solid interior test; count alone does not establish physical harm. Smaller proxy and rest pattern were not enough, and volume is lower. Test is therefore HOLD, not a better-looking result. No rendering, full-scene integration, native walk/seat/stand/return, or independent visual review performed. 0 credits.

## Reversible checkpoints
- Prior actual archive SHA256 a1432b924ee5277326c9d0c5f658e9ac4f88790818bbbfe5f2e74f40047a7aa7, retained intact.
- New pre-run method archive, 5,284 bytes, SHA256 1273fad502f3fde0529cd8fffb408744403ae98b43a86d90c64482acaebb9f65.
- New script SHA256 139257c4762a0c41456f289c189c3126b2e458bb428c26569cc0593076e39bf3.
- Actual correction archive, 1,459,026 bytes, SHA256 df33789afb4452287f28f85e1b091d8458c97b04aeef86c85e65339dd53b2a6b. Both editable pre/settled Blender scenes, raw exact frame receipts/log, executed script and hash manifest are saved privately. No private archive access identifiers in Git.

Next: inspect exact intersecting triangle pairs and contact depth before changing anything again; check whether BVH overlaps are actual triangle crossing vs conservative candidate pairs, account for mesh curvature/support tessellation. Use segment/triangle intersection and robust closed-solid signed-distance tests, then choose a bounded revised solution that does not further thin the silhouette or shrink owner/collider. No more serial empirical inset tweaks without root-cause evidence. If a proper physically stable final-pose solve remains impractical, preserve the physical trials and evaluate licensed exact-fit donor or a seam-aware supported original authoring model. Require actual camera-based qualitative approval, native controls and strict independent gates. No retries or model edits authorized by this documentation.
