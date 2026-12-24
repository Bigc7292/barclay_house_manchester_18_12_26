# White-wall render tint — QA matrix (2026-12-24)

Problem: side/rear/canal render walls read bright white against the warm
stone front; reference photos show grey-beige near the stone.

## Change (diffuse tint only; no geometry, texture, lighting or GLB change)

| Surface | Materials | Daylight tint (linear RGB) | Night |
| --- | --- | --- | --- |
| Side/rear render | `Concrete_block`, `Concrete_block.001`, `Inferred painted masonry reveal` | `[0.78, 0.74, 0.66]` | exact original (×1) |
| Canal render | `MAT_Canal_Render` (own kind, split from render) | `[0.76, 0.67, 0.54]` | exact original (×1) |
| Canal casing shader | `Concrete_block` on `HERO_body`, canal-facing only (`facingCanal`) | `mix(render, vec3(renderLuma), 0.35) * vec3(0.89, 0.87, 0.84)` (was 0.65 × `vec3(0.85, 0.87, 0.89)`) | shader unchanged in effect at Night diffuse |
| Program cache | rear render finish | `barclay-rear-render-v3` / `barclay-rear-render-v3-canal` (was v2) | — |

Applied identically in both masonry paths for parity:
`src/three/exteriorMasonry.ts` (standalone) and
`src/three/westCornerMasonryReview.ts` (west-corner review; pinned SHA-256
in `westCornerReviewRoute.test.ts` updated to the new file).

## Preservation

| Item | Evidence |
| --- | --- |
| Front limestone / faience scales | Unchanged: morning 0.37/0.41, noon 0.31/0.35, golden 0.35/0.39; asserted in `exteriorMasonry.test.ts` + `westCornerMasonryReview.test.ts` |
| Oriels (faience) / carved entrance relief (limestone) | Same classification regexes, unchanged; noon front + entrance screenshots show warm stone, no repaint |
| Plinth weathering | Rear-shader `plinth` term byte-identical; asserted in `rearRenderFinish.test.ts` |
| Night | All kinds ×1, exact colour restoration asserted behaviourally; night overview screenshot unchanged in character |
| Glass / mullions / roof / cavity test material | Untouched, asserted equal to original at every time of day |
| Texture / normal / roughness | Preserved on tinted materials, asserted |

## QA matrix

| Check | Result |
| --- | --- |
| Targeted tests (exteriorMasonry, westCornerMasonryReview parity, rearRenderFinish) | PASS 5/5 |
| Full test suite (`node --import tsx --test src/data/*.test.ts src/three/*.test.ts src/utils/*.test.ts`) | PASS 153/153 |
| `npm test` wrapper | HOLD (environment): `scripts/prepare-map.mjs` needs `assets-handoff/barclay-3d/materials/ashlar-color.jpg`, absent from this snapshot; suite above bypasses only that prepare step |
| Lint (`tsc --noEmit`) | HOLD (pre-existing): 37 errors, all missing `google` namespace types in GoogleMap3DSurroundings/NativeBuilding/nativeReplacement; zero in batch files |
| Build (`vite build`; `npm run build` blocked by same prepare-map asset) | PASS; bundle contains canal tint, v3 cache keys and canal shader vec3 |
| Screenshots, local preview of built dist, Noon | Overview / Front / Entrance / Canal: walls warm beige-grey, front stone and oriels preserved, no page errors |
| Screenshots, Morning / Golden / Night / phone width (Noon) | Captured in the same session set; Night character preserved |
| Maps 3D visual parity | HOLD: native Maps asset unchanged by this batch; not visually verified here — do not claim Maps parity from Building screenshots |
| Colin visual sign-off | Pending live check |

Screenshots (local, not in repo): `~/workspace/barclay-takeover/whitewall-shots/`
(`overview-*.png`, `front-noon.png`, `entrance-noon.png`,
`final-canal-noon.png`, `final-overview-noon.png`, `final-overview-night.png`).
The `final-*` set was shot after the canal tint/shader edit; the earlier set
shows the render tint only.

## Release / rollback

Tint + canal split landed on `main` in `4b49bf1` (rollback `9c7b459`).
The follow-up cohesive commit adds the canal casing shader, parity/rear
tests, the west-file hash pin and this matrix; its rollback is `4b49bf1`.
Reverting both restores the exact prior appearance (Night was never changed).
