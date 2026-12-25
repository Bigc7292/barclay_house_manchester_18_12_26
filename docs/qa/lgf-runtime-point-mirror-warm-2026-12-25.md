# Lower GF runtime-point + mirror target warm: isolated candidate

Base c858e457 (runtime-point actual test HOLD). Exact 1280x720 prior actual:
first renderer return 9.015s, draw 3.721s, early controls 0.697–1.914s,
first actual orbit 15.335s including 12.0547s draw, camera count 1→2,
program count 45→71, unchanged three emitting points, loaded source14.
Later draw 97.8ms with two cameras, all 20 source IDs and 12 lamps/3 TV.
That is not a proven single-cause stall nor stock visual parity.

R187 Reflector uses 512x512 HalfFloat/4xMSAA target, virtual camera and
oblique projection. WebGLPrograms selects working color space and no
tone mapping for non-null target, versus main output space and tone
mapping. This gives independent shader key variants even with runtime
point count stable. Renderer.compile can dispatch same material/geometry
on the actual leaf mesh against actual target scene, without drawing.
We compile using format-equivalent 1x1 scratch target, whose size does not
participate in program key, and the existing point mask scope and actual
scene. No changes to real render target, shader math, mirror callbacks,
camera, reflections, shadow resolution, scene nodes, interaction or assets.

Strict raw opt-in lgfRuntimePoints=1&lgfMirrorWarm=1, desktop eligible
overview only, KHR and requestIdleCallback required. At most one job per
idle callback when stationary beyond 180ms, actual first draw completed,
no flight/walk/render active, >4ms budget. 120-job cap, 100ms measured
dispatch/poll stop, 3s per program poll deadline, max 2 pending before
dispatch; bounds are observed after synchronously returning, not a hard
preemption guarantee. Captures exact new/reused program object identity.
Restore target/viewport/scissor/test/shadow autoUpdate; dispose probe
only. Unsupported target stops. No readiness claim from program count.
Coverage representative, not comprehensive: transparent-double-side,
multi-material and non-physical leaves excluded. The first actual mirror
may still hit GPU first-use work or prewarm may never find idle time.
No reflection skipping or deferral added. Turning either flag off restores
previous behavior. No default, no deploy.

CPU checks: 14/14 focused runtime-loop/session/mirror tests, ambient
TypeScript passed, Vite compile production outDir new directory passed.
Exact GPU benchmark pending: new Building→LGF desktop session, first
actual renderer return/capture, early trusted Main/Lamp toggles, warm
dispatch/poll, genuine drag first mirror, all late assets and 12/3 handles;
compare same prior evidence, no parity claim without matched stock.
