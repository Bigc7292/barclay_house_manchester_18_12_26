# Roof enclosure plan check on locked V3

HOLD geometry or appearance edits. This is a new numeric plan-only check, distinct from the earlier 0338ba6 seam/material HOLD. Base is V3 9ac6620. No source/model/runtime/production changes.

## Method and measured result

Used architect-supplied 12982/2017 Rev A, 30 July 2025 Building Regulations issue (PDF SHA-256 d007b03150b0639ea5adb9f3a532e3a48c21b52c80e459402d70d1aed4ac268f), and its existing 2700 × 1911 raster, AUDIT_ROOF_PARAPET_2026-12-22/2017-A-1.png (SHA E836641F00F2675323C04BCE10032A35ACEC27067E30BCAD72799F7D8D0C742C). This is a proposed plan. Manual outer-outline pixel picks: (822,875), (1006,875), (1006,926), (1111,926), (1111,1242), (822,1242). Approx grid 1/10 x=299/2000 across 37.442 m; A/G y=529/1637 across 24.381 m. Front outline y~1673. Accept ±0.2 m on linear comparisons due to line thickness, visual picking and datum interpretation; no geodetic or installed-geometry claim.

| Enclosure quantity | Drawing visual read | Native V3 exact geometry | Model minus drawing |
| --- | ---: | ---: | ---: |
| Outer bounding width | 6.36 m | 6.35 m | −0.01 m |
| Outer bounding depth | 8.08 m | 8.00 m | −0.08 m |
| Notch width | 2.31 m | 2.35 m | +0.04 m |
| Notch depth | 1.12 m | 1.15 m | +0.03 m |
| West offset, assuming grid 1 datum | 11.51 m | 11.55 m | +0.04 m |
| Front setback, assuming drawn street edge datum | 9.48 m | 9.55 m | +0.07 m |

Exact V3 native pack 6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03 decoded directly. HERO_roof_tower, node 33/mesh 32, sits in the front-frame parent stack; the table uses its local front-oriented X/depth, not world X/Z. Model top/bottom Y 23.931/19.781 m yields the inherited 4.150 m height; the plan doesn't establish it. The roof cap is node 102. Registered upper coping is **V3 node 141 / mesh 135**, Y 19.7705–19.9560 m, a modeled trim-band span of 185.5 mm, not a documented parapet or railing height. The earlier node numbers apply only to older assets.

## Photo gate and decision

Locally archived D. S. Pugh August 2026 canal photo (Geograph 8389611, SHA 9fb1f8f3b0336d3caebe8d157ed88e24142984c12b9bdc5b7de8747203614378) was inspected. Street-level obliquity and upper right framing do not establish the enclosure or a levelled coping profile. Prior Enviroply evidence is appearance context; an exact local copy of the cited September case-study frame did not resolve in the scoped project-name search. Not redownloaded; no new claim regarding that image. Neither the projected fall arrows nor edge-protection symbols permit inferred seams, parapet heights or rails.

All plan residuals are below the manual measurement allowance. Preserve registered plan, height/provisional flags and coping as-is; no diagnostic mesh needed. To reopen vertical or edge work: obtain an oblique or overhead dated completed-roof image showing the **same enclosure notch and two visible reference corners**, plus a levelled vertical section or measured coping/parapet dimensions. Treat 2017-A as proposal and verify registration separately from appearance.
