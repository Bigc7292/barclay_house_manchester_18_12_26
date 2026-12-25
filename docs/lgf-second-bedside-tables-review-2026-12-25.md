# G12/G11 matching second bedside tables: opt-in review

Owner requested a second matching bedside table on each side of the three pictured G12/G11 beds. G13 Bedroom1 already has two; G13 Bedroom2 and accepted G13 bedding not edited. Existing beds, wardrobes, existing nightstands, and all existing room/other-unit assets unchanged. This branch follows verified original scan duvet/pillow alternative docs 2d444f6; original alternative remains separate review. No default or production. 
Review flag `lgfSecondBedsideReview=1` on selected unit (G12 or G11) named overview or room; combine with optional bedding review flag independently. Example `/?space=lowergf&unit=g12&preset=lgf_all&walk=0&tod=noon&model=project&interiorHud=1&lowerGfDock=1&lgfOriginalDuvetPillowsReview=1&lgfSecondBedsideReview=1` and unit=g11. Exact literal only, no duplicate/malformed, G13 not supported.

## Exact existing donor / positions and room clearance
Reuse original Poly Haven CC0 ClassicNightstand_01 donor, same documented same style and existing automatically fitted angled reading lamp (same asset, existing Lamp group interaction). Model fitted actual envelope 0.460 × 0.567120 × 0.343686 m; these are modeled asset dimensions, not surveyed actual site dimensions. No stretched/narrow substitute, matching same size/yaw, mirrored lateral about existing bed local orientation. Three verified placements from independent source geometry fit audit:

| Room | new xyz m | yaw | wall clearance | existing bed clearance | wardrobe clearance |
|---|---|---:|---:|---:|---:|
| G12 Bed1 | 1.128,-.7,-4.702 | .2638 |23mm|108mm|1.247m|
| G12 Bed2 | .673,-.7,-1.991 | -1.331 |24mm|251mm|2.487m|
| G11 | 8.906,-.7,-4.259 | -1.307 |23mm|149mm|4.283m|

Source audit using actual fitted bed/wardrobe/nightstand model bounds, room wall segments/openings and conservative free-walk disc sweep at r=.28/.34/.36m. None intersects source physical geometry; no additional connected-component split. G12 Bed1 existing largest entry free area 1.203/.832/.714m² unchanged by candidate; G12 Bed2 at r=.34 2.098→1.978m², G11 5.633→5.558m², no disconnect. G12 Bed2 nearby screen231mm, G11 screen287mm; actual accesses open gaps, not swinging doors. Wardrobe leaf source width .496m × fit .88012 gives max sweep including handle <.50m; nearest candidate to wardrobe1.247m. New tables use physical donor collidable=true, original existing tables/collision code unchanged. Existing known G12 Bed1 actual route from [2.0726,-2.6685] via [1.77,-2.20],[1.65,-1.65], into living [2.04,-.86] preserved. G12 Bed2 access currently unresolved in independent robot audit; don't classify existing blocked route as introduced by table. G11 route actual test still needed.

Exact original bed/nightstand record positions, room IDs, yaw, per-owner scale guard; if source layout changes, fail closed for selected unit. Source donor runtime guard exact single source mesh name, actual fitted dimensions, anchor/yaw and scale. On mismatch detach invalid new slot and remove its added colliders, no visible procedural placeholder or ghost collision. Existing furniture list not modified; append three new unique id records only selected unit. Existing donor cache used (no new source asset download). Actual new table and lamp loaded markers separate. No existing interactions removed.

Source tests after integration: 19/19 (previous 15+4 new) include exact scope, immutable original furniture, mirrored non-overlap with actual beds and existing tables, fail closed changed source anchors/scale/donor; TypeScript and production build passed. Actual before/after view and physical robot walk/collision check required before release. No claim current physical room dimensions beyond model.
