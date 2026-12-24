# G13 modern coffee-table style study

Status: opt-in, source-tested prototype; **not approved for production or verified as-built**. Official property marketing photograph is a style reference, not a dimension survey. No property-photo pixels were copied into this asset.

- Entry: direct G13 preset and exactly `g13CoffeeStyleReview=1`. Absence, zero, encoded/duplicate parameters or other presets keep the prior CoffeeTable_01 donor and existing behavior.
- Only `g13_ctable` is replaced; existing world XZ anchor/yaw, `Furn_g13_ctable` parent and 1.139756 × 0.387246 × 0.720 m fitted render envelope remain. These are dimensions of the previous model, not measurements of the apartment's furniture.
- Thin rounded rectangular top, slim black satin frame; dimensions of the top/legs are authored visual choices confined to that existing envelope.
- Exact existing rug receiver supplies +0.015 m grounding once (independent of optional legacy grounding setting); the loaded legacy path remains unchanged. Ordinary Walk has no added or removed collider. Deliberate seat-path obstruction detection still traverses visible named furnishings; the full-footprint top lies in its height filter.
- The raw scan is sampled at real one-metre tile scale, long grain along the top. Only the new top has a new material. The three map images are applied together or the illustrative scalar oak material remains. No network requests for them with the flag off. No copied donor, plan, photo, other-unit, geometry-shell or exterior change.
- Visual gate: matched same-build, same pose G13 actual WebGL off/on screenshots, requests 0→3, check rug contact, no furniture intersections, camera/Inspect/seat route and rendering performance. Revert flag to recover. No other unit needs to be visited for this study.

## Oak Veneer 03 provenance

Provider [Poly Haven asset](https://polyhaven.com/a/oak_veneer_03), author Jenelle van Heerden, [CC0 asset license](https://polyhaven.com/license), [official metadata](https://api.polyhaven.com/info/oak_veneer_03), [official file manifest](https://api.polyhaven.com/files/oak_veneer_03). The listing confirms a 1 m wide material; API dimensions 1000 × 1000 mm. Original CC0 provider maps, not the website's protected example renders; capture workflow has not been independently verified. The material is smooth pale oak with horizontal grain, a plausible style match rather than literal matching to an unknown finish. Files unchanged from provider. Three JPEGs are 1024×1024; total 1,645,895 bytes. Color is sRGB; GL normal and roughness are linear. No AO/displacement or additional downloads in browser.

| Public asset filename | Bytes | Provider MD5 | SHA-256 |
|---|---:|---|---|
| oak_veneer_03_diff_1k.jpg | 577314 | c6b42ce1605db4e9479f87ddc1e02529 | 5107c0400b3ceb551b2d9d3200460efc0509b543dca04be891a49869795d6ed7 |
| oak_veneer_03_nor_gl_1k.jpg | 278961 | fe6f0f1ee82d527f49b56a56bbe1ee73 | f933166a6a3d3dff1dc671b4b93a3a19598c798b621f65bfe5d9bb37ab437ee4 |
| oak_veneer_03_rough_1k.jpg | 789620 | 82a5dea41cd0f64b9f9de1109a2403f6 | a681ab188a9066528dce5003dd5ddd00070f762101719aefa2172ee7f8a124d0 |

Focused test command: `node --import tsx --test src/three/g13CoffeeStyle.test.ts src/three/g13Grounding.test.ts src/three/g13ModernSofa.test.ts` (12/12 source tests). Actual render, physical-phone and owner visual approval are pending.
