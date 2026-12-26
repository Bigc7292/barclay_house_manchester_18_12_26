# Exact entry-static browser cache opportunity — HOLD (27 December 2026)

Current production inspected at `3f5dd08ac830286e5d63409162d0fbb9048a3948`. No deployment, app change, renderer, geometry, route, private source, main or production alias update. The existing verified rollback remains the release checkpoint.

## Actual public evidence

The public HTML (HTTP 200, 1,925 bytes) references these two Vite-built entry artifacts:

| Entry | Identity bytes | Identity SHA-256 | Brotli body bytes |
| --- | ---: | --- | ---: |
| `/assets/index-CtUveZVm.js` | 396317 | `90b55449305bffdb4d56422e3758aaba2b4aafa777c1e8635dc5a088ad953486` | 116288 |
| `/assets/index-BwQwxSaQ.css` | 69466 | `a30ebe8960ee49347ea8cfc9112648b40f6f204e947eae2c08513d18ab063da7` | 12981 |

Both identity and Brotli GETs returned HTTP 200, Vercel CDN HIT and `Cache-Control: public, max-age=0, must-revalidate`; decoding Brotli reproduced identity bytes exactly. Conditional GET using the returned ETag and max-age=0 returned actual HTTP 304, zero response body bytes, CDN HIT for each. One concurrent cloud observation of these revalidation requests was 3,029 ms JS and 2,965 ms CSS respectively. These are neither additive timings nor a measured improvement or estimate on the owner's laptop. The client still makes a network round trip despite the CDN HIT; the candidate is a warm-revisit optimization, not a cold-payload or shader-speed change. No promise that hard reload, cache-disabled DevTools, evictions or a new asset URL avoids the network.

Existing control paths: root remains revalidation-enabled; exact native model `/hybrid/canonical-review/native-scene-v3-approved-side-rear-cache-review-de38ef62b3d2.glb` HTTP 200 (34,290,216 bytes), already one-year immutable; `/apt02_fp.png` HTTP 200 (21,242 bytes) revalidation-enabled. An invented missing hash-shaped JS URL `/assets/nonexistent-review-cache-gate-abc12345.js` returned HTTP 404 (text/plain, 79 bytes) with revalidation, not immutable.

## Exact repository read-only audit

The recursive GitHub tree resolved at the stated commit, not truncated (1,032 blobs). The source scan checked all 316 selected text files in src/scripts and root build config against their exact current Git blob SHA-1 and byte sizes (313 recovered from prior exact source archive and three differing/new paths fetched directly; audio generation scripts excluded). Matching was byte-for-byte. The source scan found no exact current entry-name literals, no `assetsDir`, `entryFileNames`, `chunkFileNames` or `assetFileNames` override in the scanned files. This is a literal-path scan, not proof against every computed reference.

All 16 tracked `public/assets/` blobs are nested under `public/assets/aistudio/`; those include three architectural references deliberately excluded by the existing generated-copy omission plugin. No tracked `public/_vercel/` blob or direct `public/assets/index-*.js/css` collision was present. Do not cache the entire assets directory. Keep Vite's generated URLs unchanged; the `/src/assets/` copy and technical-plan omission must continue exactly as before. Existing `vercel.json` has just the native model header and `git.deploymentEnabled["review/**"] = false`; no catch-all rewrite was present in this file.

## Narrow candidate design and guard

The smallest possible review is exactly two new literal `vercel.json` header rules for the two entry URLs above, each with `Cache-Control: public, max-age=31536000, immutable`. Preserve the existing map rule and review deployment exclusion byte/logically unchanged. Do **not** ship these rules by themselves: a future build may remove the exact entry names, and request-path matching alone cannot prove existence/status. No wildcard, regex scope for all hash-shaped paths, URL renaming, broad `/assets/(.*)` cache, fallback rewrite or public/private model/plan cache change.

A generated exact receipt must record each path, role (module-entry or stylesheet-entry), length, full SHA-256, and append-only historical path→full SHA registry; an eight-character bundler token is not sufficient collision evidence. Build-time validation after Vite finishes and its closeBundle asset-copy/technical-plan omission hooks complete must (a) assert that only these literal rules and the original map rule are present, with the original git deployment exclusion and no fallback route; (b) verify actual generated index module script and stylesheet references are unique and exact; (c) check both physically present output files are regular files, under the real dist directory, without symlink aliases, and have approved byte length and SHA; (d) reject a colliding source file in public; (e) compare the new historical registry against independently restored previous receipts and reject same-path changed bytes or any removed prior ledger entry. If a new build rotates the entry names, fail the deploy until an exact freshly generated allowlist and receipt replace the old two rules. Never keep an obsolete rule merely because the browser key used to be valid. The old deployment and old route table must stay independently recoverable. A tooling-only rollback is not sufficient once browser immutable responses exist: content for the same path must never change; changed bytes use a new URL.

Source-only scratch prototype checked the actual public HTML and exact two current identity body byte lengths/digests against the guard: both passed. Added header rules were exact literal strings and the original map/git rules remained. Cloud transport interrupted before synthetic negative tests and independent source archive; reattach exposed reset/read-only workspace and scratch disappeared. The draft is not a durable tested candidate. This document is the recovery design, not a code shipment. Do not claim synthetic tests, full frozen Vite output, Vercel route/status semantics or measured speed acceptance.

## Supported provider path and next gate

Vercel recommends long browser cache lifetime for content-hashed assets, while its CDN can already cache regular static assets independent of browser cache. The stronger native immutable namespace is a separate later design: `/_vercel/immutable/` requires Build Output API static placement, full immutable manifest, correct content-addressed names and hash salt; previously published assets can be served cross-deployment using the latest deployment's routing config; provider detects path/hash collisions. This is valuable for stale dynamic-import references after rollout, but switching the project build-output contract or moving Vite chunk URLs now would expand the blast radius. No adoption without separate migration, rights/security, route preservation, artifact/graph and rollback tests. Never publish private plans, GLBs, credentials or private models into an immutable namespace. Do not call destructive immutable deletion APIs.

Official documentation:
- https://vercel.com/docs/caching/cache-control-headers
- https://vercel.com/docs/caching/cdn-cache
- https://vercel.com/docs/build-output-api/primitives
- https://vercel.com/docs/build-output-api/configuration
- https://vercel.com/docs/project-configuration/vercel-json
- https://vite.dev/config/build-options
- https://vite.dev/config/shared-options

Next isolated verification sequence: reconstruct durable guard and CPU negative cases (missing output, changed same-size bytes, altered source, duplicate/malformed HTML references, public collision/symlink, unknown raw/HTML/GLB paths, stale/removed registry, broad/fallback rules). Restore exact current receipt and perform frozen full Vite build before any preview, prove that candidate entry bytes and all other generated outputs remain exact, and that missing-path/old-path releases cannot pass build guard. Only then test protected preview Vercel actual response headers for both identity/encoding forms and the existing controls, negative 404 and fallback paths, including exact cached paths with query variants and malformed URLs. Verify SSO cannot leak private files. Run repeated same-device ordinary repeat navigation (cold/cold, warm/warm, actual network request counts/304/cache hits/first meaningful frame and mode switching, not hard reload as the primary test). Do not publish a policy change or claim a gain until this passes and the rollback remains verified.