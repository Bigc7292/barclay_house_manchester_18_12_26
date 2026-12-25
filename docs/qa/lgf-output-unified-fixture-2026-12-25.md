# Lower GF unified runtime output — isolated physical fixture

Starting evidence: exact-key warm HOLD 3956587; all 26 actual first
mirror programs correspond one-to-one to earlier screen keys differing
solely output sRGB vs linear and ACES vs none. First mirror stock
diagnostic wait 6694ms, natural-timing warm still 4707ms. Goal remove
duplicate shader variants rather than artificially wait.

Exact installed Three r187 source hash-pinned at three vendor files
WebGLPrograms/WebGLProgram/WebGLRenderer, patched only through separate
fixture Vite config (installed shared library and existing app build/
default untouched). Explicit per-renderer WeakMap fixture registry,
approved actual standard/physical/basic materials and actual stock
Reflector shader, exact registered 512² HalfFloat RGBA 4xMSAA linear
reflection target; reject XR/Raw/Node/transmission/unknown material or
target, non-sRGB/ACES, altered color settings. Another identical-format
unregistered target remains stock. No query flag or public default.
Unique cache discriminator and canonical output/tone key fields only
when eligible. Actual shader parameters remain unchanged. Prefix uses
original Three ACES function and exact original encoding functions,
runtime bool selects ACES or identity and sRGB or linear output.
Uniforms set after renderer's actual useProgram; preserve toneMapped
false, opacity, alpha blend, physical BRDF, maps, shadows, camera,
existing runtime point light fixture, diagnostics. Variant lookup
includes eligibility bit and rejects actual program/state mismatch.
No arbitrary custom shader transformation or postprocess substitution.

Source basis official color management:
https://threejs.org/manual/pages/color-management.html
and renderer API https://threejs.org/docs/pages/WebGLRenderer ;
exact installed r187 source is authoritative for the cache/program logic.

CPU tests 3/3 guard, exact source hashes/anchor, original diagnostics
retained; actual transformed r187 WebGLPrograms CPU proof seven material
classes incl no-tone/transparent/clearcoat/reflector: stock keys
distinct, unified keys byte-identical across screen/exact registered
mirror; all other shader parameters unchanged, unregistered target
stock, rollback exact. Separate ambient TS and Vite fixture compile
passed. Initial CPU test caught duplicate registry module import; fixed
all consumers to one virtual source ID and reran successfully.

Actual tiny A/B pending one bounded Iris Xe session, 512x384 screen,
512² linear HDR mirror, actual blue G13 sofa donor + source plaster
normal/roughness + clearcoat TV + 20 authored light rows / two directional
lights and 1024 PCF shadows. Both arms share exact point loop patch and
source geometry/materials/states. Added matched HDR basic toneMapped true/
false, transparent physical double-side and transparent no-tone
sentinels; actual mirror camera/feature coverage required. Four real
states noon/MainOff/all20/reflected pose. Stock/unified program key and
ID by actual screen/reflection draw, nested render new keys, existing GL
diagnostic/compile/link timings, RGBA8 screen read and resolved mirror
HalfFloat read (actual linear range >1). Exact same source material
fingerprints, unregistered target fallback key. Gate no >1 byte/half-ULP
difference, no new unified mirror key, no error. One fixture only;
timing includes driver and state setup, not full-app proof. If any
failure HOLD, do not integrate or deploy.
