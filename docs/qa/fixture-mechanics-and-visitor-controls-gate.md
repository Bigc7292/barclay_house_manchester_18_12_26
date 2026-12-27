# Reusable fixture mechanics and visitor controls gate

Status: proposed reusable QA contract derived from a verified local private case; not production code or automatic release authority.

## 1. Source intake and assembly provenance

- Record exact authored layout, footprint, geometry, asset and material/license hashes. Distinguish surveyed from provisional marketing geometry. The candidate must retain its original independently recoverable asset and manifest.
- Every moving component has a named action, parent/axis/transform, closed/open poses, and source-supported travel. Every mesh has a clear static/moving ownership relation. Identify individual components, not only the room or furniture owner.
- Explicitly document intentional attachment/contact pairs (hinge/frame, rail/pane, mounts). A generic same-owner exclusion is not a physics certificate. Unspecified intersections, shrinking real-scale furniture, and source footprint breaches are HOLD.
- Preserve all untouched component accessors, materials, image hashes, transforms and source collision envelopes. Validate exact scope and bounds; don't make an inferred as-built claim.

## 2. Continuous mechanical review

- Rigid translations: exact broad-phase time intervals using source AABBs and stated numerical/source clearance padding, such as the generic linear-sweep example. No overlap interval certifies broad-phase separation; a possible overlap requires emitted-mesh narrow-phase inspection, not automatic collision or approval.
- Rotations: source-supported swept arcs and conservative continuous clearance with actual radius; static and moving body/fixture collision envelopes separate. No screenshot-only inference.
- Inspect intentional contacts and physical supports. A component that overlaps an unrelated component in the same assembly, or a handle obscured by another pane, fails even if the runtime's owner-level guard allows it.
- Verify the closed/open exterior visible surface and usable pull. Exact nearest mesh ray must resolve the intended action through its original hierarchy, with competing intervening geometry included; a single mathematical target isn't robust usability. Sample angular and reachable stance margins independently.

## 3. Native interaction, not a synthetic substitute

- First qualify the exact visitor-facing controls with trusted browser input: mode default state, movement precision, keyup/repeat/conflict/lifecycle behavior, original analytic and mesh body clearance, no queued movement or hidden camera state writes.
- Verify all intended source-supported rooms by a physically continuous route, every door/fixture open and close, safe reach, seated/standing states and return to entry. Preserve original movement/body semantics; any new opt-in control must be explicit and reversible.
- Record each input's trusted observation, exact state transition, actual pose and collision status; no reclassification of a failed earlier test. One successful move, static render or orbit doesn't certify full walking or ordinary controls.
- Keep source-only, actual visual, actual partial interaction, full native, photorealistic, hosted owner-review and commercial public gates separate.

## 4. Release and rollback

Use matched actual images and performance on supported hardware; review geometry, materials, lighting, contact, usability and regressions against source. Preserve an independently verified rollback from current production, rights and exact source diff. Scope protected previews without exposing private plans/assets. Do not promote partial or unlicensed drafts as client-ready.

This checklist complements the existing plan-to-3D and photoreal QA stages. A generic source broad-phase helper is in `examples/linear-sweep.mjs`; it is not a mesh collision solver or a substitute for runtime validation.
