# G12 targeted obstruction default release gate

Baseline exact current public main 87986d9b4d8c281e631f5f5fb19626839a1036c8;
remote rollback review/rollback-main-87986d9-2026-12-25 verified.
Proven robot source c84a3b5a8c5a4d2c71c8773eefc2a722a5593c3a;
prior full opt-in actual evidence docs-head 1e95ae0091787b8e25d9f2ab4fbadf7a00483f5f
on review/g12-dining-passage-2026-12-25. No QA scripts, observers,
instrumented Vite config, avatars or other robot work imported.

Only six requested source/test files changed from public baseline,
with prior G13 approved tidy bedding, exterior, maps, other unit
layout, all collision radii and vendor renderer unchanged.
Actual scene builder exact c84a3b5 bytes. Both physical fix functions
exact prior code; only add raw initial search default guards and
corresponding opt-in helper tests. From ordinary Building or LowerGF
entry, both scoped fixes now active where existing shared interactions
(and for the wardrobe existing passage policy) enable them. Explicit
lgf rollback does not change either G12 fix; independent
g12WardrobeBodyObbReview=0 and g12DiningPassageReview=0 switch respective
fix to stock. Both together recover prior source geometry/collision.
Duplicate, escaped, malformed values fail closed. No global radius change.

1. Static G12 Wardrobe1 Body_1 exact source primitive, 880 vertices
and 3552 indices, exact transform, slot identity/local bounds/world
center and orthogonal transform validated before local OBB. Otherwise
original AABB. True mesh rays, wardrobe leaves and other furniture boxes
same as prior. CPU source replay exact measured failed return
[1.7896544688190008,-2.2191989673491186] delta[-.1460471831688312,0]:
existing local .28 furniture radius, old false box +.0652913m
penetration vs actual OBB -.0405971m (clear); r=.34/.36 remain blocked.
2. Exact G12 dining assembly shifted x+.16m,z+.20m from
[2.82,-.7,1.02] to [2.98,-.7,1.22], retains original dimensions/yaw,
four child chairs, decor, procedural and donor pendant aligned.
Preserves actual collision and original TV console. Measured west
lane prior negative margin, new +24.937mm at existing .34 radius;
side-ray clearance +144.937mm, source alternate east aisle .709912m.
Exact source GLB checks and return replay test pass.

Actual prior exact both-flags robot (not yet new default-policy
hardware run): 121.434s, 246 trusted events/390 poses, no errors.
Public Dollhouse→G12 overview→Walk continuous keyboard/pointer
without teleport. Entry↔bath, storage E door and actual round trip,
Bed1 organic entry and left50°/right65° wardrobe open/close, and
previously failing Bed1→entry entire return PASS at102.619s actual
camera [1.5266017,1.55,3.4598202]. Living round trip PASS too. Right
interior visible; left still occluded. Bedroom2/kitchen no actual
candidate crossing; seat HOLD, no complete G12 claim.
Exact trace SHA2964a065abdf138712d162f8020d25b96b0c3c17afa0f7a27d382940531a5ea3,
return screenshot a6e81326d29b493c89339302211d005d8a830d881067aca71507943b3f053c11.
Prior docs retain detailed evidence and rollback for exact opt-in.

11 focused CPU tests + TypeScript with existing google.maps ambient
declaration passed. Actual default and explicit rollback route test
requires coordinated exclusive GPU slot; current status HOLD for
new default policy until actual verification. Root owns all release
decisions. No main or deployment.
