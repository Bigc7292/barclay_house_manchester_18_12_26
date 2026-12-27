# Conditional furniture fit and review gates

## Source-only acceptance
- Trace every visible furnishing symbol individually. Treat hidden geometry, height and finish as illustrative unless supported by independent evidence.
- Preserve the approved chair seat depth. A partially occluded plan symbol may be assessed against the union of its visible outline and the actual tabletop projection, without extending past the existing collision union.
- Validate emitted components, including height-clipped geometry above the tabletop underside, chair-to-support clearance, pairwise separation, closed geometry, winding, UVs and exact source transforms. Do not resize the collision body or erase a failed path.
- A small round table can use a bounded original bevelled mesh within the traced footprint, with independently verified licensed image maps. Recheck actual exported triangles and texture bytes, not labels or proposed bounds alone.
- Share reusable donor geometry and textures only when licensing and actual instance transforms are verified. Retain prior versions, original inputs and deterministic generation/validation receipts.

## Composition and release
- Keep original fitted parts byte-identical. Add independent owner parts with strict role/hash/active node and primitive identity checks. Validate the actual loader graph, texture dimensions, full scene bounds and renderer pass accounting separately.
- Local source tests and HTTP/CSP checks are not browser visual acceptance. An owner-review draft explicitly labels conditional assumptions; native raw orbit/zoom/reset, visual inspection, fixture and walking tests, measured device performance, access protection and rollback remain separate gates.
- Do not expose private source plans, source receipts or unlicensed materials in a public build. No production change is made by this method documentation alone.
