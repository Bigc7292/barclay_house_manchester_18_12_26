# Standalone two-bedroom renderer point-light candidate — HOLD

Base `ce011f956ea75a4bcf352360fb00c895344375cc`, backup `backup/pre-typical-runtime-points-2026-12-25`. This is an isolated local desktop review; no default behavior, main branch, deployment, source asset, geometry, material, lighting, or exterior change is authorized. Remove `typicalRuntimePoints=1` to use the exact original renderer.

## Confirmed source path

Standalone `space=interior` loads `ThreeBarclayViewer.tsx`, unlike Lower Ground Floor's separate renderer. One native directional sun and one hemisphere, physical PCF shadow resolution 1024. Six street points (22m cutoff/1.45 decay), six progressive interior lamp emitters (`tb_bed1_lamp_0`, `tb_bed1_lamp_1`, `tb_bed2_lamp_0`, `tb_bed2_lamp_1`, `tb_dining_pendant`, `tb_floor_lamp`; 4.2m/2 decay), and `tb_tv_display` bounce (3.2m/2 decay). All are shadowless. Pendant visibility in interior Orbit removes one point, while Walk/ceiling state restores it. Noon Orbit zero active intensity; Walk Noon main circuit pendant active. Night/golden, lamps and TV can emit. Runtime point count varies while native shader count normally includes even zero-intensity visible points. Four actual mirrors (`tb_bath_mirror`, `tb_bed1_mirror`, `tb_bed2_mirror`, `tb_hall_mirror`) retain existing 512-square Reflector, recursion guard, virtual camera layer and shadow update policy. Separate initial PMREM scene untouched. Sole main tick renderer draw retained. No compile/compileAsync introduced.

Actual checked `twobed_v5.glb` 2678796 bytes, SHA256 d194ffc13e586ec1bd8e44d36a5b3bbeeb804c417a9b627ba4320a016ed93ac0; `twobed_v5_m.glb` 2231240 bytes, SHA256 c54c7e11985aeb0806a284e3a7339a85800750c30863791a46b1d20b281a89e4. Both contain zero KHR punctual lights. All 63 possible primary/alternate catalogue donor paths present, with zero KHR punctual lights and no skins; 198 material descriptors across them. Runtime actual Three r187 `lights_fragment_begin` contains `NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0`, so retaining the native directional preserves that conditional independent of point virtualization.

## Guarded proposal

Reuse exact prior proven r187 point-loop shader transform (copy byte-identical from `3caf95f`) and generalized scoped session retaining original Lower GF wrapper and diagnostics. Strict localhost/127.0.0.1 desktop physical GL, 256+ fragment uniform vectors, exact explicit route only (`space=interior&model=project&preset=interior&walk=0&tod=noon&typicalRuntimePoints=1` or known `i_*` preset with `walk=1`; optional `mode=pro`). Native directional and hemisphere identity and actual expected source points verified before each render. Unsupported lights/material shader, point shadow, unknown camera topology reject; full restoration of original masks/handlers before stock fallback, or explicit error if a draw itself fails. No point cull, geometry/material replacements, texture reduction, light/shadow settings changes, mirror reduction, interaction changes, or early asset prioritization. Report status/stats and actual model-frame sentinel only in scoped route. Default path unchanged.

## Evidence and release gate

14 focused CPU tests passed including original unmodified shader tests, native Lower GF wrapper regression, actual THREE one-directional dynamic point objects, direct guard, main/reflected camera, identity and failure restoration, exact source assets and hook checks. This is not GPU evidence.

Previous standalone admission A/B (`4135f4547481a75d7670e2663d97f3c568fd6eb4`) stock→candidate first framebuffer 3.390→3.991s, readiness9.230→11.526s, critical24.796→12.488s, all35.994→42.243s, maximum RAF9.734→11.417s, largest task9.715→11.391s, identical final pixels: HOLD. Do not reattempt admission alone. Previous tiny actual LGF r187 proof used 20 point slots and two directional on Iris Xe; full LGF first mirror remained 12s HOLD. Neither establishes standalone benefit.

