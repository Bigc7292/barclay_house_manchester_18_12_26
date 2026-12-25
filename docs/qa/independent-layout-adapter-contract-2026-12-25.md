# Independent layout contract / neutral scene adapter v1

Contract and synthetic tests only. No real Bronze Studio 2 plan, geometry,
source image, dimensions, assets, rendered scene or floor assignment
included. Public base 13ec9fd27fea134a9cd644f9e628e9b3b407477d, verified
remote backup review/rollback-main-13ec9fd-2026-12-25. No existing
App/Building/Maps/LowerGF/standalone source or public integration.
Does not authorize remaining 29 layouts.

## Contract and stage gates
src/data/independentLayout.ts: parseIndependentLayout(json) and
validateIndependentLayout(unknown) return fully validated copied
typed value or issue path/reason, never partial geometry. Strict v1
keys, bounded finite numbers, unique stable semantic IDs, source
hashes, explicit metric frame (X right, Z down on source plan, Y up,
no true north). Pixel→meter map references original source size,
originPixel and metersPerPixel with recorded uncertainty. Trace
coordinates checked within 2mm rounding tolerance, not survey accuracy.
Source images remain private authorized originals; store evidence
separately, not public Git.

- Sources: SHA-256, kind, pixel dimensions nullable for nonimages.
- Perimeter: simple XZ polygon with source pixels and provenance,
  implicit closure. Computed polygon area distinct from marketing
  average. Never silently rescale to match marketing area.
- Walls: perimeter/partition/unknown, start/end, source endpoints,
  thickness/base/top nullable. referenceLine optional draft defaults
  unknown; clarify exterior-face, interior-face or centreline before
  any extrusion; symbol ink is not wall thickness. Require complete
  nonoverlapping perimeter edge coverage for eventual recipe.
- Rooms: enclosed or functional-zone polygons. Open-plan zones may
  overlap but enclosed rooms cannot; a zone never creates partitions.
  Floor and ceiling elevations nullable; no invented heights.
- Openings: parent wall ID, normalized t0/t1 span, vertical bottom/top
  nullable, room IDs or outside (outside only on perimeter), hinge
  start/end/unknown, signed swing radians nullable. Reject invalid
  references, overlapping spans, invalid heights and non-door swings.
  Geometry QA independently verifies adjacency and safe door approach.
- Fixtures: stable slot ID, owner room, category, positionXZ, optional
  measured footprint and source pixel polygon independent of unknown
  height, floor offset/yaw/dimensions/asset ID/collision nullable in
  draft. Approved logical catalog ID, not URL. Require resolved blocking
  status for recipe; furniture/appliance/sanitary collidable, decoration/
  light exceptions explicit. Actual final clearance remains QA.
- Entity provenance quality dimensioned/traced/estimated/unknown,
  source references, note and numeric uncertainty. Estimated evidence
  without uncertainty blocks recipe. Explicit uncertainties tagged
  2d/3d/qa/none blocking stage.

Stage1 can validate draft with unknowns; accepted2d requires no 2D
blocker. Stage2 requires separately reviewed vertical dimensions,
wall reference, floor/ceiling, opening details, asset choices,
calibration uncertainty and no 2d/3d blockers. Marketing area, average
unit area, actual measured area and source stroke differ.

src/data/independentSceneRecipe.ts fingerprints canonical validated
layout SHA-256, content/revision change invalidates receipt. The
createIndependentSceneRecipe(input,approval,catalog) gate emits immutable
renderer-neutral recipe only with accepted2d status, exact 3D-input
approval receipt bound to layout/revision/digest and trusted catalog
revision/allowed asset IDs. Refuses unknown/missing construction
inputs and SHA failure. Receipt must come from independently verified
owner-approval mechanism; this adapter is not authentication, caller
must never accept self-declared receipt from layout input. Recipe not
as-built, clearance, rendering or photorealism certification.
No Three imports, GPU, network, geometry or scene allocation.

## Future approved renderer lifecycle (not implemented)

Recipe becomes one independent local scene host keyed on approved
layout/revision/digest; never assign building floor from catalog.
Build floors/walls from approved geometry/reference and actual
openings, not from inferred room zones. Stable door/fixture semantic
IDs; no collision fallback disappearance. Existing barclayAssetLoader
normalizes source boxes/anchors and mountFurnishingSlot uses slot
ownership; future host may reuse reviewed asset normalization and
licenses, but not hardcoded LowerGF anchor/door/window logic. Cache
identity includes catalog revision and asset hash+fit/dimensions;
shared immutable master geometry/textures, per-slot transforms and
mutable material instances. Ref-count owned resources, abort stale
loads on scene change, prevent stale callbacks, dispose only owned
geometry/textures, render targets, listeners and timers. Keep old
approved revision immutable; rollback pointer rather than overwrite.

Batch only equivalent static opaque surfaces with identical material,
texture, UV, tangent and shadows. Preserve per-object identity,
interactions, real rays, dynamic hinges, reflectors and transparency
ordering. Existing LowerGF runtime point/shader guard is explicitly
scene+hardware-specific; do not apply to new layout by default. Start
stock renderer, benchmark authored scene and supported hardware
without dropping detailed geometry, shadows or lighting. Keep logical
light and TV handles, no guessed light topology or lux/fixture count.
Recipe lighting/materials explicitly not-authored for separate review.
Honest actual first frame, no fake readiness; asset failure retains
previous approved scene or clearly labeled fallback, never silent
unverified substitute.

## Independent QA gate / handoff

Independently verify source overlay polygon closures, wall/window/door
footprint and linkage, scale provenance uncertainty, physical boundary
reference; no fabricated scale from marketing symbols. No 3D before
owner accepts stage1 and separately resolves/accepts 3D inputs.

Physical QA: exact digest/catalog, all source assets verified and
rendered, matched cameras/lighting, no errors. Actual trusted
entry↔living↔bedside/wardrobe↔kitchen appliance↔bath and reverse, no
teleport, physical doors/hinges/collision and wardrobe interior pixels.
Native wall radius .36, furniture .34 (existing approved local
exceptions only), no arbitrary shrink, collision object IDs and
actual rays/sweeps. Tight threshold widths HOLD, not certified
accessibility. Measure meaningful first frame, settled assets, p95
input/render, GPU program churn, visual fidelity, no cuts; report
actual evidence, mobile/desktop, rollback. No public integration
before review. Seven synthetic CPU tests and ambient TypeScript
passed. No real pilot data, no 3D rendering performed.
