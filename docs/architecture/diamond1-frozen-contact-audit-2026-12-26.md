# Diamond 1: exact frozen geometry contact audit (review only)
**HOLD both variants.** This extends the [bounded corrective trial](diamond1-upright-back-correction-2026-12-25.md), exact predecessor e74025da28c446b4b43b1b76d21e0a42e9e7a5fa; backup `backup/pre-frozen-contact-audit-e74025d-2026-12-26`. The existing first and corrected final-pose frozen meshes were read byte exact. No new cloth simulation, no geometry changes, no visual render, no expense, no public deployment.

## Test method
One CPU thread, Blender 4.3.2, original frozen baked mesh and its original internal proxy only. No dependency-graph evaluation/cloth solve. Both mesh datablocks independently tessellated by Blender loop triangles. BVH broad/narrow triangle candidate pairs, explicit double-precision segment-triangle tests on the three edges of each candidate triangle in both directions, including numerical threshold and explicit coplanar-ambiguity reporting. For crossing triangle pairs, 91 barycentric samples on each triangle estimate demonstrated lower-bound penetration depth. Closed-solid winding angle used to classify sampled points and all 1,118 vertices in each direction, then nearest triangle distance signed by winding classification. Positive shell-to-foam means outside; negative foam-to-cover means properly contained. Sampling cannot certify continuous maxima and any coplanar unresolved case is a HOLD. Exact source adjacent geometry gate and original envelope checks carried over, not rerun. No owner anchor or collider modifications.

## Actual comparative evidence
| Observation | First frozen sample | Corrected frozen sample |
|---|---:|---:|
| Previous polygon-BVH reported internal contacts | 2 | 4 |
| Audited triangulated BVH pairs | 0 | 6 |
| True nonzero crossing segments | 0 | 6 |
| Crossing segment lengths | none | 2.68–7.63mm |
| Coplanar ambiguity | 0 | 0 |
| Shell vertices outside foam | 1,118 / 1,118 | 1,118 / 1,118 |
| Nearest shell vertex distance to foam | 2.941mm | 2.998mm |
| Foam vertices inside cover | 1,118 / 1,118 | 1,118 / 1,118 |
| Closest contained foam vertex distance | 2.236mm | 2.113mm |
| Demonstrated shell triangle surface inside foam | none in enumerated pairs | 1.938mm |
| Demonstrated foam triangle surface outside cover | none in enumerated pairs | 1.332mm |

The corrected contacts are actual noncoplanar triangle crossings clustered within a small seam region, not epsilon-scale noise. All vertices individually classify correctly, proving vertex-only containment is insufficient. The original polygon-based overlap reports are not confirmed by the actual triangulated surface check; original is a better internal-contact baseline. Neither variant accepted: first retains the local component envelope overrun of ~1.76mm lateral and 10.18mm forward; correction removed lateral/vertical overrun but still exceeded front bound 5.94mm and introduced true crossings. Entire old sofa owner remains untouched, native interaction unverified. No quality score.

Execution elapsed 4.25734 seconds for both frozen geometry audits. One thread, no render, no new simulation.

## Reusable acceptance gate / next physical authoring correction
- Use exact final emitted triangles, mesh topology and winding checks plus explicit edge/triangle contact classification, not polygon overlap counts or vertices alone. Sample triangle interiors to demonstrate penetration; any true intersection or numerical ambiguity remains HOLD. For acceptance, additionally check geometric self-intersection and exact component/owner envelope, actual support contact and preserved native collider/interaction.
- Retain first installed-orientation solution as the contact baseline. Rather than repeat global fabric/foam shrinking, use physically sewn seam restraint/tension in the final pose to control the front and lateral limits while preserving visual thickness. Do not post-clip or rescale a solved mesh.
- If the corrected rest pattern were used instead, only a localized smoothly recessed inner support near the measured seam would address the proven crossing. The demonstrated 1.94mm penetration and existing 1.5mm collision allowance support a **trial hypothesis** of ~4mm local recess with a soft taper; this is not a guaranteed correction, exact measurement of foam compression, or acceptance. The original-contact baseline is preferable to another global inset. No simulation authorized in this checkpoint.
- Review actual emitted triangle contacts, full multi-angle visual material response, source fit and native seat/stand/return before any release. Strict independent visual and source rights gate remains unchanged.

## Recovery
Private archives identified by checksum only; no private geometry, source photos, identifiers or access links in Git:
- First actual frozen archive a1432b924ee5277326c9d0c5f658e9ac4f88790818bbbfe5f2e74f40047a7aa7.
- Corrected actual frozen archive df33789afb4452287f28f85e1b091d8458c97b04aeef86c85e65339dd53b2a6b.
- Audit pre-run archive 3,701 bytes SHA256 534c2825ce9db515c51278ededd8e5f22d1b163a999f9ce7567e94397a2f8d2f.
- Actual numerical evidence archive 8,787 bytes SHA256 a7976e15c3c7d12aae80a698209ef1a18ee1e17d4929c8ba6e56fadfab470562: script, manifest, exact raw pair/sample receipts and execution logs. Exact original and corrected editable Blender archives retained separately.
