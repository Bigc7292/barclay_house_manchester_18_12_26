# Seeded review texture load experiment (speed workstream only)

Base combined review 182ed2bd8b810e4699055f8c73ca4381747b130d. This separate branch is optional local review only. Do not merge or deploy production or change interior work, protected assets, native Maps/API, geometry or material appearance.

## Reproduction

Run node scripts/prepare-review-speed.mjs (Node with JSON.rawJSON support, tested v26.12.1); no additional dependencies. Generated compact GLBs under public/review-speed/addons are ignored, not committed; manifest under src/three is reproducible and pinned. Regenerate before building/serving opt-in preview. Existing production route unchanged. This generator validates all original add-on SHA and lengths, canonical and AO hashes, exact non-image buffer view bytes, accessor descriptors except view index, all mesh/node/material/texture/sampler descriptors, all unique embedded image bytes, and each displaced image exact canonical bytes. Preserved negative-zero numeric descriptor representation (JSON.rawJSON). No original file overwritten. Existing 5 SHA locks all verified.

Local same-build A/B links:
- Baseline: http://127.0.0.1:5398/?space=building&preset=front&tod=noon&model=project&externalReview=1
- Candidate: same URL plus &reviewSpeed=1.
- reviewSpeed alone does not enable review or compact asset loading.

New three add-on derivatives only (no copy committed):
- frontarch WFG10: 161,848 bytes, SHA 077375ce5210b4a0e2b69d19fe3943fa1c00e22d33a0d8878fae87df329df745.
- east return: 232,240 bytes, SHA b646e2d23d30edc5f5a4f2fe3d47918c783b127e6ba896fbe2649e585da8240c.
- upper E1 registration: 2,571,864 bytes, SHA 74008ceed32070854c6eadd18ba4ca30335e78d38cee8c1d31d6f1276c542466.

Raw GLB transfer saves 6,384,852 bytes (from 29,030,040 to 22,645,188 excluding AO metadata 139,999). 14 duplicate image references now resolve to 9 exact slices already in canonical (zero shared network GETs expected). This is byte-model, not performance measurement. No GPU or FPS claim; texture objects may still decode/upload separately.

## Runtime safety and rollback

Original canonical and layout/AO SHA verification must succeed and apply original AO before callback passes verified ArrayBuffer. Opt-in dynamic code rechecks manifest canonical and layout hashes, canonical full SHA, container chunks, image and bufferView offsets/sizes/MIME, and nine SHA-256 image byte ranges. No other change to AO binding. Create temporary Blob URLs from byte-identical slices. Each derivative is independently hash/length verified; a scoped LoadingManager only resolves its listed shared same-origin path to exact Blob URL and permits internal verified embedded image Blob URLs, rejects unknown/non-origin shared URI. Absolute origin path for parseAsync fixes Three host-relative resolution. Check all expected URI requests, reject manager decode errors even if loader recovered. Blob URLs persist until every in-flight parse settles, then revoke for success/fail. Original asset path and default renderer unchanged, candidate masking and committing remain atomic after all assets decode. Bad input fails baseline rather than partial review; no external shared files required. Remove query flag to revert.

## QA before integration

Targeted 3/3 unit tests, all 88/88 repo tests, TypeScript explicit Google Maps types, Vite build PASS. Build generated separate lazy reviewTextureSpeed chunk 8.38 kB (2.84 kB gzip) not loaded by default. Independent browser validation pending quiet slot: same machine/camera/profile cold/warm transfer (3 repetitions), first actual model draw rather than placeholder, orbit FPS and matched pixel parity Front/Entrance/Canal/east oblique Noon/Night. Must assert canvas externalReview=ready, reviewSpeed=ready opt-in, no shared URI network GET and exact derivative requests; baseline original URLs only. Corrupt compact payload should cleanly reject and retain unmodified baseline. Physical phone cell and native Maps out of scope. No release or user acceptance implied.

## Measured independent browser results — GO private opt-in, HOLD integration

The independent sanitized report is seeded-speed-independent-qa.md; raw local private QA report path is QA_BUG_AGENT_001_2026-12-22/seeded-speed/seeded-review-speed-2026-12-22T15-33-37-655Z/qa-report.json. Same compiled review, no Maps. Real baseline model body bytes 29,168,891 -> 22,784,039, reduction 6,384,852 (21.9%). Ten model requests in each route, three compact payloads exact, old counterpart requests absent in seeded route and zero shared URI GETs. Warm model headers 3,000 B each. Orbit 60.127 ->60.226 FPS. Eight visual pairs (Noon/Night Front, Entrance, Canal, east oblique): six exactly pixel-identical, Front Noon 10 pixels max 11/255, Front Night one pixel max 3/255, no visible drift. No new model/shader errors.
Unthrottled loopback cold/warm timings mixed: first ever shader-cold baseline16.504s vs warm-GPU seeded3.988s cannot establish fair benefit; reverse cold baseline2.220s vs seeded3.239s, reverse warm1.972s vs1.850s. Do not claim faster local startup.
One bounded same-profile warm-GPU cold-HTTP CDP emulation at 10 Mbps and 50 ms latency: baseline model last response28.499s -> seeded21.874s; baseline scene readiness+2RAF29.276s -> seeded22.630s, improvement 6.646s/22.7%. This is a single controlled bandwidth-limited desktop pair, not physical cellular/native Maps, no blanket speed claim. Scene marker+2RAF proxy, visual and orbit verified, not GPU fence. Browser closed after this run.
Latest targeted 4/4 tests incl unknown/cross-origin/query/fragment shared URI failure; full 88/88 prior to adding that one pure test; final TypeScript and Vite build PASS. Candidate remains optional private review only; do not integrate/release until authorized. Main, native Maps, production and interior branch untouched.
ViewerGate confirmed controlled bandwidth screenshots also pixel-identical (0 changed pixels).
