# Entry font loading diagnostic — 27 December 2026

Source inspected at exact production commit 3f5dd08ac830286e5d63409162d0fbb9048a3948. index.html blob ac50264618a6205f2c83171ed7e5fb82b3099207 loads an external Google Fonts stylesheet before the first app module, with two preconnects and display=swap. src/index.css blob 742232d8ba586b0e25eadaada01fd48e0b476083 sets Plus Jakarta Sans and JetBrains Mono, with native fallbacks. Do not replace the approved typography or change the model. This is a new candidate bottleneck, not a measured live startup improvement.

## Actual request and font evidence
Three fresh direct identity GET observations from the cloud to the exact external stylesheet returned HTTP 200. These include networking/response time, not browser paint or main-thread time.

| Sampled user agent | CSS bytes | Single observed request ms | Font URLs / declarations |
| --- | ---: | ---: | ---: |
| Linux Chromium 158 | 11,660 | 4,048.8 | 10 / 28 |
| Android Chrome 143 | 12,702 | 3,447.7 | 10 / 28 |
| iPhone Safari 18.5 | 11,810 | 1,971.4 | 10 / 28 |

All stylesheets have private max-age=86400 / stale-while-revalidate=604800, the same face families, weights, styles, swap and Unicode ranges. The source URLs differ between all three sampled agents, so the stylesheet cannot safely be treated as a single universal byte stream. Actual six Latin WOFF2 responses returned HTTP 200 (desktop 31,432 + 27,348 bytes; Android 30,372 + 21,068; Safari 31,340 + 27,272). Desktop and Safari fonts used public one-year cache; Android sample private one-day. These samples are not a full script/subset inventory or measured browser network waterfall.

FontTools 4.57.0 independently decoded all six. Same original names and versions (JetBrains Mono 2.211, Plus Jakarta Sans 2.071) and 1,000 units/em. Desktop/Safari report the same fvar ranges, while Android reports the narrower requested range (JetBrains 400–500; Jakarta 400–700). For the 229 common Latin codepoints, glyph IDs and decomposed outline topology are identical. Desktop/Safari outlines and advances at all requested weights are exactly equal in this CPU test, but their hinting prep and head tables differ. Desktop/Android at weight 400 matched exactly; for other requested weights 223 of 229 outlines have nonzero sub-font-unit differences (max 1.0 font unit). Jakarta mobile 139 advances differ at 500/600/700 (max 0.5 font unit). Do not convert this into a pixel difference or assume browser raster equivalence. Small numerical differences are enough to require actual typography/HUD parity; no universal same-file substitution is justified yet.

Both families are SIL OFL 1.1; exact license text/metadata from official Google Fonts and raw request, six font and decoded table/shape receipts were independently backed up privately. Assets were not committed or added to the app.

Primary sources:
- https://developers.google.com/fonts/docs/technical_considerations
- https://developers.google.com/fonts/docs/css2
- https://github.com/google/fonts/blob/main/ofl/plusjakartasans/OFL.txt
- https://github.com/google/fonts/blob/main/ofl/jetbrainsmono/OFL.txt

## Next isolated experiment
Compare real current application entry using native browser timestamps (stylesheet response, module evaluation, first actual renderer frame, FCP, font readiness, CLS and trusted inputs) with a strictly loopback-only nonblocking loading candidate preserving the exact provider URL, existing display=swap, original default path and no-JS/failure fallback. Do not preload all font subsets or change font art/weights. Capture settled typeface/HUD/viewport and all controls on desktop and mobile; reject late layout shifts, focus/control movement, failed font or CSS acquisition, changed settled pixels/layout, or worse input responsiveness. A deterministic delayed-font CSS fixture may establish mechanism only, not application performance. If measurements justify self-hosting instead, pin every relevant licensed subset and browser variant; complete exact actual raster/metrics parity before any provider/header or app changes.

No app change, browser render, deploy, or speed claim from this diagnostic. Keep the verified live rollback and prior code intact.
