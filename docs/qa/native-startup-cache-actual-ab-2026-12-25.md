# Native Maps startup/cache — actual production A/B/C gate (2026-12-25)

**Decision: functional PASS, performance promotion HOLD.** Keep current ordinary approved native =3 model and both speed experiments opt-in; no default change. Only this evidence document changes. Tested production ce011f956ea75a4bcf352360fb00c895344375cc, Vercel dpl_FkRoM35ESQy1MQeedGKrrDf7HHxc READY. Existing normal asset, old rollback and =1/=2 remain available.

## Method and integrity

One ordered A→C→B set, each in a genuinely fresh isolated Chrome context/process, actual laptop GPU, 1280×720 DPR1, same street/noon camera, no source or Google credentials/config change. Route base `https://barclayhousemanchestergf.vercel.app/?space=map3d&preset=street&tod=noon&model=project&nativeStartupTrace=1`; A ordinary; C adds `&nativeCacheReview=1`; B adds `&nativeStartupPerf=1`. Each cold native gate required exact `gmp-model-3d.src`, a new post-attach full decoded 34,290,216-byte SDK XHR and actual subsequent steady, removed startup overlay, then two RAF and screenshot. Trusted Building header click waited `[data-scene-ready="true"]` and verified old native unmounted. Trusted Maps 3D header click returned to same controls/camera with a fresh native instance and identical readiness gate, not a stale timing. No uncaught page errors. Each arm reported one generic cold 404 not attributed to the exact GLB; all model requests succeeded. No physical-phone or repeat median claim.

Own-origin deployed HEAD and range audit before browser: both exact 34,290,216 B GLB, same strong ETag `"d2b0f64fa57b27a04078052b70105efb"`, accepted ranges, exact 206 prefix 425,984 B SHA256 `c667d62930f2dfbf01fecc3288845a816b9f5edf18eb2143714587f272c677e7`; local generated whole files SHA256 `de38ef62b3d23a52389722be90d3f02f4a9fd341e74a8d01a5f3fd56906c4f26`. Ordinary HEAD/range stays `public, max-age=0, must-revalidate`; exact cache alias HEAD/range `public, max-age=31536000, immutable`; no wildcard headers.

## Observed results

Times seconds, include actual screenshot and two RAF. Transfer bytes from ResourceTiming (not decoded size). Each cold/warm full decoded exact 34,290,216.

| Arm | Cold Maps | Maps→Building | Building→Maps warm | Cold GLB transfer | Warm GLB transfer | Warm prefix transfer |
|---|---:|---:|---:|---:|---:|---:|
| A ordinary |28.99|14.12|16.93|33,864,532|18,428,204|426,284|
| C immutable alias |24.74|9.78|16.59|33,864,532|19,222,828|0|
| B bounded early range |25.43|12.56|22.86|33,864,532|18,968,876|426,284|

| Arm/phase | Attach→SDK full request start | SDK full XHR duration | Range duration | map-effect→preflight complete |
|---|---:|---:|---:|---:|
| A cold |16.967s|2.439s|90.9ms|142ms|
| A warm |9.566s|1.913s|45.2ms|57.4ms|
| C cold |12.405s|2.857s|125ms|150.5ms|
| C warm |8.775s|1.283s|2.2ms|46.5ms|
| B cold |13.881s|2.483s|120.2ms|40.8ms|
| B warm |12.517s|1.911s|171.7ms|178.2ms|

C warm prefix fromDiskCache=true CDP, transfer0. The SDK separately fetched full decoded model and still incurred >19MB transfer; no meaningful warm benefit over A and no full-body cache hit. B cold early range started852.6ms, verified984.2ms, map effect1449.2ms, consumed1489.9ms, one range only; B warm started38314.3ms, effect38326.1ms, verified38504.1ms, then consumed38504.3ms once. Early overlap is real; warm saves nothing in this pair. Both fresh post-attach full evidence gates remained genuine. SDK attach→full request starts 8.775–16.967s and eventual steady is another material delay; range handling is not the bottleneck. Different cold times include uncontrolled SDK/city scheduling and machine variability; one run per arm cannot establish a causal speedup or regression. Combined D not run because neither isolated arm shows material repeatable benefit.

## Visual acceptance and retained evidence

Every A/C/B complete native screenshot SHA256 is exactly identical within phase. Cold `d49f8e8adc08eca68b90a9890da27956d4cd4b775bbaa05dcaeb858ded59dc9d`; warm `d0911285a628122e661ea2e7d0e93600095a2bb65523bb704716c5245d4568d9`. Actual street front, city, roof, facade and controls preserved visually; contact sheet independently inspected. No raw Google requests, credentials or screenshots committed. Private evidence retained by operator: `report.json` SHA256 `8cbdd2d2bb23a4f6d8b446af3046f32fb550b9fd17bf6565fccb5e8db51fb7bc`, `A/C/B-{cold,building,warm}.png` and `abc-contact.jpg` in private dated native A/B set. Screens are visual proof, not separately published content. This test does not imply all vistas or future SDK versions are equivalent; prior visual parity gate remains authoritative.

## Next

Do not promote either flag to default solely on one pair. Continue prioritizing renderer-mode lifecycle, first paint and user-responsive controls rather than speculative duplicate full GLB preloads, modifying imagery/licenses or bypassing readiness. Evaluate SDK city scheduling and transfer/render readiness separately; no hidden simultaneous renderer, no lower quality and no new key. Parent may later remove the review-only paths via a separately tracked reversible release. No browser left running.
