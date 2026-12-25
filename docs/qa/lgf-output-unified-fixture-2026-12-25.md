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

## Actual tiny physical fixture — PASS

Exact f3264df4c385f86fb1fc4f95d0a325af3db3b8bf, stock physical
Chrome Iris Xe D3D11 1024 fragment vectors, KHR present. 512x384
actual screen + 512x512 resolved linear HalfFloat MSAA mirror,
actual G13 blue sofa donor/TV/plaster maps + HDR/no-tone/transparent
sentinels, 13 source meshes, 20 direct draws and 4229 triangles each
state, two actual camera IDs, one actual mirror callback, no geometry
or material fingerprint change, identical unregistered target program
key and unified=false. Zero page/GL/request errors; 7 local requests.

Noon/MainOff/all20/reflected pose: all four actual screen framebuffers
786432 RGBA8 channels each **byte identical**; all four actual
mirror framebuffers 1048576 HalfFloat channels each **bit identical**.
Zero changes, max error/ULP/RMSE0. Actual linear HDR max1.7880859375,
1203 RGB channels >1 in first three states; alternate pose max
1.7919921875 /1735 channels >1. 15 actual paired direct draw source
combinations each state use same unified screen/reflection WebGLProgram
ID and exact key; all9 actual mirror keys reused in each state,
zero new unified mirror keys. Actual toneMapped=false and both physical
transparent sides covered by gate. Material fingerprint unchanged.

| Measure | Stock runtime points | Unified runtime output + points |
|---|---:|---:|
| Noon compile dispatch | 22.2ms | 17.3ms |
| Noon KHR primary poll | 312.7ms | 316.4ms |
| First total draw | 1660.4ms | 71.1ms |
| First actual mirror | 1565.6ms | 6.2ms |
| New mirror programs | 9 | 0 |
| Mirror diagnostic getProgramInfoLog | 1517.4ms | 3.3ms |
| Total programs | 26 | 16 |
| MainOff total draw | 3.1ms | 4.0ms |
| All20 total draw | 2.6ms | 2.4ms |
| Alternate reflected pose draw | 3.7ms | 2.3ms |

Mirror first-use diagnostic wait no longer duplicates linear output
program compilation. Same-context keys and exact pixel/feature proof
are stronger than raw timing, which can vary with driver cache and
sequential A/B. This is only a tiny matched single-reflector fixture,
not actual Lower GF application performance or pixel validation. No
public deploy. Private result SHA256
CA95A2B77E9C22A26A43970440646A0FCCFAA5A30556D742835F1DC5F46DC1F4;
timing log SHA256
8A19C2B39FC7AE42E98A5574BF013666311441CCB817198F2BE969B0C2549E66.
Eight actual PNGs and complete actual key/GL timing evidence preserved.
Browser closed and server5442 stopped. Parent authorized next isolated
actual application opt-in integration and proper matched A/B gate.
