# V3 full controls performance audit — execution HOLD

Compiled V3 source dc2726bc3adfd25a71cf6f236c7fd1f2968d7f47 plus docs-only 9ac662089f5e04fe2293faa2e8f64c2cbc09d886. Read-only local dist at bh-geo-v3. Compiled main entry SHA ed1a670fb6a9d0771d59a67a9ddae2f2965c3fd34321a3c20653ea50549ae365; native Maps lazy chunk SHA e5d3f8388a2327bdfafe1d6cfd8079731becd8d6fa5098369b4462b16e9a9720.

One bounded local audit harness prepared; no Chrome running until existing live-audit browser closed, no concurrent GPU run. Both Chrome CDP starts failed before navigation: crashpad named pipe ended 0x6D / crash server self-terminating. Second fresh profile included prior QA's disable-crashpad-for-testing flag; same result. Zero local server requests, zero external responses, no actual Maps calls; no browser target, no test clicks/DOM metrics, no FPS, no hardware result, mock never exercised, no third retry. Ports closed. No code, GLB, assets, source, Cline files, network/API requests, rebuild or deploy changed. Reports and Chrome logs archived. Harness syntax checked only; human must not treat the planned steps as executed, reliable or green.

## Required control coverage — source inventory, not observed UI

| Family / source | Controls inventoried or planned | Status |
|---|---|---|
| App global/header | Building; Maps 3D (Map mobile); Show Google original / Show project model; Interiors; browse chevron; Explore/Professional/Presentation; share link; Sources/floor plan; mobile lighting cycle | All UNTESTED in failed batch; mock would cover map shell only |
| Global lighting / Exterior | Morning / Noon / Golden / Night; Overview / Front / Entrance / Roof / Canal; Reset to overview; Canal water study on/off; Explore interiors; retry if scene failed | UNTESTED click/DOM and first usable; prior paired navigation evidence separate below |
| Directory | All floors or level filters/search; G13/G12/G11 tabs; Full Floor Dollhouse; specific viewpoints; Two Bed Open Space or Dollhouse; Plan/CAD; compare shortlist/copy enquiry; close | G13 Lounge and Two Bed planned, other many dynamic choices not individually timed |
| Lower GF / Two Bed | Walk / Exit Walk (Orbit); joystick; turn left/right; mouse drag and touchscreen pinch; zoom; previous/next viewing point; live mini-map collapse/expand; 2D Plan/CAD/Schedule; Maps 3D / Building return; G13/Typical share | Walk, exit, joystick release, turn, pinch, share/return planned but not executed; prior exact G13 kitchen navigation only |
| Room devices | TV channel/on-off, lamps, main ceiling light, blinds/curtains; clickable doors/fixtures inside room | UNTESTED; contextual clicks not all HTML buttons |
| Professional / presentation | Measure, inspect, section cut/sun study, wall types, HUD measure actions, unit comparison, guided-tour prev/pause/next/exit, show/hide controls | UNTESTED (not in compact primary path harness) |
| Map shell and provider features | Labels, pin, street-eye toggle; Student Routes Walk/Drive, route card expand/retract, previous/next step, flyover, clear/close; zoom/motion controls; fallback/Open Building instead | NO live native claims; planned fresh mock solely for project/original, street/eye, Building return; real providers forbidden during local batch |
| Plans / other | Interior plan modal tabs, room pins, schedule, close; architecture info; product links or external council documents | UNTESTED; no outbound link follows |

Static JSX opening-button sites counted from source (not DOM button count; dynamic loops and feature modes expand/repeat): App 76; ExploreFloatingPads 7, Exterior 6, GoogleMap3DSurroundings 4, InspectSpecCard 2, InteriorMiniMap 2, InternalSpacesDrawer 11, LowerGfPlanModal 5, MapStartupScreen 2, MeasureHudOverlay 12, RoomInteractiveControls 4, SectionSunPanel 3, ThreeBarclayViewer 3, ThreeLowerGfViewer 4, TwoBedPlanModal 4. Total 145 static button sites across App and those component files, plus inputs/selects/summaries, map interactions and scene hit-targets. No claim all runtime controls exercised.

## Prior independent V3 hardware evidence (NOT this failed batch)

Exact prior paired QA report SHA-256 9f2c3162ccd13d3cb1acb60df4afb9979a67c49ecc658616f7cac0e154ce38ee, independent hardware ANGLE Intel Iris Xe D3D11. Single navigation samples; 2RAF is operational presentation proxy and not physical screen visibility. Local cache behavior, not production/CDN. Prior report archive already in source V3 docs.

| Exact prior V3 route | Marker ms | Post-marker 2RAF timestamp ms since navigation | Model encoded response bytes | Model responses / cached or 304 |
|---|---:|---:|---:|---|
| Front Noon | 1545.9 | 2714.8 | 23,787,780 | 11 / 0 |
| Canal Noon | 1665.7 | 8618.3 | 105 | 11 / 10 cached + 1 304 |
| Front Night | 7418.9 | 22339.3 | 840 | 11 / 3 cached + 8 304 |
| Canal Night | 3820 | 4007.6 | 420 | 11 / 7 cached + 4 304 |
| Rollback Front Noon | 1210.5 | 2356 | 0 | 4 / 4 cached |
| G13 Kitchen Noon | 3947.1 | 7682.5 | Not established | 1 response (no encoded-length record) |

All six scene ready in that prior local navigation run; **not** button-to-usable or Walk/orbit/pinch metrics. Share explicitly not run in that prior smoke. No actual Google Maps or phone cellular in prior report. One independent live hardware audit is separately owned by SideReturns; do not conflate.

## Actionable source observations and next gate

- App renders Exterior vs GoogleMap3DSurroundings vs two interior viewer components conditionally. Returning Building remounts the scene, whose cleanup aborts fetch then disposes controls, geometry/material/texture resources, environment and renderer. Loader verifies original trio, decodes baseline detail, compacts/decodes ordered add-ons in batches of two, then applies lookdev and status marker. Even cached bytes cannot prevent duplicate CPU decode, texture upload and shader first draw. Prior V3 warm samples with tiny network bytes but 8.6–22.3s two-RAF timestamps make this a stronger hypothesis than pure transfer alone; not measured in click batch.
- Same mounted Building camera/time presets only call aim/light, do not rerun loader. Slow same-scene presets need separate click/2RAF and actual draw measurement. Interior Walk and Exit Walk source intentionally include 620–650ms fly transitions (sometimes 280+500ms) before entering/exiting first person; this is designed animation, not proof of responsiveness. Browser/GPU backlog could add more.
- Keep original five locks and geometry/material safety. Do not pre-load every room or create simultaneous high-memory WebGL renderers. Measure event dispatch→state update→first meaningful frame→walk motion/release and genuine resource transfer/decoded asset timings separately. Only then choose a bounded verified-byte cache or CPU-side reuse optimization versus shader/first draw optimization. Provider-specific Maps timing/ready and real touch cellular still gated.
- Prepared harness serves exact local dist except ONLY compiled Maps lazy chunk would be replaced in memory by an explicitly labeled simulated ready; external HTTPS blocked and no real key/provider. Local server supplies a one-hour cache solely as diagnostic condition. Actual mock was never reached because Chrome did not start. Any future fresh attempt needs confirmed isolated browser startup and owner approval; do not simply rerun now.
