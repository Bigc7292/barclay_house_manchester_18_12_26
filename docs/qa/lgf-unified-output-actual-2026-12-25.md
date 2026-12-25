# Actual Lower GF unified output opt-in — isolated review

Base production main 3ba01e303a7542625589e06107614688b5d58f5a
(Building cache independent), exact runtime-point chain cherry-picked
77342d1/644fb85 from 0388835/3caf95f. Physical fixture PASS
1375c3862b44c3df0d9f92ca431da5e60cbde129; raw screen + HalfFloat mirror
bit-identical at four states, no new mirror keys.

Shared vendor transform same pinned r187 code/three source hashes. Actual
review build only if BH_LGF_UNIFIED_OUTPUT_REVIEW=1; normal app Vite build
uses a stock virtual stub, no vendor transform or source alias. Strict
raw lgfRuntimePoints=1&lgfUnifiedOutput=1 initial supported desktop
all-floor renderer only; 0/off/malformed/missing build flag remains stock.
Option remains isolated, no defaults. Building/Maps/typical untouched
at runtime, no global output/geometry/texture/lighting/reflection changes.

Runtime point preflight already traverses actual scene, now optionally
collects exact eligible standard/basic material identities and stock
Reflector objects. Only default original shader hook identities or
explicit G13 blue donor hook identity approved; runtime point original
and actual installed wrapper references validated. Stock reflector exact
class/name/userData plus exact stock shader strings/default callbacks/
actual tDiffuse target identity. Actual guard skips each unsupported
transmissive/raw/node/custom/unregistered material/target individually.
Register exact same renderer only synchronously around real compile/
render and remove registry in finally, including error. New loaded
assets collected next actual scope; unknown or changed hooks use stock
output path. Actual target exact 512² HalfFloat RGBA MSAA4 linear format;
native Maps SDK and other renderers never registered. Shader state
uniforms and program key discriminator unchanged from physical fixture.

14/14 focused tests (source runtime loop, donor, exact eligible source
identity/late loads/reject scope, forged custom hook exclusion, scoped
registry callback mutation/transmission/unknown target rollback) and
ambient TS passed. Separate actual review and default Vite builds passed;
vendor marker present exactly once in review bundle and absent in
default. Both builds preserved previous artifacts. Actual matched
same-build A/B stock runtime points vs unified runtime points still
pending; no default/public deployment. Need real Building→LGF first
visible frame, early Main/Lamp, first mirror/actual program keys/GL
diagnostic timings, exact all20 source points/12 lamp3 TV/pending0;
fixed pose screenshot/raw screen + HDR where possible, then Walk/Sit
if bounded. A/B fails full release gate if material/visual mismatch,
unverified parity, critical interaction stall, unexpected point fallback,
or unknown target/diagnostic errors.
