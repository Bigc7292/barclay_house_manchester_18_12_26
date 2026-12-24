# G13 seat-only exact canal wall collision proxy review

## Measured failure

The local diagnostic of the opt-in G13 modern dark-linen sofa recorded a genuine trusted Walk and explicit Sit action at world camera approximately (-7.512844, 0.85, -1.048247), heading -59 degrees, FOV 70. All 60 relevant lounge asset transfers had completed. The original far/lateral intent guard accepted the click, but the route failed without moving the camera.

The one-shot local trace recorded 42 entry candidates: seven strict-guard rejects, 20 standing-entry clearance rejects, 15 bidirectional ordinary Walk/sweep passes. Those 15 candidates evaluated 1080 contact arcs. Of those, 285 correctly rejected arm projection; 795 all rejected the same lower masonry mesh under `Wall_ext_north_canal` at the forward contact endpoint. No ordinary ray or ordinary movement rejection. All contact arcs refused.

## Exact geometry and correction

The collidable source `addWallBox` for the first canal window lower masonry is an actual BoxGeometry on a yawed wall transform, not an axis-aligned solid. Authored wall openings t=.04..17, thickness .30 m, base-to-opening .85 m, world horizontal center (-8.2365,-2.5302490655), oriented half-extents (1.2590424666,.15), yaw .26376123 rad. The old duplicate world AABB projected extra width toward the sofa: half-extents (1.25460706655,.47306186708). The actual rejected contact waypoint (-7.897009,-1.752053) had +34.866 mm penetration against that AABB, despite 349.793 mm extra clearance from the real rotated box at unchanged .34 m radius.

The fix retains the same mesh as a precise OBB in explicit G13 seat-only obstacle collection. It checks the exact direct parent, actual BoxGeometry local dimensions, world center and rotation-only matrix basis against the authored wall/opening signature; uncertainty retains the original AABB. No physical mesh/material change, no other wall substitution and no change to ordinary Walk analytic wall boxes, furniture boxes, raycasts, or collision radius. The authored full continuous oriented wall proxy (thickness .36 m padded) still covers every corner of this exact .30 m mesh, including positive wall intersections. All other seat obstacles are unchanged.

## Evidence and HOLD

An offline replay of the genuine captured 402 contact / 421 standing obstacle proxies and 15 accepted ordinary bidirectional lanes changed only the measured lower-masonry proxy. Old plan null; new plan has a 0.107703 m ordinary standing route, 55.385 mm entry clearance, 50.707 mm minimum contact extra clearance and 144.319 mm slide clearance, all reverse checks passing. This is captured-state replay, not actual fixed browser proof. The private full obstacle log/recorder are not included. Committed focused source test reconstructs the authored BoxGeometry and fixture, verifies all vertices, rotated tangency/real collision, old AABB rejection, corrected path and reverse, and fail-closed mismatched transform. All other existing seating and linen checks remain intact. Actual trusted Sit/Stand and restoration still require a fresh browser review; no production promotion.
