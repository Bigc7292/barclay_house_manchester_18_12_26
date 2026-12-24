# G.12 bedroom passage review (25 Dec 2026)

Base: `7969ff1bb8d75d60ad97caf82e36a1812dde9bb2`, exact G.13 walkthrough checkpoint. No model, furnishing, material, layout, exterior, other unit, production, interaction state or default behavior is changed. Opt-in query `g12BedroomPassageReview=1` only, within G.12 walk presets and both endpoints inside one of two bedroom approach rectangles.

## Reproduction and evidence
The existing G.12 model can render both bedrooms but ordinary walk movement cannot cross either approach from the lobby. A local browser evaluated the actual scene builder, loaded the furnishing donors and inspected 257 collidable meshes (no failed/pending requests or page errors at sampling). Analytic walls alone admit both routes; adding the visible furniture bounds closes them. On the 50 mm sweep grid with original wall/furniture/closed-door/12-ray checks, the closest reachable point remained 1.005 m from bedroom 1 and 1.141 m from bedroom 2. Individual diagnostic exclusions identify the TV console plus wardrobe at bedroom 1, and desk at bedroom 2; exclusion is not a proposed fix.

The original 0.36 m wall / 0.34 m furniture circle and 0.38/0.30 m forward rays are more restrictive than these modelled passages. A coordinated review-only profile, 0.28 m on bedroom 1 and 0.30 m on bedroom 2, with 0.18 m lateral rays and correspondingly bounded forward extensions, allows the narrower avatar footprint without removing a single obstacle. Both endpoints must be in the same convex zone; all other locations retain exact original clearance. Fridge sweep, real world geometry, visibility checks, closed-door rays and collision masks remain intact. Model geometry is not a certified field measurement.

## Validation
- Actual source-built scene with loaded collidable meshes, original versus candidate helper, 50 mm axis-aligned grid using original swept collision and all 12 mesh rays: both directions for each bedroom reachable with review flag; baseline entry unreachable for both. Grid path exists, not a claim of easy manual navigation or device performance.
- 24/24 focused tests (G12 gate, boundaries, solid screen and desk, existing G13 sit/stand and walk regressions). TypeScript check with existing ambient `vite/client,google.maps` types passed; unqualified tsc's Maps namespace errors pre-exist.
- No production deployment. Browser walk validation remains pending until actual movement is measured; do not claim owner approval or remodel other apartments.
