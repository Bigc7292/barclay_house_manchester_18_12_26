# Offline G.13 sewn cushion research pilot — no-go

Date: 25 December 2026 (UAE). Parent checkpoint `7969ff1bb8d75d60ad97caf82e36a1812dde9bb2` is unchanged; independent donor screening and design proposal: [research note at `6f4de54`](https://github.com/Bigc7292/barclay_house_manchester_18_12_26/blob/6f4de54ded3e9d5dfb4c2309bcaf09ac6b2bfb0d/docs/g13-sofa-physical-research-2026-12-25.md). This pilot used only original generic sample geometry and fitted target dimensions. No external or building assets were uploaded to the compute session.

## Executed method

One new Patch.gg medium CPU-only Blender 5.2.0 session ran a source-owned closed top/bottom cloth mesh connected by a three-ring boxing strip, with a modest pressure constraint, internal springs, self-collision, constrained seam stabilization, rigid inset foam-like support and an animated off-center smooth compression pad. Both samples were settled horizontally for this study, including the back cushion. This was not a simulation of actual upholstery materials or deformable foam, nor a rendered room. Frame 36 evaluated meshes were baked to a two-mesh static GLB and a neutral studio preview was rendered in Cycles CPU. The session was stopped after 23.81 active seconds; reported cost **1 credit ($0.01)**. No GPU render or second session was started.

Actual solve completed all 36 frames (4.39 s accumulated before export); full script including GLB export and preview took 7.47 s. No application source or assets were changed. Actual geometry results below are measured in the generic sample's W/H/D coordinates (meters), not surveyed furniture dimensions. Target back is the untilted shell thickness; its final installed rotated bound would differ.

| Sample | Fitted study target W/H/D | Evaluated W/H/D | Vertices / triangles | Displacement from initial (p95 / max) |
|---|---|---|---|---|
| Seat | .683071 / .183400 / .568528 | .713803 / .214638 / .596929 | 1,766 / 3,528 | .056482 / .066999 m |
| Back | .674939 / .133800 / .377000 | .712477 / .149078 / .428725 | 1,370 / 2,736 | .032526 / .045197 m |

The measured deformation shows the solver affected geometry; it is **not** a visual quality score. The exported rest frame was not validated for temporal convergence, manifold quality after collision, or in-room contact. Measured shell dimensions exceeded the target by 29–38 mm in width, 15–31 mm in height and 28–52 mm in depth. The previous 1 mm envelope acceptance cannot pass. The actual neutral Cycles render had more natural corner seam folds, but the dominant shape still looked like thin rectangular boxed upholstery and the back cushion was not convincing. No stretching/crushing to force fit, no integration and no further paid run.

Generated artifacts privately retained: static GLB 162,092 bytes (SHA-256 `a2e386a679fa13adbcb95ed63d88b5c7581b8b1cb3eca42820ba14a044d5688c`), Blender scene, 640x420 PNG and numeric report. No raw pilot artifacts are included in the repository.

## Final donor lookup

A bounded exact lookup in [Ai2 Objaverse's public object-path map](https://huggingface.co/datasets/allenai/objaverse/blob/main/object-paths.json.gz) found no entries for these three author pages: [Modern Minimalist Fabric Sofa, Sempay_3D](https://sketchfab.com/3d-models/modern-minimalist-fabric-sofa-be39bf64cf4c4a02b55a0ef1d40e1fbb), [Modern Fabric Sofa, Renend Studio](https://sketchfab.com/3d-models/modern-fabric-sofa-low-poly-game-ready-5a1ccfe43ffd4f1883abe4dca7d2b3bb), and [Modern Sofa, dylanheyes](https://sketchfab.com/3d-models/modern-sofa-9f4c6795a65541f8802bc5f3b3926279). Their source pages describe CC Attribution models but authorized archived files were not available in the checked archive. No sign-in gate bypass and no download. The older candidate sofas and handcrafted CC0 Shapespark scatter candidate remain documented in the first research note.

## Decision and next bounded option

**NO-GO** on the generic seat/back sample. The existing G.13 sofa remains the rollback, including exact seat collision/TV state, base and arms. If a future request authorizes another physical experiment, first rebuild the rest panels/pressure volume below the exact target envelope, use more natural free side-puckering and lower seam stabilization, and leave shallow localized compression at rest. Measure residual motion, contact and all envelope extents before any browser integration. The practical goal is visually separate upholstered seat and back cushions with convincing flexible seam pressure rather than another smooth inflated rounded shape. The genuine Shapespark CC0 scatter mesh is a credible bounded candidate but changing scatter alone would not meet the user-marked seat/back request. Preserve existing metric linen tiling and material responsiveness, compare same-camera actual render, then require owner approval. No claims of production readiness, further unit work or exterior changes.

Source mechanisms: [Blender cloth introductory guide](https://docs.blender.org/manual/en/4.4/physics/cloth/introduction.html), [sewing/shape](https://docs.blender.org/manual/en/4.4/physics/cloth/settings/shape.html), [collision](https://docs.blender.org/manual/en/4.4/physics/cloth/settings/collisions.html), [5.2 cloth API](https://docs.blender.org/api/5.2/bpy.types.ClothSettings.html).

