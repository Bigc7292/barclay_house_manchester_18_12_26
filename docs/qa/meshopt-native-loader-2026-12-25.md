# Native Chromium loader-only follow-up — HOLD, reject integration now
This is NOT the full Barclay app or the exact exterior overlay/AO/material pipeline. The isolated same-device 640×360 native Three.js loader harness uses official Three.js 0.187.0, original GLTFLoader and its bundled MeshoptDecoder, pinned Chromium package 158.0.1 (actual Chrome 158.0.8127.0) and Playwright-core 1.66.1. Renderer is ANGLE SwiftShader Vulkan on cloud; no paid GPU, maps, deployment or physical laptop. Exact Three package SHA256 ff540832ded0cfe919764d24a3d88f3e2a05f23303f876423e4f893841e90728, lock SHA256 1168c1fbdef288d45a17545984e17601135da9d15ba0f91755cc56a750b70479. One matched baseline/candidate run pair, each fresh browser plus same-context nominal warm reload. No repeated retries.

## Wire evidence
Public production actual GET Accept-Encoding: br returned 11,105,128 body bytes, HTTP200 with Content-Encoding br, x-vercel-cache HIT, cache-control public,max-age=0,must-revalidate. Decompressing body returned EXACT original SHA256 bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4. Curl 19.438s elapsed is a single network observation, not speed baseline for local trial.

Matched local server Brotli quality4: source 11,050,553 bytes, candidate 10,956,390 bytes, exactly 94,163 bytes lower (0.8521%). Actual HTTP200 full bodies sent in both cold and reload passes; browser resource timing transferSize/encodedBodySize/decodedBodySize all returned 0, so use server body byte counts rather than client metrics. Both reloads fetched full body without If-None-Match; no successful warm-cache proof, do not call them cache hits.

## Actual loader metrics (ms)
| Variant | Cold first present | Cold fetch | Cold parse | Reload first present | Reload fetch | Reload parse |
|---|---:|---:|---:|---:|---:|---:|
| Original | 995.1 | 165.8 | 193.6 | 2508.1 | 206.1 | 211.6 |
| Meshopt | 1526.9 | 388.6 | 490.4 | 606.1 | 103.5 | 151.8 |
First meaningful is first render plus two RAF after module begins, not site LCP; noisy single pair, no reliable improvement, cold regression. No page or console errors either variant.

## Quality and controls
All 65 loaded Three mesh manifests identical on cold and reload: mesh/material names, attribute array types/counts/item sizes/normalization and byte SHA-256, index counts/byte SHA-256 and world matrices. Same original front camera, then trusted Playwright pointer drag and wheel. Camera pose after orbit identical. Front exact pixel equality on both cold/reload (0 differences). Orbit showed 7 differing pixels of 230,400, max absolute RGB channel delta 43, identically on both phases. Do not waive strict visual gate: isolated scene quality is very close but not fully pixel exact. No full application control/navigation/cache/AO/overlay proof.

## Decision
HOLD / do not ship this candidate. Existing Brotli delivery reduces the 23.56% raw-file advantage to under 1% in matched local transfer. Cold actual render was slower in the single sample, reload was faster without true cache and cannot establish gain. Compression could potentially merit larger, poorly compressed geometry assets, but this exact exterior core is not a useful near-term optimization. AO original canonical SHA lock unchanged; original core and native Maps source unchanged. Never replace SHA to bypass the lock. All inputs, candidate, harness and per-run private evidence are separately archived. No production change.
