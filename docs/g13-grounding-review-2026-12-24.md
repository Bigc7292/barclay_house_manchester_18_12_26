# G.13 grounding review — e727dfc0 (interior only)

Baseline: `e727dfc0e8ca35cb963ab3d84c31d543e690a9c1`; no exterior changes, asset files, UVs, material modifications, lighting changes or invented architectural dimensions. Ground datum −0.700 m; use exact source receiver geometry. All positions below are model coordinates, not surveyed as-built dimensions.

| Item | Stable e727 geometric evidence | Candidate action/result |
|---|---|---|
| Coffee table | Donor minY −0.700, existing rendered rug top −0.685 (15 mm penetration, not a proven float) | Both donor and procedural fallback are snapped up 15 mm to actual ray-hit rug surface; loaded decor rises with parent. Nine conservative whole-footprint ray checks require a complete flat receiver. |
| Lounge plant | Primary Poly Haven pot visible base +12.548 mm above floor; concealed pebble geometry extends to anchor | Named visible pot base ray-grounded, entire donor descends 12.548 mm; actual ceramic minY −0.700. Unknown alternate asset remains untouched. |
| Range cooker | Precise model minY −0.700; bottom child `Gas_Range_Cooker_5` grounded despite chassis higher | No Y/scale change. Exact local bay X extent 0.662138..1.257138, 2.138/2.862 mm side clearance. |
| Washer | Donor 567.776 mm wide / 799.023 mm high / 620 mm deep. Actual aperture X clearance 16.266/15.958 mm. | Restore already specified 850 mm catalogue height vertically only (factor 1.06380). Original X/Z shape/placement, floor contact retained. Existing worktop underside 860 mm, 10 mm remaining clearance. |
| Integrated dishwasher | Donor 554.752 mm wide / 732.319 mm high / 580 mm deep. Actual aperture X clearance 22.307/22.942 mm. | Restore already specified 820 mm catalogue height vertically only (factor 1.11973). Original X/Z and floor retained, 40 mm clearance to underside. Named primary donor only. No wine-cooler asset/placement appears in stable source; do not relabel or invent. |
| Fridge | Donor minY −0.700; footer `Fridge_Freezer_4` physically contacts floor | No adjustment. |
| Cabinet/plinth | Existing cabinet centreline local plinth spans X −1.290..−0.590, local Y −0.000000000745..0.100, Z −0.290..0.250. Physically grounded. | No invented panels or geometry. Existing 20 mm between appliance bays is source aperture space, not evidence of a particular real panel. |

No fake contact-shadow strip: existing shadow-casting meshes and material/lighting preserved. `fitG13UndercounterHeight` is bounded by existing catalogue height, measured primary donor, actual worktop underside and max 15% vertical adjustment; rejects malformed, excessive and over-height candidates. This is a catalogue-fit correction, not claim of measured appliance brand/dimensions.

## Repeatable verification

- `node --import tsx scripts/audit-g13-donor-bounds.mts` parses six actual donor POSITION buffers/TRS using GLTFLoader, reproduces stable normalization; strips texture/material references solely for CPU geometry proof (no asset changes).
- `node --import tsx scripts/audit-g13-contact-scene.mts` exercises the actual `buildLowerGfScene` entrypoint with those original geometry donors. Stub canvas/TextureLoader and unrelated donor placeholders explicitly limit the test to identified geometry; no renderer or photorealism claim. Verifies precise world-Y contact and kitchen local-coordinate aperture clearance, original unchanged cooker/fridge and existing plinth; fallback table ground also measured.
- `node --import tsx --test src/three/g13Grounding.test.ts` 3/3 pass: named visible base, missing/unsupported receiver, vertical-only safe boundary.
- `node node_modules/typescript/bin/tsc --noEmit --types vite/client,google.maps` passed. GPU/browser visual gate remains HOLD; compare fixed kitchen/lounge camera at floor eye level, noon/night, and physical phone where available. Test cabinet gaps, plant pot, coffee table on rug, fallback/asset load transition; no promotion solely from CPU geometry.

Revert this commit or retain exact e727 baseline to roll back; no public asset changes or deploy. Parent coordinates isolated preview/release.

Follow-up: `g13GroundingReview=1` is an explicit review URL flag read only by the LowerGF viewer. Absent, 0, duplicate, encoded or malformed values retain the original stable transforms. Run the entrypoint harness twice using `node --import tsx scripts/audit-g13-contact-scene.mts --baseline` (old pot, table, washer and dishwasher exact numerical state) and without `--baseline` (candidate). Route and support tests 4/4 pass. The modified coffee-table/plant/washer/dishwasher slots are explicitly noncollidable in the current manifest; collidable cooker/fridge remain unchanged. The callback also runs synchronously in the model-loaded promise after mesh registration and before the next input/frame, and existing viewer checks collision mesh count before recomputing bounds. No stale AABB mutation risk for these adjusted nodes.
