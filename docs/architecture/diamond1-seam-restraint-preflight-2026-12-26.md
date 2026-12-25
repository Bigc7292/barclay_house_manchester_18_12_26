# Diamond 1 installed back cushion: dry seam-restraint preflight (review only)

**DRY READY / ACTUAL HOLD.** Extends the exact [frozen contact audit](diamond1-frozen-contact-audit-2026-12-26.md) at 741326151bb5898a0e2bd360625b88fded9ca43a; immutable predecessor backup `backup/pre-seam-restraint-7413261-2026-12-26`. The original upright cloth solution remains the contact baseline; the original fitted rest and frozen sample were recovered by checksum. No model/runtime/source edit, scene rollout, cloth simulation, rendering, expense, or public deployment.

## Why this method

The first frozen sample had zero true triangulated foam crossings but exceeded its own source component envelope by 10.18 mm forward and 1.76 mm lateral. Its corrected global rest-inset variant reduced front overrun to 5.94 mm but introduced six actual triangle crossings and sampled penetration of at least 1.938 mm. Do not repeat broad shrink/inset or post-bake clipping. Instead test the original rest cover with a sewn perimeter tensile reinforcement and compliant installed lower-front hem restraint; unchanged foam and all support shapes. The attachment is **a physical authoring hypothesis** for a concealed seam coupling, not evidence of the real sofa's hidden construction. The original cloth topology already connects the sewn faces. No extra visible geometry or existing source fixture is asserted.

The [Blender 4.3 cloth property weights documentation](https://docs.blender.org/manual/en/4.3/physics/cloth/settings/property_weights.html) supports per-vertex structural stiffness and maximum tension/compression, and the [pinning examples](https://docs.blender.org/manual/en/4.3/physics/cloth/examples.html) describe pin groups. Here the exact 25-by-19 front/back panel adjacency and two 84-vertex gusset rings are asserted from the authored original mesh before selection. No geometry-wide rest coordinate edit.

- Lower-front seam only: compute nearest distance d of each seam vertex to the exact original static seat surface, not its bounding box. Weight = 0.65 * smoothstep(clamp((0.015 - d)/(0.015 - 0.010), 0, 1)), metres. Nonzero 21 vertices, actual distances 9.442–12.574 mm; nearby rounded corners remain free. No full weight 1.0 vertex or central-face attachment. Static target is original installed rest; the modest coupling range and weights are a first experimental authoring parameter, not a measured upholstery material.
- Reinforcement uses 168 panel perimeter vertices (1.0), 152 immediately adjacent panel vertices (0.25) and 168 gusset vertices (0.35), leaving central faces unweighted. Group structural tension maximum 24 to 36 (moderate 50% first-pass increase), compression unchanged at 15. Pin stiffness remains 1.0. No pressure, mass, damping, internal-spring, contact distances, gravity, solver settings, shrink group, UV, shape or rotation changes.
- Exact original source component envelope is the hard local limit, stricter than its broader sofa owner. Model owner and runtime collision envelopes are never edited.

## Actual dry evidence (Blender 4.3.2; one thread)

| Observation | Result |
|---|---|
| Original pre-solve restored SHA-256 | db1d88a11444915d35ff4642e940317b27497c420c33485f4a509ea41ed9cb03 |
| Original frozen sample SHA-256 | e5a6fa94ffbdc10671eb07e1561c4e3022a46361607d074d6f1c301e8bdee7b7 |
| Rest cover manifold / solid volume | 1,118 vertices, 1,116 faces, zero nonmanifold edges; 0.0231017994723 m³ |
| Original foam solid volume | 0.0134157222671 m³, untouched |
| Rest triangulated shell/foam candidates | 0 |
| Rest shell/support triangulated candidates | 0 against all seven exact supports |
| Nonadjacent shell self-candidates | 0 |
| Shell vertices outside closed foam | 1,118 / 1,118; minimum positive distance 12.1217 mm |
| Foam vertices inside closed cover | 1,118 / 1,118; greatest signed distance −12.0608 mm |
| Actual rest inside original component bounds | PASS |
| Mesh/UV + vertex and polygon identity + transforms, all 9 mesh objects | byte-exact per mesh fingerprint before, after, and save/reload |
| Actual setting changes | pin group, structural stiffness group, max tension only |
| Persisted group counts/weights and all other measured settings | exact save/reload parity; frame 1; cloth not baked |
| Actual dry run elapsed | 2.135 s; no dependency-graph solve/frame advance/render |

This is a configuration proof, not a claim that the simulated cushion will fit. No render sample or independent realism score. The signed vertex checks augment rather than replace triangle crossings; frozen corrected audit demonstrated how vertex-only containment can conceal real penetration.

## Next exclusive bounded test, not run

Only after an allocated compute slot and exact recovery, run the single original-pose 24-frame sample with the candidate modifier settings and same static supports. Save each incremental numerical receipt and retain baseline, raw candidate and solved sample; no transform/clip/re-scale after simulation.

Gate on finite coordinates and unchanged ordered topology, manifold volume, zero actual nonadjacent self crossings; exact source component envelope (1e-7 m numerical tolerance), no altered model/owner/body dimensions; original foam fingerprint and solid volume unchanged. Check actual triangulated BVH candidates and exact noncoplanar triangle/edge segments; inspect suspect triangle interiors, classify both directions by closed-solid winding + nearest signed distance, treat coplanar ambiguity as HOLD. No shell interior inside foam, foam outside cover or support penetration. Retain original rest; compare new shell volume to prior settled 0.0217221726562 m³, hold if >5% lower (conservative experimental no-shrink gate, not material measurement). Validate fitted softness of unweighted upholstery face, naturally restrained seam/crease, actual photographic comparison and strict independent reviewer score, and native seat/stand/route interaction. If constraint worsens contact or silhouette, reject rather than clamp or rescale. No new physical source assertion.

## Recoverability

Both private archives were checksum-verified member by member and materialized into a fresh directory, byte-exact compared. No private geometry, source coordinates, identifiers or access links in Git.

- Before dry work, 1,456,646 B archive SHA-256 326008dd9db6192658b6494c87c2879f89da3c6b86d66086a852114ea92a4ccc (exact rest/frozen originals, prior receipt, preflight script).
- Actual dry review archive 1,820,516 B, 9 members, SHA-256 da4539797531e09ece05313791744088965ea16cbc486f7d6fd31618b647c4a0 (exact originals, frozen audit, candidate blend, script, log, manifest, receipt).
- Independent candidate dry blend SHA-256 c441708fbefb25f4dd76e0351fa91ef54c9981ab5c351ca9190bfa35494b290b; actual dry receipt SHA-256 6e1e49d1e773cf88824537df81058b3edba2ff248d3225579d0725803d81037f.
- Restore exact predecessor branch and original blend; do not overwrite originals. Delete nothing. No production release authorized.
