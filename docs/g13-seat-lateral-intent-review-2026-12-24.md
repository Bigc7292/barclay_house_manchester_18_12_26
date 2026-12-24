# G13 Review: narrow lateral Sit intent

Source-only child of the previously tested combined dark linen and short seating approach. No default scene, furniture geometry, collision radius, material, other room, audio or production changes.

## Why

The latest trusted laptop Walk test reached approximately (-7.49, 0.85, -1.05) and explicitly clicked Sit. The original strict guard rejected it, before trying the ordinary standing approach. Transforming that rounded pose into the current authored modern sofa coordinates gives x=0.868631, z=1.033240. It is 44 mm beyond the original 0.46 m lateral target limit, 40 mm beyond the sofa edge, and 0.686 m in front of the sofa (inside the original 0.34–0.85 m range).

## Scope and acceptance

- Only explicit Sit in G13 lounge Walk on the visible opt-in modern sofa may express lateral intent. Original strict direct/arc guard and front/behind/height/floor rules remain; lateral intent permits at most 0.06 m extra lateral distance and at most 0.06 m beyond the actual outer edge. It cannot initiate a direct contact or contact arc.
- The planner instead searches inward on the same cushion side, at most 0.20 m ordinary standing movement, into the original strict guard. Both ordinary Walk sweeps and all visible standing obstacle sweeps must pass both ways. A fresh strict pose, actual visibility, existing collision recheck, relevant floor checks and at least 0.02 m entry/contact extra clearance remain mandatory. The existing animated reverse route restores the original camera pose only if still clear.
- Exact rounded browser-observed pose is exercised with actual authored modern sofa parts and coffee-table/full-wall source bounds, ordinary wall and sofa collider radius plus directional ray checks. Broader private CPU proof of fitted source room meshes identified a 0.117 m candidate with approximately 49 mm minimum contact margin. This is a source proxy, not real browser proof.
- Tests retain strict rejection for the unchanged path without explicit lateral intent, and reject >=61 mm overrun, front/far/behind, low eye and blocked/reverse routes. This does not establish actual Sit/Stand success: browser must still verify the trusted action, movement and camera restore. The prior reviewed dark linen remains recoverable.
