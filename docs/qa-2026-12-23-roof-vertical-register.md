# Roof vertical registration — independent historical section check

**Task:** RESTART-2026-12-23-001 / exterior evidence, Roof lane. **HOLD current roof height.** This is a read-only measurement/geometry proof and an actionable historical comparison; no model, app, runtime or deployment files changed. Exact production base `e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7`, tree `ac96e3db7da0bba2f5db065640d10e073a670e0d` (same tree as reviewed 1944866d). Prior 2017-A horizontal-enclosure plan registration remains valid within drawing reading tolerance; this check is about previously unverified **vertical enclosure geometry**.

## Source hierarchy

- Architect 12982-D08 Rev A, Existing Detail Section, dated 06 February 2021, planning issue at 1:50 (A1), Council archive document 2qg72n2evondpf1d; SHA256 `0c96c7bf7173f62fefcc5828148a666ccea6af0b10b2b6e8fa9397aa1dcf73ca`. Shows old lift-shaft and stair/riser tops at different heights. Section's left edge crops part of lift core, but roof-top line is present.
- Architect 12982-D09 Rev A, Existing Detail Section, dated 04 March 2021, building regulations issue at 1:50 (A0), archive document t7lbexg80eusltan; SHA256 `dce4480298648f5a364456be8a5f6463dde5595f2e85b96e30b70b101e45b3e2`. Complete section confirms two-height configuration. Historical existing, **not 2026 as-built**.
- Architect 12982-M18 Rev A, Proposed Cross Section, dated 05 October 2020, 1:250 (A3), archive nbvfw7hyszfy1rqt; SHA256 `bc75e5f711c8f4644a0326a46d31eef9dedc30110608f20e04d711d320ea63f2`. Existing floor-to-floor labels used as cross-check; proposed whole 5th/6th-floor extension is a distinct unverified scheme, not authority to build it.
- Architect 12982/2017 Rev A, proposed 5th floor / roof plan 30 July 2025, building regulations issue, SHA256 `d007b03150b0639ea5adb9f3a532e3a48c21b52c80e459402d70d1aed4ac268f`. Recent plan shows proposed roof footprint/notch, future lift/doors/vents, F5 level reference, 1:60 falls and roof-edge protection to specialist designs. No elevation heights for the two roof tops and not installation evidence. Older D08/D09 locator inset shows a simpler rectangular roof enclosure, not proof that historical split location maps directly to the newer notch.

No source PDF, derived raster or reference photograph distributed; local archive index gives exact provenance. This section comparison excludes basement as directed.

## Existing floor-level cross-check

Model native V3 exact bytes 22,511,836 SHA256 `6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03`. Read float POSITION accessors, actual vertex Y (vertical native metres), verify parent Y-safe transforms and registered slabs 98–100.
| From → to | M18-A printed separation | Exact V3 |
|---|---:|---:|
| GF → 1st | 3.663m | 2.100→5.763m |
| 1st → 2nd | 3.925m | 5.763→9.688m |
| 2nd → 3rd | 3.290m | 9.688→12.978m |
| 3rd → 4th | 3.323m | 12.978→16.301m |
| 4th → EX roof | 3.480m | 16.301→19.781m |

All 5 gaps agree within 0.00001m of the printed drawing values. **This is model/drawing agreement**, not survey accuracy. No change to historic floor levels justified.

## Two-height roof mismatch (historical vs model)

Render D08-A and D09-A each at 1700px width, using their same-page metric bars (not titleblock paper scale). Manual pixel picks, y down: D08 scale x58–201 for 2.5m, deck y699, high y436, low y536; D09 x57–260 for 5m, EX ROOF LEVEL y882, high y696, low y767. Formula `(deckY-featureY)*scaleMetres/(scaleX1-scaleX0)`. To show only line-selection sensitivity, bracket ±2px per picked line and scale endpoint (not total source, perspective or CAD uncertainty). Historical roof heights are **graphical reads, not stated dimensions**.

| Feature | D08-A graphic | D09-A graphic | V3 |
|---|---:|---:|---:|
| Higher lift roof above existing roof deck | 4.598m (4.405–4.802) | 4.581m (4.396–4.774) | 4.150m |
| Lower stair/riser roof above existing roof deck | 2.850m (2.704–3.004) | 2.833m (2.681–2.990) | 4.150m |

Both graphic sections agree to ~0.017m for each height and show a 1.75m split. The native node 33 `HERO_roof_tower` POSITION vertices occur **only** at Y=19.781 and Y=23.931; actual indexed horizontal triangles yield 48.097498m² projected surface area at each elevation, no intermediate horizontal roof tier. This proves a single 4.150m flat-top proxy (not merely a bounding-box assumption). Relative to the old drawing graphic model is ~0.43–0.45m below the high top and ~1.30–1.32m above the low top. These mismatch intervals do not establish present-day dimensions, nor does a photograph of the finished membrane identify shaft partition. The historical roof also shows roof-edge steps; compare them separately. Node141 top Y19.956 is only the reviewed coping **trim**, do not conflate it with historic total parapet height.

## Safe next action

Keep exact correct production V3, accepted plan outline, height marked provisional, coping and Google masks unchanged. Do not split the footprint by arbitrary percentage, assign an old shaft ceiling to the 2025 plan automatically, add the 2020 proposed penthouse, or flatten a nearby object. Obtain one current calibrated section/architect's issued elevation across the lift/stair enclosure tied to 2017-A grid and datum (or dated unobstructed oblique photo showing both height break and footprint notch plus one measured vertical datum). Then match the registered shaft split, derive a separate reversible roof-only overlay or replacement using that evidence, maintain all other triangles/channels and verify paired native/Building daylight/roof views. No new asset is justified solely by the historic source; no browser/GPU run.

## Reproduce / integrity

From review worktree invoke `python scripts/audit-roof-vertical-register.py --legacy-public <existing-reviewed-public-folder>`. The exact main checkout does not track two historical hybrid files; the fallback explicitly reads the intact archived local files without copying or writing them. Pure Python stdlib reads indexed GLB triangles and checks all five original source hashes. Run returned success and all hashes matched. Companion JSON can be regenerated from script output. All production and geometry assets unchanged, no visual performance claim or current as-built claim.
