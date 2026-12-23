# Entrance controls — narrow release gate, 23 Dec 2026

Colin's authorized project lead instructed the standalone Entrance tilt, close-up, pan and touch fix with gated deployment in coordination PR #12, comment 8002268520. Colin's standing instruction authorizes Muse project tasks; current direct instruction at 21:23 UAE is to keep improving quality. Scope is only standalone verified canonical Entrance camera controls. No asset, facade, Maps, interior, Walk, or pending west/oriel changes.

## Exact recovery checkpoints
- Previous main a4b346ef4ed170110f1c0c6899234bd46a904f6a; Vercel dpl_38XEJRkfsg2z8yZvUXM6ttBC2LPm READY and serving exact public alias before release.
- Tested default-on runtime 7049511be450afe728ff853fde4e2fc695145f20, preserved on review branch; documentation-only child 99bd50100d0be0beae478275692bd7464a3adcab.
- Source diff from previous main exactly four files: standalone Exterior integration, helper, tests, aggregate QA doc. No assets or credentials changed.
- Restore original Entrance behavior immediately using `?space=building&preset=entrance&entranceOrbit=0`; original deployment retained for full rollback. Use reviewed Git revert if needed, never force/reset/delete.

## Actual independent release gate
89/89 full tests, TypeScript, canonical geometry verification, Vite build, 17/17 protected source/dist asset pairs. 79 actual hardware browser screenshots, independently verified all recorded SHA, zero application errors. Default and explicit opt-in match camera and close/tilt/pan screenshots on desktop and portrait mobile emulation. Reverse zoom/pinch and landscape Night tested. All 16 desktop/portrait Noon/Night non-Entrance preset pan pairs pixel-identical before/after; pose delta at most floating precision. Repeated Entrance reset exact. Rollback, malformed, duplicate and canonicalOriginal flags retain old control behavior. Minimum source geometric bound z18.75m beyond all known vertices z17.3345; min eye y0.65m, actual close/tilt z≥19.429m; no wall/floor penetration. Natural extreme zoom crop is not geometric clipping. No native Maps requests or broader QA claims. Physical phone/cellular and deliberately forced asset-load failure not tested; source guards fail closed. Scoped independent GO, not overall release signoff.

Fast-forward only from verified previous main, retain previous production deployment. Verify Vercel alias and actual live Entrance after build before final completion. No pending native model activation or west window release included.
