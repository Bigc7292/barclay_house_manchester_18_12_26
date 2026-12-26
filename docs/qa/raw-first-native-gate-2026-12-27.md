# Raw-first native browser verification

Keep source geometry and frame rendering separate. A transparent, double-sided material can produce two draw passes for one glTF primitive. Verify the active scene graph and pinned renderer implementation; calculate exact expected draw totals at the fitted pose, without applying those totals to arbitrary zoomed or orbited views.

## Reusable test order
1. Independently restore the exact source and pinned browser/runtime from a verified checkpoint. Verify model bytes, renderer assets, host scope and local request allowlist.
2. Load in a fresh browser. At the earliest completed render (or failed scene status), persist the camera/target/projection and unmodified canvas capture; write its byte hash before subsequent assertions. If the canvas is absent, preserve an observed failure screenshot.
3. Check decoded capture bounds, meaningful non-background occupancy and multiple colours; verify native model identities, exact active image dimensions, and the source-derived fitted draw counts. Separately preserve console, network and CSP evidence.
4. Use trusted controls to toggle only the reversible ceiling, orbit, zoom, and reset. Save every raw capture before its checks. At a matching fitted pose, assert the exact expected mesh identities, transform, draw totals and decoded RGBA restoration. For changed poses validate visual differences and geometry ownership, not fixed global triangle counts.
5. A human must still inspect the actual rendering for meaningful furniture visibility. A passing static orbit is not evidence of walking, fixture operation, photorealism or hosted performance.
6. Archive the exact source, driver, receipts and raw evidence. Independently restore and verify all member hashes before promotion. Stop on a real failure rather than loosening a gate.

## Current qualification
This is a source-only verification-method correction. Two partial-view QA drivers were syntax-checked and their unchanged viewer/model sources passed 19 and 18 CPU tests respectively. Their native visual results remain pending. No production or preview deployment was changed. Previous archive and failed evidence are retained.
