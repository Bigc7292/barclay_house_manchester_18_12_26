# Entrance lower-pillar V3 final isolated review gate

**Mechanics PASS; V3 recommended for user visual review. NO-GO production/PR promotion.** V3 actual fuller relief fixes V2.1 occlusion. No claim of photogrammetric exact likeness or measured carving depth. Local same-device link http://127.0.0.1:5376/?space=building&preset=entrance&tod=noon&model=project&externalReview=1. V2.1 5375 and pre-pillar 5374 remain separate, serving exact earlier compiled artifacts.

## Integration and preservation

One canonical mesh35 primitive1 triangle mask removes exact 6264 obsolete ornament source triangles (source unchanged, contiguous ordinals 192..3323 and 3516..6647; original 8052), preserving all others and original index order/vertex data. New independent overlay 31696 tris (+25432 net), 1,218,420 B; SHA `13af0a9c6848aa6f6b1a3288bbb12f84fecaffce11ef082553ec16dea569a0b3`; manifest SHA `42307ee4a41acce6f483d64947cd71c2fe708075de72d16845a1f04f5d89e7eb`. Only isolated opt-in manifest/asset and specific test added. No runtime logic, Maps, Cline, production, source UV0/normals/roughness/AO, or lock changes. Independent compiled parity: 501/501 old non-code assets identical; V2.1 vs V3 502/502 paths and sole changed byte hash is new overlay. All 6 manifest assets match SHA/size, all 5 protected assets match source/compiled. `candidate-v3-dist-asset-parity.json`, `v21-v3-compiled-parity.json`.

Full test suite 80/80 passed; explicit existing `tsc --noEmit --types google.maps,vite/client,node` passed (standard tsc lacking ambient google maps types separately pre-existing limitation). Vite production-style static build passed. No compiler config edits.

## Reference and actual browser findings

FrontArch diagnosed retained side rails partially occluding V2.1 new carved surface; sample of 1110 rays had only ~0.8% relief ahead of highest retained rail. V3 fuller new geometry within prior ornament envelope increased to 96.2%, 99.9% ray coverage. Pendant 180 ray sample median z 1.276→1.309m, below previous relief envelope maximum ~1.353m. No new medallion or boss changes; same mask and triangle count; exact metric evidence FrontArch folder `entrance-pillar-review-v3/`.

Actual fixed Entrance, deep zoom and oblique in Noon and Night show visible continuous carved reed bundle, collars and wider crossed shoulder leaves with base seated. Fuller relief replaces V2.1 scratch-like motif. Outer pendant reads more sculptural. User-marked repeated beads gone; original lions, arches, door, inscription and glazing held. Real photo existing source informs motif placement, not precise carving depth and obscured terminal. Material still model-based, not scan. Existing arch shoulder blemishes remain unrelated. No broad lighting or geometry issue introduced; further user visual acceptance needed.

Actual `externalReview=ready`, `externalLoad=2` verified on paired V2.1/V3 recordings. Scope: Entrance Noon/Night (fixed, zoom, deeper zoom, oblique), Front Noon/Night, Roof and Canal Noon. 10 model responses per visit. No WebGL/shader/model errors (local favicon 404 only; external fonts deliberately blocked). V2.1 full G13 share and CDP pinch PASS; V3 changed only frozen independent ornament geometry, so these tests not needlessly repeated in targeted V3 run. Maps 3D and physical phone/cellular not verified. Native Maps restricted separately, unchanged source/assets.

## Actual same-fixed-camera V2.1→V3 visual difference

1360×850 pixels, RGB max channel difference >2; no survey claim.

| Preset | Noon changed | Night changed | Notes |
|---|---:|---:|---|
| Entrance | 12,865 | 11,736 | 57/1 outside lower-pillar ROI, max outside 5/3 |
| Front | 556 | 542 | Sparse raster variation outside doorway 92/100 |
| Roof | 120 | Not repeated | Sparse visible frontage, no broad roof change |
| Canal | 42 | Not repeated | Sparse raster variation, no broad rear change |

Evidence: `pillar-v3-pixel-diff.json`, `v3-pixel-diff-*.png`; raw screenshots and JSON `entrance-v3-paired-2026-12-22T11-59-12-768Z/`. Contact sheets `entrance-v3-AB-noon.png`, `entrance-v3-AB-night.png`, `entrance-v3-detail-photo-comparison.png` (actual photo perspective differs). Original bead relief vs V2.1 in earlier `entrance-detail-photo-comparison.png` and V2.1 report.

## Focused same-profile actual hardware orbit

One V2.1 and one V3 sample on same laptop/private Chrome with Intel Iris Xe ANGLE D3D11; 1.2s rAF during CDP input drag. V2.1 60.94 vs V3 60.45 FPS, scene marker 2.157/1.788 sec, marker+2RAF 3.562/3.659 sec; both orbit PASS. Both actual warm asset requests 10/10 HTTP 304 (2,729 bytes headers only, zero payload retransfer). Small n=1 focused test: no material performance regression demonstrated, not proof hosted/cellular speed. Warm roof V3 had isolated ~15s outlier, not comparable to others; no causal performance inference. Prior V2.1 alternating hardware runs and full control checks documented separately.

## Final disposition

V3 preferred review candidate over V2.1. Still hold for Colin's acceptance and broader exterior reconstruction/evidence gates; no PR promotion, no push, no publish. All five protected assets exact, all three local private previews retained. Production remains external to review; rollback anchor unexecuted. Final missing Condition-2 sheets 12982-14 Rev D, Material Schedule Rev B, 12982-2060 P5, physical-cellular and Maps 3D native parity still unresolved.
