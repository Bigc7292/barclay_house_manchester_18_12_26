# Lower GF light-count churn: opt-in investigation — HOLD (25 Dec 2026)

Base: 06cd18681d6b15a6c1680e12d864466db295bc4f. Review only; **not a release candidate**.
No exterior/basement, geometry, texture, material, shadow setting, point-light count, or default URL changes. No paid maps calls. No other user's tabs were used.

## Reproduction and observed evidence

Separate test-only Windows Chrome instances, 1280×720, ANGLE d3d11 requested (actual GPU adapter not captured), loopback Vite server, external requests blocked. Start Building Front at
`/?space=building&preset=front&tod=noon&model=project`; trusted click Interiors · Lower GF,
then `/?space=lowergf&preset=lgf_all&tod=noon&model=project&unit=all&walk=0`.
Capture first renderer completion, perform trusted mouse drag (630,400→720,438, three steps) and capture screenshot; then trusted Main Light button. Candidate adds only `&lgfLightBatch=1`. Temporary, identical lightweight local renderer trace counted visible point lights, renderer program count, before/after wall duration; instrumented lines removed before commit. No camera, material, or asset quality settings changed for either run. Cold asset delivery chronology differed.

| Observation | Baseline | Opt-in candidate (separate bounded arm) |
|---|---:|---:|
| Entry→first renderer completion | 4.815s | 5.145s |
| First trusted drag + screenshot | 24.604s | 7.824s |
| Requests pending at drag capture | 4 (195 requests observed) | 8 (235 requests observed) |
| Light-count transition and renderer durations | 6→7: 8.828s (32→52 programs); 7→9: 12.029s (61→83); 9→11: 11.404s (88→110) | 6 held while 5 actual lights staged; programs 32→45; individual new-material render up to 2.230s; 11-light render started at 15.921s, not completed before test ended |
| Stable-count render observations | many 22–40ms | many 22–34ms |
| Main Light trusted click | 12s timeout; correct DOM button resolved | 12s timeout; correct DOM button visible/enabled/stable, reached performing click |
| Settled final state, Lamp and chandelier browser parity | HOLD | HOLD |

This directly supports shader/program churn as a cause of multi-second renderer work, in addition to late material work. Baseline and candidate both censored; **not a matched gain**, no confirmed crash, no confirmed final quality or functional improvement. No candidate page-error or local HTTP-error was emitted before cutoff (not an all-assets completion assertion). No public change. Stop rather than rerun. Exact browser final light count and visual parity not verified. The shorter first orbit is an observation only; the fail-open path shifts the stall rather than solving it.

Local screenshots/evidence retained privately on the test computer (not uploaded). SHA256:
- baseline exterior and candidate exterior PNG (byte-identical): A8CBA4FD95060B35EDDC55FA73AB4EC2C065103E8CFA26CED91BD00A79032629
- baseline orbit PNG: 431FC7277FE727979F1072A8BD0E18F04B30B52854B60A08A7BA6DC00B173C41
- candidate orbit PNG: 630AFD1FB89405650D1694BFDC60F8251AC42F88AFE51ED630D855AAF0232A5B
- baseline trace: 61CA7AAF4CA36DF92C85ED47280826A1B01551D22585385C99D73E02CB22C1E0
- candidate trace: ACC0CE2D63BD6C8A4F087CE2A4EED8C613CC9C4D4E971423C59E20202712A987

## Candidate and controls

`lgfLightBatch=1` only opts into initial all-floor Noon orbit with no custom solar hour. Batch stages only the same original zero-intensity async TV bounce, bedside and floor-lamp PointLight objects; no synthetic lights. Track actual parent and nested child terminal jobs including G13 media prototype/donor fallback. Original visibility restores atomically when jobs settle. It fails open on actual user Main Light/Lamp/TV action, other preset, Walk or changed time, unexpected nonzero intensity or 15s timeout. No edits to chandelier circuit or G12 wall sconce. Direct user action before settle still acts on exact source handles; actual browser parity not verified. A no-op path for absent flag leaves default behavior unchanged.

`node --import tsx --test src/three/lowerGfLightBatch.test.ts src/three/mainLightCircuit.test.ts`: 3/3 pass (nested parent/child completion + exact original visibility and light-properties, fail-open before early Main/Lamp + late arrival, existing chandelier circuit). `npm run lint` reports existing Google namespace/type environment errors in unrelated Maps code due shared installation; no candidate-file diagnostic. `git diff --check` passes. Both local browser instances/server were shut down; no production deployment.

## Next technical decision

Do not ship this flag. A genuine next candidate must prevent first-use expensive light-count shader variants at the render boundary (or move costly rendering away from UI), preserve authored lights/shadows and test actual final frame, lighting and interaction state. Earlier fixed placeholders and staged full-scene compilation have already timed out; no repeat without a new measured mechanism. Recover via unchanged base/main, or ignore this review-only branch.