Required actual GPU A/B: same direct Orbit and Walk routes, matched physical hardware/viewport/camera/TOD/cold-warm, model first-return/first visible pixels, trusted orbit drag and frame movement, Walk lights/TV/lamp actual state and visual output, all six progressive lamp and one TV handles plus six exterior lights, all assets settled, exact screenshot parity at matched camera, no errors/quality cuts. Any censor, slow first actual mirror, visual mismatch, or regression remains HOLD. No main/deploy/default until authorized and evidence-backed.
`tsc --noEmit --types vite/client,google.maps,node` passes (baseline tsconfig omits installed Google Maps ambient type). Vite production source bundle built in 3.13s; normal large-bundle warning.

## Actual hardware A/B — HOLD (a98aa9a)

One bounded matched pass, Windows Chrome physical renderer route, 1280x720, two fresh isolated browser processes; same exact built application and same read-only source assets, cache disabled by request routing, one external Google font intentionally blocked and one corresponding console resource error in each arm. Media requests blocked; no protected music played. Stock exact `/?space=interior&preset=interior&walk=0&model=project&tod=noon`; candidate is the identical route with `&typicalRuntimePoints=1`. No external Maps requests or production changes. No repetition after censor. Node measurement hooks record connected-canvas default framebuffer submission, not GPU present. Times are actual observed after navigation, not estimates.

| Metric | Stock | Scoped candidate |
|---|---:|---:|
| Model ready DOM | censored at 28s (closed 28.345s) | 19.957s (19 pending) |
| First connected default-framebuffer draw invocation | not captured | 11.108s |
| First visible screenshot | not captured | 26.722s |
| Trusted central orbit drag, return | not reached | 2.907s; screenshot at 30.523s |
| 11 source-priority assets complete | not reached | 27.205s |
| All 129 exact required paths complete | not reached | 34.413s |
| Settled Orbit screenshot | not reached | 36.390s |
| Trusted Walk control acknowledgment | not reached | 310ms; screenshot at 37.339s |
| Main Light On→Off | not reached | 89ms acknowledged |
| Lamp Off→On | not reached | 99ms acknowledged |
| TV interaction | not reached | test title not present after Walk; locator timeout before click; not verified |
| Final Walk screenshot | not reached | 44.157s |
| Largest RAF interval | not captured | 16.2668s |
| Largest long task | not captured | 16.131s |
| Same-origin responses/finished | 14/14 | 143/143 |
| Local request failures / uncaught page errors | 0 / 0 | 0 / 0 |

Actual candidate status was `active`, `runtime-returned`. First captured stats: 8 source/visible points, 0 active, only floor lamp and TV handles present, 115 patched materials, 44 programs; not final. Settled Orbit: all 13 source points, 12 visible, 0 active, all six exact expected lamp IDs and TV, 245 patched materials, 54 programs, 3 camera draws (main plus mirror virtual cameras observed). Walk first: all 13 visible/source, 1 active, 56 programs and one camera draw. Main Light off: 0 active; lamp on: 5 active, all exact source IDs retained, 56 programs, one camera draw. No claim that every mirror rendered, TV operated, or direct Walk initial route completed. Trusted pointerdown/click events recorded for drag, Walk, Main Light and Lamp; drag screenshots are not a pose-exact claim because progressive loading also changed content.

Candidate completed while stock censored, but remains slow (2.9s drag and 16s stalls), and **stock pixel parity is unavailable**. Harness's internal `COMPLETE` means terminal candidate paths/captures, not acceptance. This is useful evidence, NOT a release candidate. Keep HOLD on branch, preserve existing default. Follow-up should trace full renderer program keys and per-stage first compile/mirror draws before proposing another minimal optimization; no repeated broad stock timeout. Exact raw evidence JSON SHA256 `b40e9cdd825a3372d5430087acd07e6d00382943aa8b0e24029e8d3f4a820cd8` retained with all screenshots and runnable harness in private test evidence. Candidate captures (SHA256):
- First: `fb6fdc4856b002d9d186277a9b4da4531dd996e8e6ba327a7f51777314f14a15`
- Drag: `00aeaed6f6bf5d3a9bd08ac635477cc604646b84c1e757046b25d9b85210355e`
- Orbit settled: `b7985b2cc9e32f6ae8c2538320ca9ca7e6273405d9ce1192260018e149529729`
- Walk first: `1e02a6b93ca15ec02e4e8585223d7c468ce54c1c0b447ad44fc91e5bc5a43684`
- Walk settled: `db4acf15660a60c686e6ffa9deffc205c0d64b9b92733de04e7992ed3bfbfc0b`

Both owned browser processes closed; owned local HTTP server stopped. No other tests or source changes made following this gate.
