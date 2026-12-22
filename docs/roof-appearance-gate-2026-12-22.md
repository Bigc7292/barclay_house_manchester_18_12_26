# Barclay House roof appearance gate: HOLD

Read-only roof-lane conclusion, 22 Dec 2026. Implementation basis `84e62e7`; no appearance, asset, or geometry changes proposed. The local `ROOF_PACK.csv` and earlier roof/parapet audit were consulted. Only this note is committed; no source PDFs, photographs, or model binaries are included.

## Evidence and limits

Relative paths below are in the private local project drawing library, not this repository. The file hashes were verified locally.

| Record | Exact local reference and SHA-256 | What it supports |
| --- | --- | --- |
| 12982/2017 Rev A, 30 Jul 2025 | `DRAWINGS_LIBRARY/02_Architect_James/Roof_Plans/2025-07-30__12982-2017-A__Proposed_5th_floor_roof_plan.pdf` — `d007b03150b0639ea5adb9f3a532e3a48c21b52c80e459402d70d1aed4ac268f` | Architect-supplied Building Regulations issue, 1:50 A0. The full sheet and core detail show the plan perimeter and enclosure outline; the 1:60 arrows and chute/hopper labels describe proposed falls and outlet intent. They do not establish installed weld layout, surface tone, seams, detailing or heights. |
| 12982-05 Rev A, 14 Jan 2026; council 785191 | `DRAWINGS_LIBRARY/03_2026_Council_145018/2026-01-14 - 12982-05-RevA - EXISTING Elevations - source 785191.pdf` — `bf99b996e8dae1eaac9d92c1a6c13a6c6bde2b2e6b49b97b88304f7930f4fa84` | Existing elevation comparison, not a levelled/as-built roof survey. |
| 145018/FO/2026 decision, 23 Apr 2026 | `DRAWINGS_LIBRARY/03_2026_Council_145018/2026-04-23 - 145018-FO-2026 - DECISION Planning Permission - source 145018 decision.pdf` — `1fd13aaec29099a98e8be758a5c9f6705f250deea8ee2fb9c0da34a4b32aec69` | Condition 2 is a release check for named revisions, not evidence of installed roof details. |
| 143096/NMC/2025 phased decision 710551, 15 Jul 2025 | `DRAWINGS_RECOVERED_2026-12-22/2025_143096-NMC-2025/08_Supporting_Documents/2025-07-15 - Phased materials amendment decision 710551.pdf` — `8233e2163549cfc0166476e7235f607dd84b03016f4b98b07ffac0e97d29d9c3` | Phased material approvals; not evidence of installed roof materials. The 2021 D18/19-A and D20/21-B mansard scheme and the 2025 D1–D4 Rev A annotations are historical proposed comparisons, not the current deck finish. |

The archived [Astra handover](ASTRA-HANDOVER.md) cites Enviroply's completed works: **Sikaplan SGK-18 Lead Grey PVC**, welded seams and drainage details; 742 m² is the reported work area, not a measured roof footprint. The contractor page was not reopened or downloaded for this gate. No current contractor image was found in the scoped local evidence to establish seam direction/spacing, outlet placement, weathering, or a calibrated colour target. Do not bake contractor or Google imagery into textures.

## Retain

- Keep the registered perimeter/deck, stepped enclosure plan and coping. The prior c65acbc roof audit identifies `HERO_roof_tower` (node 33), clipped cap (node 102), and `Heritage Zinc edge` mesh 39/p0 plus corrected coping node 110 in those audited outputs. The enclosure's 4.150 m and cap y=19.781 m are inherited model heights, not measured; node numbers refer to that audit, not a new runtime decode.
- At `84e62e7`, `scripts/roof-finish.mjs` already provides an indicative welded lead-grey base-colour pattern; `src/three/exteriorPatina.ts` already has an independent mild roof-only diffuse treatment. The roof is not sheet lead or the proposed zinc mansard.
- Do not change the mesh, UV0, normals, roughness, AO, protected source files, setbacks or heights. Do not treat proposed fall arrows as seam paths or add guessed plant, rails, hoppers/davits, standing water or stains.

## Historical visual cross-check (not current v2, native Maps or fresh QA)

Local archive: `RELEASE_MILESTONE_G13_V3_2026-12-22/independent-viewergate/release-milestone-paired-retry-2026-12-22T14-17-28-341Z/`. These are matched standalone Roof/Noon captures from the earlier G13/Entrance V3 ViewerGate. The historical candidate is `5131c4db7ae809636c67a0b4b021030de3f801b6` (release parent `252c451`), compared with the separately compiled existing ViewerGate baseline without opt-in, not a claim of whole-app binary identity or a render of `84e62e7`/geometry-v2. The source report is the adjacent `../VIEWERGATE-MILESTONE-RELEASE.md`.

- `old-roof-noon.png`: `1244db682d709580e91124cb239ee24bebf300a780121dcdbf58b94cd2b3e18a`.
- `new-roof-noon.png`: `c3bc42e4acebdc1c2fced3b1320ab325e6eb00d4906b50e7b42a0f7bd0f66134`.
- RGB comparison at 1360×850: whole-frame difference bbox `(618,648,665,672)` (right/bottom exclusive), on the visible entrance frontage, not roof. Four non-overlapping membrane/core ROIs (59,630 pixels total) were pixel-identical: `(497,240,820,300)`, `(475,320,552,470)`, `(715,350,848,450)`, and `(575,310,685,450)`. Both show the indicative lead-grey staggered lap pattern, dark enclosure and narrow outline trim. This checks non-regression in that historical pair, not match-to-site accuracy.

## Reopen only with better evidence

Request a dated overhead or oblique photo of the completed deck that shows weld laps and local outlet/discharge details, and if possible an unambiguous diffuse-light membrane close-up. Any physical addition requires the current levelled as-built plan/sections, heights/dimensions, verified plant/edge protection/drainage, and relevant final rooftop material approval if issued. No modelling, browser, spend, push, or deployment in this gate.
