# G13 seat planner exact-decision broadphase review

The actual oriented-wall fix let a trusted G13 Sit action enter the disabled `Sitting…` state, but the prior harness timed out observing completion. The click-to-state observation took about 11.7 seconds, including possible render scheduling. The private captured-state CPU replay confirmed the synchronous exact max-min contact search is itself expensive. No successful actual Sit/Stand/restore claim yet.

## Changes

- G13 seat-only: for the existing endpoint and sampled body sweeps, use the enclosing world AABB of each existing rotated box to cull only obstacles mathematically disjoint from the segment AABB expanded by the unchanged .34m body radius. Preserve original endpoint tolerance and `walkMoveBlocked` sample predicates on remaining candidates; ordinary Walk and raycasts are untouched.
- Exact sampled max-min clearance must also consider distant boxes when no close box exists. For each segment, establish an incumbent by sampling the nearest bounding-distance candidate first. Prune only a separated box whose geometric lower bound (with conservative floating-point padding) is strictly greater than an already measured minimum. Overlap, ties, invalid arithmetic and uncertain candidates remain evaluated. Retain original 5mm sample positions, signed-circle distance arithmetic and half-sample conservative deduction; no reduced radius or acceptance margin.
- Prepared obstacle projection cache checks source fields; one synchronous planner invocation owns immutable standing/contact snapshots and memoizes identical world-coordinate slide checks and sampled clearance only within that invocation. Ordinary bidirectional walking callbacks remain live for each tested standing lane; actual transition and Stand rechecks create fresh obstacle data. Candidate ordering, tie-breaks, geometry, room scope, and safety thresholds unchanged.

## Exact captured-state replay (CPU, not browser latency)

Source checkpoint 74245 corrected geometry, actual 402 contact/421 standing box snapshots and 15 genuine ordinary bidirectional accepted entry lanes. Original corrected solver versus optimized source returned exactly the same entry and waypoint, 0.05070723829914757 m margin, 0.10770329614269027 m approach, same reverse result. Old uncorrected AABB returned null in both. Final paired run original 6367.492ms, optimized cold196.514ms; four warmed samples 122.291/145.538/143.332/161.156ms (median144.435ms). Across three original replay trials 6367/6830/11030ms (different host load), median6830ms. Uncorrected refusal case 165.007→50.631ms. Report estimates source CPU only; browser responsiveness, animation and final camera restore require actual trusted confirmation.

## Validation

240 deterministic randomized rotated/cluttered/far-obstacle scenes in both directions compare bit-exact sampled clearance and unchanged sweep predicates against the original implementation, including direct box mutation with a fresh call. Additional tests cover tangency, deep overlap, equal far minima, empty/invalid inputs, actual near source fixture, unchanged 20mm contact margin, blocked routes and safe reverse. All 23 focused tests and ambient TypeScript passed. No private diagnostic, asset or recording included. No default behavior, exterior, other unit, music or production changes.
