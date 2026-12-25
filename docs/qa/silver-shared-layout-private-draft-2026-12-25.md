# Shared source topology: Silver Studio 2 / Silver Premium Studio 1 — private illustrative draft

Date: 25 Dec 2026. Scope: two of the independently catalogued layouts; no production route, source bitmap, coordinates, private model data or GLB committed. Parent engineering contract `cfdeff7a939d47b90531b96dde90d7da8c8ff95b`; exact backup `backup/silver-shared-parent-cfdeff7-2026-12-25`. All figures below are private prototype observations of marketing-calibrated geometry, never measured or as-built claims. Source images/marketing-derivative files and model coordinates remain in the protected local working folder; public reuse rights HOLD.

## Source receipt and independent configurations

The two original 2560×1991 plan files have byte-identical SHA-256 `1e8394a3eb25acefbe559b950a1336511c84d3a5aa5375290508bcebdbdb6fae`. Private source crop and overlay were visually checked. Strict neutral-layout validator and independent shared-template validator passed for separate IDs, using one exact private template digest `5f572657720adc9c000fe05811fd031d7a86b790ea8d6d5ce8dd0f21f2a161cf`. Counts: **17 perimeter/partition/screen segments, six zones, seven apertures (four white window symbols: one bedroom and three living bay segments), 15 furniture/fixture symbols**. No additional wall or appliance location invented. Bath bar has no visible swing arc, storage door has partial arc, exact hinge/swing unknown; two static drawn door poses only. One visible bedside cabinet, two dining chairs, two-ring hob, shower/WC/basin. Source absolute dimensions, full-height bedroom screens, mullion pattern, floor level, actual window and door heads all unknown. Marketing copy lists integrated fridge freezer, hob/extractor, microwave combo and washer dryer as standard; exact locations not shown. Selected Silver layouts list dishwasher, whereas Premium pack does not list it; do not assign a location or promise availability in this drawing. See official category listing: https://barclay-house.com/studios/.

The supplied calibration records disagree despite identical source bytes: 27 m² category average and 747,384 flood-fill pixels versus 28 m² and 743,461 pixels. Preserve both nominal scales and acknowledge the inconsistency; do not infer equal underlying physical size or a gross/net definition. Nominal derived m/px `.00601049145` / `.00613691234`. Traced outer-envelope areas only ~26.75 / 27.89 m², inner-envelope ~22.84 / 23.81 m² before partition deductions; neither is a confirmed unit area. Both exact private neutral documents retained with independent source/finish configurations, not merely copied scaled 3D. Category references share several showflat images; palette intent is qualified, not layout-specific product proof.

## CPU clearance evidence (native collision methods, no native browser acceptance)

`src/data/sharedLayoutWalkPreflight.ts` uses existing `walkMoveBlocked` and `circleBoxPenetration`, .36m wall/.34m furniture radius, 25mm grid, real entrance-derived inner spawn, exact source open leaf positions, .132m provisional divider and .06m analytic wall padding. Oblique furniture/counter footprints receive minimum enclosing rectangle among traced edge orientations rather than false world-axis AABB. Retaining all footprints is conservative; no global radius change. Reachability is only CPU candidate grid centers. Radius-near-furniture counts are not direct sight, interactability or seat permission.

| Layout / scenario | Entry reachable | Kitchen reachable | Living reachable | Bedroom/storage/bath |
|---|---:|---:|---:|---|
| Silver 2 nominal | 186 | 0 | 0 | HOLD |
| Premium 1 nominal | 2464 | 926 | 0 | HOLD |
| Silver 2 alternate inner-area sensitivity (.00653452112 m/px) | 3287 | 1213 | 0 | HOLD |
| Premium 1 alternate inner-area sensitivity (.00665443060 m/px) | 3572 | 1308 | 0 | HOLD |
| Silver 2 nominal fitted alternative | 186 | 0 | 0 | HOLD |
| Premium 1 nominal fitted alternative | 2462 | 1017 | 33 | HOLD |

Sensitivity is **not default** and merely demonstrates how category-area assumptions materially change access. Source-zone polygon union matched inner envelope within negligible numeric residual, and all original fixture footprints were inside it. Source bed footprint ~1.274×1.719 m / 1.301×1.755 m, too short to assume actual double mattress dimensions; storage footprint ~.529/.552 m² likely cupboard, not a certified walk-in room; bath ~2.718/2.833 m² before divider deduction. Both source bedroom/storage lack safe body-center positions; bathroom center islands remain unconnected. Bath and entry threshold rough spans only, not actual clear door widths. Never claim a 3D room pass from template reuse.

Separate bounded source-aligned fit alternative retained dining set position after 60/62 feasible candidate tests, shifted the oval coffee table .24m in each (112 feasible scenarios), adjusted WC and basin .08m from assumed partition face, and clipped shower contact against assumed divider. Actual native analytic fit rerun: Premium reaches 33 living candidate centers, Silver still cannot traverse dining corridor; no full living access, bedroom, bath, storage, appliance, door, wardrobe or seat acceptance. Source traces and nominal configs stay immutable; private fit receipt is separately hash-bound and no wall/radius is changed. Need measured unit/furniture areas, source screen height, actual bath opening/fixture and access design before release.

## Private draft export evidence

Separate CPU-only mesh-only Three.js glTF exports contain source-derived shell/true window openings, static drawn leaves, conservative privacy screens and 15 illustrative furniture proxies. Provisional LowerGF vertical values 2.45m ceiling, 2.10m door, .35–2.25m glazing used only in named draft; material colors separate by category. No protected bitmap, third-party model, music, actual product asset or location is embedded. Not a photorealistic render, native viewer or actual interaction build.

- Silver draft: 844,648 B, SHA `defe557492a22895e944b0e793fe68f4ba1def2a9b2d91b7cafedcbfd741eb9a`, 50 meshes.
- Premium draft: 846,232 B, SHA `8d10997bbd76278c2085e2b84ce167fd4f2ffe2dad8339bb4cfc0015dbc53d1f`, 50 meshes.
- Khronos glTF Validator: 0 errors / 0 warnings on each; informational unused texture coordinates and empty semantic detail nodes retained for future texture/interaction work. No actual native render or GPU used.

Generic code and synthetic tests only in repository. `audit-shared-layout-pair.mts` validates exact input schema, source digest, immutable pixel template and independent calibration/finish receipts; `check-shared-layout-walk.mts` creates conservative source or separately digest-bound fitted reports; `export-private-illustrative-shell.mts` rejects public/repository output, verifies exact private source+fit IDs/digests, exports mesh-only private GLB. All source-specific geometry/scripts/images/receipts stored privately, not in Git. Next: independently fitted donor geometry/visual reference and actual browser robot QA after safe positioning; no catalogue or public route changes. **HOLD release**.
