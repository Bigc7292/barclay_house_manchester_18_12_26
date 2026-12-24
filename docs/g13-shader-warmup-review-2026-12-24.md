# G.13 initial shader warmup review canary

Base: `5e10c6ecf10a20d348a5f609bab27327606cc55f`. Source-only, review opt-in, not a release.

Early CPU sampling on prior integrated build 51ab322 found 1,613/1,934 samples in Three r187 WebGLProgram.onFirstUse, with 15.417 s under the normal viewer tick render. This identifies sampled shader-program first-use synchronization/metadata work, not specific GL driver/GPU execution or guaranteed benefit. Full asset/visual/control parity was not reached in that bounded 19.337 s profile.

## Candidate

Local-only exact G.13 Lounge Walk Professional Noon URL:
`/?space=lowergf&unit=g13&preset=g13_lounge&walk=1&mode=pro&tod=noon&model=project&g13ShaderWarmupReview=1`.

The flag is strict raw query and disallows other experimental flags, encoded/duplicate values, hosted URLs and nonmatching routes. Runtime must be hardware WebGL with `KHR_parallel_shader_compile` and Three's official compileAsync function. Extension support was not captured in the prior profile, so unsupported, absent, software, probe failure and all non-matching entries retain the old synchronous compile path.

One initial-shell/fallback-material compileAsync call instead of the synchronous compile, before the initial explicit draw. Existing ready state is held and existing loading UI remains present, while normal asynchronous furniture and texture acquisition/mounting continues. No new asset, renderer configuration, material, shader, diagnostics suppression, shadow/quality, texture, exterior or visibility change. The exact opt-in canvas alone has a nonvisual data status (unsupported/pending/ready/rejected/timed-out/stale) for browser QA. Do not await a second donor compile. Initial async compile still calls Three's synchronous submission and does not guarantee avoiding first-use reflection or later material/depth/shadow variants.

Bounded watcher (8 s maximum nominal, 50 ms route/alive checks) releases the same normal first draw on settlement, rejection, timeout or changed entry; no duplicate compile or stale readiness update. Timeout can still leave the initial compile promise in progress, and wall-time limits cannot preempt a blocked main thread. Three r187 offers no compileAsync abort signal. Local cancel drops our own timer/callback; ordinary renderer disposal clears program properties, allowing its internal polling to settle. If context is lost while this exact asynchronous call remains in flight, dispose the viewer so callbacks cannot mount resources into the lost scene; Retry creates a new generation. The default context-loss path is unchanged.

## Review gates

Six focused source unit tests cover exact local flag, lazy capability probe/unsupported fallback, one compile and concurrent asset mounting simulation, synchronous/rejected compile, explicit/unmount cancellation and stale route/timeout/late promise. Unit tests are state-machine proof; actual renderer program, asset and route interactions are pending.

Before production consideration:
1. Verify actual extension detection and opt-in/default path, including absent/0, rejected compilation, context loss, route change during warmup, late model mount and cleanup. No source/compiler or GPU success should be inferred from the timer tests.
2. Compare exact same source build, hardware and matched route with flag off/on using independent browser launches, counterbalanced order, identical assets (all 144 common identities), first useful full-frame screenshot with stable camera, longtasks/interaction and full terminal qualification. Report ready marker separately; loading overlay must not count as a faster first visual.
3. Verify all assets/lighting, shadow and reflection appearance with exact matched terminal screenshots, trusted navigation, Exit Walk and mobile controls. Confirm no new repeated compile or stale renderer callback. If driver/program stalls persist, inspect specific first-use stacks before any later canary.
4. Keep default unchanged and revertable; no deployment until actual evidence and release authorization.
