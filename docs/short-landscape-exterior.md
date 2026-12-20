# Short-landscape exterior controls

Baseline: production `41c8b15d022a93c5fb5f725d41763a753445c52a`. At 667 × 375 the standard exterior controls were absolutely positioned over the canvas. They fit within the window, but covered the building and canal, particularly with the optional water study open.

- **Fix:** On landscape displays at or below 480 CSS px high, the Building view uses a two-row layout with the canvas above a dock in normal document flow. The view resizes to the actual canvas area. Decorative heading and orbit instructions are hidden, the provisional-roof note stays visible, and the dock can wrap.
- **Preserved:** All existing actions and the illustrative water status; desktop, portrait, guided tour, normal Canal camera, default-off water, and static fallback. Google Maps, the shared GLB, interiors and basement were not changed.
- **Rollback:** Revert this commit; the previous production release is `41c8b15`. No force-push is required.

## Verification

The first browser test exposed the old utility's `translate: -50%` still applying after the compact dock entered normal flow. Centering now belongs to the stylesheet and is explicitly removed in the compact case. The compact water status is shortened to “Illustrative”, allowing a single dock row at 667 × 375 and a wrap when needed.

Type-check, 33 tests and build passed. On the built app in Chromium software WebGL: at 667 × 375 and 568 × 320, all eight controls fit and the canvas ends exactly where the dock starts. The first canvas is 203 px tall; the second is 186 px tall. At 390 × 844 portrait and 1160 × 770 desktop, existing overlay layouts stayed active, with static mobile water and reflective desktop water respectively. Opting out cleared the URL flag; no page or shader errors. Emulated viewport checks, not physical-device performance measurements.
