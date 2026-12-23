# SpeedBot LowerGF first-render attribution — actual baseline HOLD; source diagnostic only

**Not a release candidate, do not merge into main.** Native descriptor deduplication is archived NO-GO at `d87625d28480c5185bb4f2814066639da33ce71a`: both matched strict arms passed appearance and genuine readiness, but true steady 31.806→32.091s, primary response→steady +635ms and whole-frame p95 worsened. Native release HOLD, no additional Maps or Google requests.

## One new actual local baseline, no retry

Exact existing `eec7d7eb8bde893f6cb04b276d652ce87d42f7e4` source, prior harness SHA256 `c109b6182bc6b0f49c19a04fa0edec0868c113e54bea944428ffdf5b1ffba10d`, direct G13 Lounge Walk, loopback Vite HTTP200, 1360×850, real same-browser Intel Iris Xe ANGLE D3D11, app probe hasWebGL=true/software=false. Offline external HTTPS/host resolver blocked. No Google. Fresh local browser profile, one exact existing diagnostic; no source or movement behavior change. Local raw sanitized trace SHA256 `24cc9f5e3574ca8d5865d1adcf419a9505a1e1251a6944bc74f921f6fbe7504d` (112,956 bytes), retained locally and not uploaded.

Initial marker/ready flag and two RAF snapshots succeeded, harness wall to ready+2RAF **14.219s**; 78 exact trace events, zero dropped. Initial compositor screenshot hit exact 8s CDP hard timeout, then harness closed browser/Vite and released slot. **Zero screenshots, no trusted input/release/Exit, no Building→LGF or device test, no retry.** Ready marker is not proof of visual/compositor completion. No app crash or GPU causality inferred.

| Measured top-document interval | Wall duration |
|---|---:|
| navigation to init-scheduled (dev Vite/module delay, not hosted timing) | 8,678.4ms |
| WebGL probe | 21.7ms |
| renderer creation | 37.8ms |
| existing PMREM interval | 1,113.1ms |
| scene construction (129 collidables) | 438.8ms |
| existing synchronous compile call | 149.2ms |
| init-start→ready flag (not presentation) | 1,785.6ms |
| renderer.render call→CPU return, first draw | 2,791.7ms |
| second draw, same counters | 23.5ms |
| third draw, after five texture and three async asset callbacks | 627.1ms |
| fourth draw, same third-draw counters | 22.2ms |

External top-document long tasks were 217,137,131,1793,2840,628ms (total 5,746ms). Initial construction overlap task 1793ms includes PMREM, build and compile. First visible-call path overlaps 2,840ms long task, third 628ms. RAF n368, p95 16.8ms, max 2,900ms, four >250ms. First/second last reported renderer counters 1,202 calls, 273,758 triangles, 733 geometries, 20 textures, 26 programs; third/fourth 1,129 calls, 262,576 triangles, 734 geometries, 28 textures, 27 programs. Nested mirror passes can reset counters; these are not aggregate GPU commands or residency. Five texture callbacks at 13.408s and three async asset callbacks at 13.517s precede third call. Motion raw input/velocity zero in captured frames, no touch sent. Pointer release/damping remains unmeasured here.

**Largest observed app-side stall is first renderer.render CPU/driver wall (2.792s)**, subsequent same counters .024s, plus 1.113s synchronous PMREM and post-callback draw .627s. This separates first use from steady geometry and initial construction, not shader-link vs uploads vs shadow/mirror nor GPU paint attribution. The 8s screenshot timeout after the two-RAF snapshots is distinct, no visual proof. Earlier progressive insertion, fixed-light, visibility-filter, and cache/shadow results did not establish a speed improvement; do not repeat or alter visuals.

## New source-only bounded attribution (not run)

Separate source review from eec7d7, no camera, light/shadow settings, materials, geometry, movement/damping, readiness, rendering/scheduling changes. Existing local trace requires dev loopback `lgfTrace=1`; new attribution additionally requires exact single `lgfRenderTrace=1`. Default/hosted/production/malformed/duplicate flags do not instantiate attribution. Harness opt-in `BH_LGF_RENDER_ATTRIBUTION=1` only appends the query, no changed route or timings policy. No other browser run authorized; independent ViewerGate review and root approval required before any actual diagnostic, not before release integration.

- Temporary synchronous wrappers around one actual PMREM.fromScene phase and first four actual renderer.render calls only; restore originals and clear active mirror collector in finally, preserve return/throw and exact render call tree. PMREM outer trace remains unchanged for constructor/dispose boundaries.
- Aggregate outer/nested render, shadow main/nested and renderBufferDirect main/nested/shadow main/shadow nested counts, timed counts, inclusive elapsed sum/max, plus existing mirror recursion guard entered/suppressed hooks. **Inclusive timings overlap; never sum them as exclusive or GPU duration.** Timing budget 2,048 direct-call samples/phase, 64 outer/nested-render, shadow, and mirror samples each/phase; count remaining direct calls without timing, report timed counts/truncation. No object, shader source, material name, path, asset or user content collected. No render added or deferred.
- Query KHR_parallel_shader_compile presence once. Up to 12 readiness snapshots (PMREM pre/post, compile pre/post, four render pre/post), at most 128 programs each. Query only extension COMPLETION_STATUS_KHR (nonblocking status); absent/unsupported/errors reported unknown, never ready by assumption. No LINK_STATUS, getUniforms/Attributes, readback, GPU timers or blocking sync/finish, no shader recompilation/prewarm. Preserve program state by querying underlying handles rather than Three internal readiness cache.
- Future one diagnostic if individually authorized: quantify first-draw inclusively attributed shadow/main/nested and KHR pending counts, distinguish material program readiness vs non-program overhead. If pending regular material programs proven dominant, propose guarded separate exact compile scheduling inspired by separately tested Building implementation; if shadow/mirror/transfer dominates, investigate that exact stage instead. No optimization or release claim from attribution, no speculative scene quality edits.

Offline gates: targeted attribution/mirror/trace tests (including exact existing guard, bounded counts, exception restoration, no unsupported KHR queries) and ambient TypeScript; source-only. Use existing dependencies via local junction, no installation or raw uploads. Previous actual baseline and exact old source remain unchanged. Pause timing lane for accepted release integration; do not merge this diagnostic or native NO-GO speed code into main.
