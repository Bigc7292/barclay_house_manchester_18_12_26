# Native dielectric correction and camera visibility — 27 December 2026

Gold Plus Studio 4 private partial review, exact V3 source tested on pinned Chromium 158.0.8127.0. Previous raw V2 rejected because its default fully metallic shell under indirect-only illumination was black. V3 changed only the verified implicit shell material's metalness from 1 to 0; original five GLBs, vertex colours, roughness, lights, model matrices, ceiling and camera retained.

Actual native V3: all five roles and original 86 source primitives, 11 exact active decoded image dimensions, 19 successful exact local HTTP requests, no page/console/CSP failures. Cutaway 105,800 rendered triangles / 87 calls, full shell 105,820 / 88, matching prior exact renderer-pass accounting. Trusted full shell, hide ceiling, orbit, zoom and reset passed; 698,880 RGBA pixels and complete initial/restored/reset camera pose exactly restored within V3. Actual orbit and closer captures changed 59,138 and 54,920 pixels respectively. Both browser and server closed. This is interaction and rendering evidence for static orbit only, not a speed or walkability claim.

| Same fixed view | Non-background pixels V2/V3 | Near-black fraction V2 → V3 | Mean sRGB luma V2 → V3 |
| --- | ---: | ---: | ---: |
| Initial | 39,245 / 39,245 | 94.42% → 0.196% | 8.01 → 190.36 |
| Closer | 72,747 / 72,747 | 90.01% → 0.184% | 11.82 → 185.55 |

Human review confirms black surfaces are resolved. The small initial framing and opaque near walls still hide important fitted furniture. The closer orbit shows blue sofa, dining table, partially visible bed and bathroom, but not enough for a useful furnished review at default view. **Furnished visual gate HOLD**, no protected delivery or production change. Do not treat the brightness observation as site lighting validation.

Next isolated camera-only candidate: preserve all five assets, exact shell correction, lights and controls. Derive an elevated dolllhouse angle and tighter perspective fit from exact full-model bounds and viewport aspect, testing actual corner frustum containment with margins, source geometry occlusion and reset. Do not remove walls or make photorealism claims. Human must inspect actual next native initial and closer captures for meaningful furniture visibility; full-shell view, orbit/zoom, exact reset and provenance stay mandatory. Keep previous V2/V3 raw evidence and source independently recoverable.
