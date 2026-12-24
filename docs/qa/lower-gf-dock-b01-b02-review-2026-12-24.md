# Lower Ground Floor dock: B01 / B02 review canary

Base: exact production e727dfc0e8ca35cb963ab3d84c31d543e690a9c1. This change is local, scoped to the Lower Ground Floor only. No assets, rendering, camera, joystick pointer logic, exterior or normal typical-apartment layout have been changed.

## Reproduction and root cause

* B01: 390x844 G.13 Walk, compact Professional dock. Previous viewing point x=-74.75; Expand x=-46.75; both offscreen and center hit=false. Evidence: mobile-g13-initial.jpg from 2026-12-24 live functional audit.
* B02: 1280x720 G.13 Walk, expanded Professional dock. Toggle Door (E) rect [126,497.5,133.75,30.5], center hit=false, covered by dock's SPAN truncate. Evidence: laptop-g13-initial.jpg. Desktop 1440x900 label was also partially hidden, though center hit=true.
* Existing responsive compact wrapping and measured Walk clearance were gated to the typical two-bed route only. Lower GF Walk HUD used a fixed bottom offset.

## Candidate

Append &lowerGfDock=1 to the existing Lower GF route (or ? if the URL has no query). Example: /?space=lowergf&unit=g13&preset=g13_lounge&walk=1&tod=noon&mode=pro&model=project&lowerGfDock=1.

Independent canary; absent, =0, malformed or repeated flag preserves baseline. Re-open/reload with the rollback value. Typical interiorDock flag remains unchanged and independent. The existing URL serializer preserves the canary query. No global CSS selector changes.

Compact dock can wrap to the available width; expanded dock capped/scrollable on phones and short landscape, with sticky header and visible Minimize. Lower GF Walk control bottom follows the actual measured dock top (8px gap), preserving the established minimum offsets in ordinary tall layouts. The observer measures the main viewport and dock, handles viewport resize, and removes its property/listeners on exit, hidden UI, or tour. Safe-area insets apply only to Lower GF dock/Walk control placement. Z-index, click handlers and routing unchanged.

## Verification

Focused tests: 4/4 candidate and typical baseline, including flag isolation, malformed/duplicate rollback and measured gap for portrait, laptop, desktop and landscape example geometry.
TypeScript: pass using --types vite/client,google.maps (baseline tsconfig does not include installed ambient Google types).
Vite direct compile: pass; isolated sparse worktree excludes public assets/map generation, so this is compile evidence, not an asset-complete production build or visual gate.

Actual renderer acceptance remains HOLD, coordinated by root on exact integrated candidate:
- 390x844 portrait: compact previous / next / expand / all tools hit and route/scene change; expanded scrolling and Minimize, room/unit buttons including G11/G12/G13; joystick, turn and Toggle Door unobstructed, touch gestures release correctly.
- 844x390 short landscape: repeat compact/expanded and safe-area/hit checks.
- 1280x720: expanded Toggle Door center and full rectangle above dock, test Door near actual door rather than lounge.
- 1440x900: ensure controls remain usable and no overlap.
- Switch between orbit and Walk, room/floor switches, hidden UI or tour, viewport resize; clear CSS property when disabled. Confirm normal typical two-bed, Building, Maps and canary rollback unaffected (Maps only if separately authorized).
- Capture same-route before/after and relevant console/network/camera proof. No production promotion until visual approval.
