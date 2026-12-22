# Seeded-texture speed: independent actual compiled review QA
Same-device private Chrome, loopback 5398 production-mode Vite, 1360x850 desktop Iris Xe. Full review flag externalReview=1 baseline vs reviewSpeed=1 opt-in, no Google Maps traffic. Browser cache cleared between cold cases; shader/process cache persists after first-run.
Actual canvas flags externalReview=ready and opt-in reviewSpeed=ready. All 3 compact GLBs exact body sizes: 161848, 232240, 2571864 bytes; old equivalent requests absent only speed path, zero shared URI HTTP GET. Seeded original canonical verified bytes used. 10 model requests both paths.
| Metric | Baseline | Seeded |
|---|---:|---:|
| raw model body | 29,168,891 B | 22,784,039 B |
| first cold transfer incl headers | 29,171,891 B | 22,787,039 B |
| warm model header bytes | 3,000 | 3,000 |
| warm orbit FPS | 60.127 | 60.226 |
| forward cold marker +2RAF | 16.504s (first shader/cold GPU) | 3.988s (GPU warmed) |
| forward warm +2RAF | 2.329s | 3.206s |
| reverse cold +2RAF | 2.220s | 3.239s |
| reverse warm +2RAF | 1.972s | 1.850s |
6,384,852 byte reduction (21.9%) proven actual raw transfer. Local loopback timings do NOT establish improvement; first-run shader cold biases naive difference; second ordering shows minor mixed outcomes. Controlled bandwidth and physical device tests pending. Scene marker +2RAF proxy, actual screenshots and orbit evidence, not exact GPU fence.
Visual 8 pairs same camera: entrance, canal, east oblique Noon/Night pixel-identical (6/8). Front Noon 10 pixel differences max11/255 all at y405 x472–484; Front Night 1 pixel max3; no material/geometry drift visible. Existing held model defects unchanged. No new errors beyond favicon on cold. GO isolated optimization as verified lossless seeding experiment, not production or speed claim.
Evidence folder seeded-review-speed-2026-12-22T15-33-37-655Z, screenshots visual-*.png. Only safe report and renders may be archived, no private chrome profile/raw logs.

## Controlled bandwidth follow-up
One bounded actual rendered pair, same local 5398 and desktop Chrome device, after unthrottled baseline shader prime (+2RAF5.511s). CDP network emulation 10 Mbps (1,250,000 bytes/s), latency50ms; HTTP cache cleared per case, shared GPU/process warm. Not physical cellular. This is one pair, no median:
| Metric | Baseline | Seeded |
|---|---:|---:|
| raw bodies | 29,168,891 B | 22,784,039 B |
| final model resource completes | 28.499s | 21.874s |
| scene readiness marker | 28.548s | 22.528s |
| post-marker +2RAF | 29.276s | 22.630s |
Visible interactive scene proxy improved 6.646s (22.7% faster in this scenario), tracking 6.625s reduction in final network resource completion. Actual scene/opt-in flag ready, 10 model resources, no shared URI GET. Same cold payload reduction 6.385MB. Not proof of native Maps or production speed; no visual quality tradeoff. Screenshots throttled-cold-base.png / throttled-cold-speed.png in seeded-review-throttle-10mbps-2026-12-22T15-36-40-152Z. Archive safe report and render proof only, not browser profiles or raw logs.
