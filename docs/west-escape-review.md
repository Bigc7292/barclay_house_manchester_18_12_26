# West-side fire-escape review

This optional build adds only the west exterior steel stair in [ManchesterHistory photo 1](https://manchesterhistory.net/manchester/tours/tour7/barclayhouse1.jpg). Colin confirmed that the pictured side stair is still present. This is his site observation. The [November 2020 E06 Rev C existing west elevation](https://docs.planning.org.uk/20210803/27/QKTOMYBCKT600/vod0la4p589doki3.pdf) does not draw it and gives no removal note; E08 is the east side. The [2026 contractor aerials](https://www.enviroplyroofing.co.uk/case-study-barclay-house/) don't resolve the exact west wall. This is not a dated survey: projection, rail detail, finish and ends are visually fitted.

The west stair is separate from the historical [rear stair in photo 2](https://manchesterhistory.net/manchester/tours/tour7/barclayhouse2.jpg). It crosses two west glazing groups nearer the canal. Six flights run between four existing model sill bands. The lowest visible landing is modelled; no connection from it to the ground was inferred. No features were added to the canal/rear wall or the street front.

## Verification and rollback

- Run `node --test scripts/west-escape.test.mjs`.
- Open `?space=building&preset=west-stair-review&tod=noon&westEscape=1` on the protected review branch. The generator writes a distinct `heritage-west-escape.glb`; the source and ordinary built GLBs are never overwritten by the review step. No environment flags, existing routes, or Maps assets change. All original vertex/index/texture bytes and GLB node/material/mesh records are kept.
- The appended mesh uses core glTF with authored vertex colors. It has no sidecar row. The standalone renderer skips only that exact named and tagged mesh for legacy AO indexing; other meshes continue using their existing bake. This is not a new building-scale lighting bake.
- No Maps mask, placement, original imagery, roof, basement, walkway or player collision changes. Standalone context and water bounds are calculated from the original geometry. Maps never selects the opt-in review asset. If there is a separate future request to put the stair on Maps, compare Project and Google Original in WebGL first: older imagery could have overlapping geometry.
- Compare an equivalent west/upper-oblique camera, then stock Front. At west, count six flights and check close against window and masonry bands; at Front, keep façade and opening geometry unchanged. Verify selected imagery toggle and no stale exterior AO on the original meshes.
