# Barclay House visual fidelity

## The building is the reference, not the lighting

Treat the actual Barclay House, Manchester, as the source of truth in Building and Maps 3D. For this project, use the original, dated façade and canal photos and measured plans where available. Use renders, AI images, and the Google photogrammetry only as context or comparison, never as evidence for colour, carving, or exact geometry.

- Establish the base material under matched daylight before judging a lighting mode. Read the front as pale cream/buff Portland limestone at street level and glazed Burmantofts terracotta/faience above, with separate texture, sheen, and gentle weathering. Keep the actual stone-to-render transitions and canal finish separate; don't apply a uniform charcoal, gold, or white tint across the façade.
- Lighting can change shadows, contrast, reflections and selective window/entrance glow. It must not repaint the masonry or put a night material on the building in a daylight map. A renderer-specific conversion is fine only if it preserves the reference appearance. Leave Google surroundings untouched by building-only changes.
- Match documented features bay by bay. Never invent carvings, openings, dimensions, or construction clutter to fill gaps in the evidence. Mark unverified parts provisional. Do not embed reference imagery in the site without permission.

## Material hierarchy and evidence status

- **Observed:** an identifiable feature directly supported by a real reference photo or dimensioned drawing. Record the elevation, source and date/revision (or "date unverified"). A historic photo establishes the historical appearance only; verify any current-state claim separately. Do not take trim depth or dimensions from a perspective image as a measurement.
- **Inferred:** any reveal depth, bend, opening mechanism, exact coating, concealed construction, stain or other uncertain detail. Label it inferred in modelling notes and review renders; never present it as a locked or surveyed fact. Keep inferred dimensions editable until verified. Don't mirror unobserved detail into a different elevation.

Use this hierarchy in both native Maps 3D and standalone Building:

| Zone | Material/finish and realism rule |
| --- | --- |
| Front and documented stone returns | Lower dressed Portland limestone/ashlar; upper off-white to cream Burmantofts glazed faience. Subtle block and joint tone variation, restrained ceramic sheen, aged edges and locally weathered ledges. No uniformly new, plastic-gloss, or artificially dark finish. Follow the reference-specific termination into side render. |
| Side and rear elevations | Painted/weathered masonry or faience panels where observed; preserve actual material transitions rather than copying the front pattern. Recessed dark-metal industrial/Crittall-style glazing, individual frames and local runoff/sill staining. Window-frame material, coating identity, open vents and recess dimensions are not confirmed by appearance alone. |
| Ground and canal | Where evidenced, dark damp brick/stone plinth, metal railings and scuffed towpath; dark subdued canal water with broken reflections rather than pristine stock-gloss reflections. Preserve these as context when not part of the property mesh. No temporary hoarding, tarpaulins, graffiti, construction materials or invented dimensions. |

The two historic reference photos supplied on 22 December 2026 show the distinct dressed street-facing return versus simpler horizontal side/rear bands, repeated industrial window bays and external zig-zag fire escape. The canal-facing base shows a brick retaining/plinth band, towpath and metal railings. Use these as evidence for visible layout, not proof of present-day finish or hidden geometry. Confirm the current stair and openings against recent photos before changing the model. Record side/rear material approvals separately from the street front.

## Visual release gate

For any visible façade, colour, or lighting change, the PR must show the source photo(s), exact tested view and lighting, and side-by-side current/candidate captures from matching cameras in the affected viewers (Maps 3D and/or Building). Check the real stone/faience and its relationship to the sky, windows, and adjacent buildings in daylight before checking Night as a distinct lighting state. Check Front and Entrance, plus the relevant corner or Canal when affected, and check a narrow screen. Use comparable photos and account for exposure and white balance; a JPEG eyedropper number is not a material specification.

If a candidate loses the building's material identity or the source is too uncertain, keep the last reviewed appearance and do not release the new colour. For a disputed colour or an unmeasured reference, share the comparison for Colin's visual sign-off before promotion. Unit tests and successful downloads do not replace looking at the actual render. Record what was verified and what was not.

## Cold takeover (any model/agent) — read HANDOFF.md first

- Baseline `5086516b472898899956a377ced894e76b39c844`, rollback `e727dfc`.
  Candidate work stays on a candidate branch; never push to `main` without
  Colin's visual confirmation and a gated release (Building + Maps parity,
  live-browser verification of both, one explained approval per milestone).
- PR #12 "Muse coordination inbox — DO NOT MERGE" is coordination only.
  Never merge it; leave untouched unless coordinating.
- Gates locked: Floor/Worktop/Sofa/Lighting Conditional Pass, Bake
  Incomplete, **Overall HOLD**. Critic mandatory with HOLD authority;
  PASS = ≥85/100, zero P0, Colin confirms. Never self-promote.
- Scope: G.13 kitchen + living only, canonical straight-run layout.
  Kirivara candidate is opt-in `?kirivara=1` only; default live model
  must stay unchanged. Preserve Walk/collision/joystick/toggles/loading,
  front stone, entrance granite, exact Smeg-slot cooker, blue sofa.
- Screenshots: locked cameras, controls hidden, full load + 2s
  (network-quiet 8–10s in practice), identical props Morning/Golden.
- Assets: derived textures/Patch blend/QA shots are non-Git local binaries
  (see HANDOFF.md for paths). Verified backup
  `~/workspace/backups/barclay-kirivara-2026-12-24/` (197 files),
  `BACKUP_HASHES.json` SHA-256
  `5e308a367e19b06def3d497ddb92bc039f37ec79602f3b90e88565c9c43739aa`.
  Git LFS 9.01/10 GB at last check (~0.99 GB headroom) — do not push large
  binaries. Raw Fab/Quixel (`fab-raw/`) and secrets never enter Git;
  `.gitignore` must keep excluding them. Repo visibility was PUBLIC at
  last audit vs private expectation — verify before pushing.
- Fab/Poly Haven: CC0 first; Fab free only, licence shown + approval,
  log URL/date/hash/licence in `LICENCES.md`, never commit raw assets.
- Report plainly: what is live/viewable vs still missing, fresh stable
  link + version, no speculative estimates, no PASS from local checks.
