# G13 final walkthrough review integration — 2026-12-25

This is a reversible opt-in review, not production approval or an as-built interior specification. The exact prior combined checkpoint `a15303e0e5876cbb33396b6bc8e7b200a3401098` is preserved as the parent/rollback. No exterior, shared building shell, basement, other unit, drawings or paid services changed.

## Combined source checkpoints
| Area | Source checkpoint | Review switch |
| --- | --- | --- |
| Sculpted sofa and retained seat/TV | `9c1eb4b11a96e03a1f54aff2adf75eaf0afb1624` | `g13SculptedSofaReview=1` plus existing modern/linen/dark/soft switches |
| Bedroom pillow loft and fluffy throws | `7c8666f535420f4f3b22feadfd1b4f46de3a1950` | `g13BedroomSoftReview=1` and `g13BedroomStyleReview=1` |
| Independent Bedroom1 wardrobe leaves | `6598d7e002548dda4d54b60a9dfe1673a80fdc32` | `g13WardrobeReview=1` |
| Fridge and freezer independent eased doors | `44c03535e7a744f2aadc162ddde3bb2a4c7e09b6` (includes `dc2a590031dcf43cd6e8eead8ada1d1db69b9877`) | `g13FridgeReview=1` |
| Proposed walk-in shower alternative | `222415b01910f56715aebdbe92e56934e6dd1d72` | `g13ShowerReview=1` |

Merge review retained all source resources, flags, scoped exact furnishing identifiers, wardrobe/fridge physical obstacles and UI state, independent control buttons, existing seat/TV/door/inspect/measure/camera flows and async texture caches. Only the three documented CC0 bedroom textile image maps were added; no new raw photo/model or private research capture. Existing coffee oak and scanned linen are reused.

Scene setup persists through room navigation. The exact canonical selected G13 known-room initial-route gates for wardrobe and sculpted/soft sofa now permit the model to be mounted when starting another G13 room without rebuilding the scene; existing legacy query-only soft Lounge canary remains available and the sculpted variant still requires exact selected G13 identity. The wardrobe HUD and interaction remain Bedroom1 only; fridge controls Kitchen only; seat/TV controls retain existing Lounge scope. Shower gate already requires known G13 initial preset and query match. URL serialization starts with current parameters, retains review/rollback switches via existing standalone hygiene and updates room state using existing history replacement. No navigation or URL implementation changed.

Wardrobe sweep caches are separately invalidated on external async asset mount and architectural door movement (not own leaf frames); toggle forces fresh boxes and each animated step uses the current external obstacle cache plus walking-camera guard. No actual collision/animation or quality claim is made from source alone.

## Review route and rollback
Use exact review switches on a selected canonical G13 route:
`?space=lowergf&unit=g13&preset=g13_lounge&walk=1&tod=noon&mode=pro&model=project&g13ModernSofaReview=1&g13LinenReview=1&g13DarkLinenReview=1&g13SoftSofaReview=1&g13SculptedSofaReview=1&g13CoffeeStyleReview=1&g13MediaStyleReview=1&g13GroundingReview=1&g13Seat=1&interiorHud=1&lowerGfDock=1&g13BedroomStyleReview=1&g13BedroomSoftReview=1&g13WardrobeReview=1&g13FridgeReview=1&g13ShowerReview=1`

Omit the individual new flag to restore that prior appearance/interaction (fresh reload), or use exact parent commit for overall rollback. No default release. Existing optional local authorized audio is untouched; actual QA uses silent procedural TV and no external audio.

## Evidence gate
Focused combined source tests: 44/44 PASS, ambient Vite + Google Maps TypeScript noEmit PASS. Full existing suite after adapting two exact callback-source assertions to require both original seat and new wardrobe revision updates: 259/260 PASS. Sole unchanged baseline failure is westCornerReviewRoute exact exterior package hash (actual f4a2671c..., expected 2e9a0ca6...); no exterior files staged. Independent full staged source review found no new hard source blocker. Source-only tests cover geometry/identity, exact opt-in, collision guards/revision refresh, independent opening state, seat source regressions and query hygiene. These do not substitute actual loaded-geometry control, visual, movement, performance and device checks. Actual gating: matched relevant local asset identity, real hardware and camera, independent native clicks/accessibility, both leaves open/close, visible cavity/wardrobe content, animation settle and collision/egress, actual Sit/Stand and TV restore, matched sofa and bedding composition and shower access. Physical mobile and owner visual approval remain required. No production promotion.
