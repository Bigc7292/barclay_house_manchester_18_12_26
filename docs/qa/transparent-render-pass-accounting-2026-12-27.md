# Exact transparent render-pass accounting — 27 December 2026

**Owner-review candidates remain HOLD. No production model or protected catalogue change.**

The glTF active geometry triangle/primitive count is not always equal to Three.js renderer.info draw counts. A source geometry count is an asset identity invariant; the draw counter is a rendering-work invariant. For the exact pinned r187 renderer, GLTFLoader maps BLEND to transparent and doubleSided to DoubleSide; the standard material has forceSinglePass=false; renderer.renderObject renders transparent DoubleSide back then front in two calls. Verify the actual active material owners, not dormant nodes, and account for each additional pass without tolerance or geometry mutation.

## Gold Plus Studio 4
Protected-scope source candidate passed 19 CPU/19 local HTTP and 10 denial checks. One native run initialized exact five roles/86 primitives, all 11 expected bitmap decodes, no observed errors/CSP and correct ceiling false. Raw initial renderer.info showed 105,800 triangles and 87 calls, versus the incorrect single-pass expectation 105,424 and 85. The test stopped before screenshots or orbit; browser/server cleanup succeeded.

Subsequent read-only exact source traversal identifies consolidated kit material 9, Glass clear aqua, alphaMode BLEND, doubleSided=true, on two active sole primitives: node21 fixed glass return/mesh17, node23 sliding glass door/mesh19, each 188 triangles. Only these owners draw twice. Predicted cutaway = 105,424 geometry triangles + 376 second passes = 105,800 triangles; 85 + 2 = 87 calls, exactly matching actual. Full shell = 105,820 triangles / 88 calls. Source geometry remains 105,444 triangles / 86 primitives. This is not an actual orbit or visible-furnishing pass.

## Diamond Studio 2
Exact protected-scope source and QA draft independently backed up; 18 CPU, 18 source HTTP and 10 deny checks. Exact source 112,792 triangles / 87 primitives. Same two distinct BLEND/doubleSided shower-glass owners, each 188 triangles; the TV glass is opaque and other active materials single pass. Predicted full fitted view 113,168 triangles / 89 calls; cutaway 113,148 / 88. No actual native run.

## Next verification
Predeclare the exact expected full/cutaway pass counts for the fitted wide-camera pose; close/frustum-dependent orbit views may differ and must be checked by actual pixel/camera/owner state, not a global relaxed count. Persist initial raw pose and decoded PNG BEFORE any post-render assertion, then check source identities, bitmap multiset, exact fitted-view draw totals, actual visible furnishings, trusted full-shell/cutaway restoration, drag/zoom, exact reset, credits, errors, and CSP. Neither source nor visual quality is altered to satisfy a count. Both driver corrections are pending a writable environment. Preserve immutable originals and all previous working owner links.
