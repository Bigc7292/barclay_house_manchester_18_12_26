# Diamond 1 seam restraint actual sample: reject current configuration (review only)

**GEOMETRY HOLD / REJECT current configuration.** Exact [dry candidate](diamond1-seam-restraint-preflight-2026-12-26.md) at 3da74ea34140e32c2f1ef6fe61988eed0ba09de4, immutable backup `backup/pre-seam-actual-3da74ea-2026-12-26`. One bounded actual sample authorized, original preflight verified byte-for-byte, one CPU thread, 24 sequential frames, no rendering, no paid compute, no runtime or model release. No rerun. Source component bounds stay strict.

## Actual measurements

| Gate | Evidence |
|---|---|
| Exact candidate SHA-256 | c441708fbefb25f4dd76e0351fa91ef54c9981ab5c351ca9190bfa35494b290b |
| 24 actual sequential frames | Exit 0; solve loop 1.737 s; entire audit 11.907 s; all frame vertex arrays hashed separately |
| Source rest/foam/7 supports | All original mesh fingerprints unchanged; no altered collision owner or body |
| Actual baked topology | 1,118 vertices, 1,116 faces; same ordered topology; zero nonmanifold edges; no post-bake clip, translation or scale |
| Foam volume | 0.0134157222671 m³, exact previous value |
| Settled shell volume | 0.0221907429440 m³ by BMesh, about 2.16% above original settled 0.0217221726562 m³ |
| Shell/foam contacts | 0 triangulated pairs/crossing segments; all 1,118 shell vertices outside; all 1,118 foam vertices inside cover |
| Minimum actual shell/foam surface separation | 2.249 mm (global triangle vertex-face and edge-edge minimum; nearest-vertex upper bound 2.336 mm; BVH tolerance 1e-7 m); not vertex-only |
| Nonadjacent shell self-intersection candidates | 0 |
| Seven neighbour supports | 0 triangulated pair candidates and positive triangle surface separation: minimum seat 2.574 mm, rear frame 2.940 mm. All support vertices outside closed cover. Original support mesh datablocks are open topology; do not claim their enclosing solid signed distance. |
| Local exact component envelope | **FAIL**, forward overrun 19.447 mm (first original sample 10.183 mm), lateral 0.808 mm (first 1.762 mm), vertical 0. Strict original limit unchanged. |
| Max / p95 displacement vs exact rest | 43.708 / 35.296 mm |

The internal contact and topology result is good; the silhouette limit is not. The selected dry seam/hem settings have been disproved as a fit improvement. Do not promote this geometry or silently relax the component envelope. Hypothetical attachment is not as-built evidence, visual quality is untested and no independent realism score is warranted.

## Frozen strain and response diagnosis (read-only; no additional cloth solve)

Exact first and new frozen results were compared by ordered vertex index using the preserved 24-frame raw arrays. The 21 partially restrained lower-front hem vertices changed median downward movement from 5.567 mm to 4.574 mm and median forward movement from −4.450 mm (rearward original) to +0.324 mm (new). For these vertices p95 total motion fell from 13.952 to 10.674 mm; this is a real partial restraint, not a static rigid pin. But number of vertices beyond the front bound rose **40 to 99**, with max deviation moving from prior lower-front interior to another unweighted interior vertex (row 6); violations expanded through row 10. That worst point was not pin-weighted or seam-weighted. This is consistent with redistribution of fullness into the free face, not direct displacement of a held pin. The experiment coupled hem restraint and seam stiffness; it does not isolate either as the sole cause.

On 465 exact edges in the front lower patch, settled actual median edge strain relative to its original rest was −0.016% prior and −0.024% new, p95 tensile strain +0.264% prior and +0.219% new. Large bending/shape changes occurred with little typical edge extension; simply increasing tensile stiffness or stronger anchoring is not justified.

## Distinct next design hypothesis: tailor panel ease, not more pin force

Retain the zero-contact original upright baseline, no new hem attachment assumption. Only if a distinct dry pattern design can meet exact source envelope and contact gates, consider a localized dart/differential **rest pattern** seam-ease correction in lower front patch, with original foam/support unchanged and gradual blend to untouched upper/side fabric. This addresses surplus arc length vs the constrained silhouette rather than global shrink or post-bake clipping.

Evidence for a measured design starting point: the exact foam front remains 16.717 mm behind the component's permitted limiting plane. In a numeric *what-if* metric only, not a saved mesh or solver input, constrain original settled array's exceeded front coordinate to the allowed plane and measure row/column arc difference. Row 2 previous settled arc 611.970 mm loses 8.056 mm (~1.32%); row 3 loses 7.325 mm (~1.20%); largest measured column arc difference 7.979 mm. This bounds a small region where differential ease might be drafted; it does not prescribe calibrated fabric contraction, authorize clipping an actual model, or guarantee a simulation result. Do not import the projected array as geometry. Any future authoring must explicitly derive seam/strip rest lengths and verify closed-solid contact/triangulated clearance before the one bounded run. If no genuinely plausible pattern or fitting proof can be constructed, retain baseline HOLD and stop repeating trials. Original source component and all neighbouring source geometry remain untouched.

Final visual/material review and native seat/stand and walk interaction gates remain separate, mandatory and unverified. No release.

## Durable recovery

Private archives were verified member-by-member then materialized into a fresh recovery directory and compared byte-for-byte. No private geometry, source coordinates, identifiers or access links in this review document.

- Dry candidate archive SHA-256 da4539797531e09ece05313791744088965ea16cbc486f7d6fd31618b647c4a0, 1,820,516 B. Prior original remains retained separately.
- Run pretest archive SHA-256 9e460a90f5a19d728edcf4100a29ed8b97ec04050911e14f5975dbf4afbc75e8, 2,029,529 B: exact candidate, original checkpoint, solver and dry proof.
- Completed actual archive SHA-256 3ef60a7bc55799ea2dbe0cc0e071a36b375e12580f98d04c29cdc5560b3c48f1, 3,428,329 B / 30 members: every actual frame, exact raw result, blend, numerical solver/triangle audit, pretest, log and manifest. Actual blend SHA-256 cb2d06ed75d4307645efd553ecc0f3db710282ce69d5e71a63af80903d2a855d; actual receipt SHA-256 45ab606c69cefba9bc4fddd08e6fe16d8b7a20e39443c2ef416a4626838b66f9.
- Frozen strain archive SHA-256 397294dab9fbdb80754c0cb9bafb4edbe537a37eb47893895b47cbdcdd711b0c, 4,545 B; read-only source arithmetic, exact numbers and log. Static receipt SHA-256 c4be0704a984cec7584a1f2ea6b4c22da624851aa4411653af499e603fcc5a93.
- Roll back to original archived source and immutable prior commit. Never overwrite or delete original. No production changes; one actual candidate test ended on HOLD.
