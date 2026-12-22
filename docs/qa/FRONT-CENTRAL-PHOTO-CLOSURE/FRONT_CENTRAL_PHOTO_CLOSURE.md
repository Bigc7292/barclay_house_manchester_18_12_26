# Front central F2 coordinated geometry: additional photographic and exact overlap closure

Read-only isolated base dc2726bc3adfd25a71cf6f236c7fd1f2968d7f47 (V3). Prior 2eba3d234686d46ad66ea2065b0c43135893d37e retained. Exact stage/plain.glb bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4. Five protected hashes PASS; current 9ac6620 source/public diff against V3 empty. No model changes, masks, overlays, reference image pixels, GPU rendering, Maps, push or production.

## New photo independent check (conditional horizontal scale, not survey)
Verified actual stored reference filenames/SHA:
- front_left_full_elevation_slightly_tilted_to_avoid_construction_billboards.png 30b6ddc677db4cf6c5c2b86f5ca63077d1e03355324762dad6c8ef55a04d4261
- front_right_elevation_slightly_tilted_to_avoid_billboards.png ce0868c00fcb497a60da8d76695da2461f762a41552fd6d8e4c6234212fb57f6

Using both 1662x1239 images independently, digitized dark frame/visible aperture corners for F2 W/F2/15, /16, /17 (the row beneath paired torch and fan rosette). Projective rectification anchors outer aperture head and sill midpoints to x±1.884m, y0/1 normalized flank opening height. Pitch is the prior independent 2018 300/301A + existing E05-C + proposed 63J graphical register, not measured from the photographs. Source corners, 500 uniform ±2px perturbations at 2x crop scale, results and executable calculation in front-photo-rectification.json and measure.py. Perturbation intervals are digitizing sensitivity only, not systematic distortion/plane-depth/as-built uncertainty.

| Source | Left measured indicative visible width | Centre | Right | Centre head vs flank | Centre sill |
|---|---:|---:|---:|---:|---:|
| Left photo | 1.379 | 1.137 | 1.380 m | -1.92% higher | 0.9918 |
| Right photo | 1.338 | 1.132 | 1.370 m | -1.89% higher | 0.9940 |
| PD-D nominal structural | 1.389 | 1.151 | 1.389 m | not visible/glass height | not a sill datum |
| Existing locked generic glazing | 1.240 | 1.240 | 1.240 m | same top y12.428 | same y10.438 |

Observed centre narrower, and centre head about 1.9% of adjacent visible height higher, not lower. The approximately 2m modeled flank height would imply ~38mm higher only as an illustrative normalized conversion, not a new vertical setout. Thus the prior 35mm nominal projection conflict cannot be solved by arbitrarily lowering centre glazing. Crosshead has separate projection depth, not a proven physical intersection; need exact stone reveal and head/sill datum if moving anything. The 2018/2020 proposed approval drawings are not current as-built survey. 

Source references previously SHA-verified: 12982-300 to 302 Rev A (2018-09-11, 992206, 6d82fa7714ca3a299f300c18f1d50fd516957c7a38fead22104140274404f1f7); PD Rev D (21 Feb 2018, 992205, 8469484e24b9f203dfe8a4c73e75c8786401042816ccbbfe30b1edecc6f79b3e); Existing E05-C (760a067115b93b6dc345ab73fad8cd1cb70971efe2d863519e7c619b8a5880f9); proposed 63J (2019-05-21, 8c4aa42454a5191705cedd3c1cb0f695bd6b0a590ed72921efda9b738261a138).

## Exact newly demonstrated scope conflict
Direct binary decode stage mesh14/p0 glass, world transform converted to node13 facade-local basis. Five adjacent slab ordinal ranges [64–71,76–83,88–95,100–107,112–119], exact same y10.438–12.428/z0.12–0.14. Left adjacent old aperture x15.069767–16.309767 overlaps nominal /15 interval x16.2459–17.6349 by 63.867mm; right adjacent old aperture x21.338162–22.578161 overlaps /17 interval x20.0139–21.4029 by 64.738mm. These are projected rough-opening-to-old-visible glazing overlaps, not established 3D contact or actual new glazing boundaries, but incompatible with preserving the unchanged old adjacent seating and wall reveals while cutting new rough-opening outline. The old central crosshead mesh40/p0 y12.443–12.705, z0.34043–0.63947, nominal head using schedule2.040m anchored old bottom is y12.478: 35.00mm projected overlap; depth means not physical collision. Do not delete crosshead.

Exact whole-run dependency graph in source-overlap.json: each of target 12–15 maps across a chain of five old slabs (old indices1–5), centre target16 old6, mirror 17–20 similarly old7–11. Outer targets11/21 old0/12. At least five old slabs involved around three carved axes; resolving adjacent target definitions cascades to two 4-target/5-old chains. A genuinely symmetrical scope is at least nine central target groups and 11 old slabs plus exact boundary joints; safest full 11-target/13-old F2 register including both terminal adjoining oriels after coordinated approval. One-bay or three-axis proof with unchanged neighbor cannot correctly implement this; no isolated mask proposed. Prior grid patches remain intact.

Future minimum coordinated design: calibrated head/sill/rough opening vs visible frame seating and projecting stone moulding measured on exact revision/field survey; one common target axis register for 11 groups across full F2 plus upper/lower matching spandrels, torch pair rigid relocation only when alignment evidence confirmed; preserve existing fan/eagle and relief texture/UV attributes, true jambs and crosshead. Front masonry owner and Windows glazing owner derive non-overlapping masks and geometry together. Review exact old indices, clipped reveal faces, derivative UV interpolation, no old UV0/normals/roughness/AO edits, zero degeneracy, no overlap/backing holes, matched photos and oblique/Noon/Night QA. No widening remaining pillars or broad replication. 2026 approved 14-D/MS-B/2060-P5 RFI unresolved; upper facade survey not supplied.

Verdict HOLD actual change. New photo evidence validates narrower centre and confirms the setout mismatch, but no one-bay wall/window/carving scope is defensible under neighbor preservation.
