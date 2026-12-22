# Joined geometry v2 candidate (isolated branch only)

Base 3a167373; front source 4293a85 (five ground arches complement the existing WFG10), F2/39 source 28140ea (one broad diagonal return), F3 short-return pair from the independent canal geometry gate. F2 and F3 cut distinct E1 mesh37/p0 and mesh38/p0 ordinals 2,3; one combined E1 derivative replaces the original in the seven-add sequence and preserves the original source file. New F2/F3 node descriptors, material bindings and accessor bytes are copied from the individually checked derivatives, without a second E1 wall or images. The front mask replaces the two prior entries with supersets (12/12 and 684/1164; +580 removed); the existing WFG10 overlay is retained once, followed by the five-arch overlay.

- Joined canonical and native: 154,255 triangles, 124 visible mesh nodes, 140 primitives; no exact zero-area triangles (previous v1 had 10 on now-masked legacy front frame). Exact resolved geometry parity and previous native material adapter exceptions preserved.
- Packed canonical 22,549,276 bytes, SHA-256 506ae9fc193d41ab931308013da118b4b33d45f4fdb7a509c08d8f783c71dece.
- Packed native 22,419,144 bytes, SHA-256 14d9dde36f0815a13ab9ef4ae02cc51bcc958b178c6322079234d3157e29354a. Header + JSON fits 192 KiB preflight (172,660 B).
- Four compact seeded overlays: original WFG10 and east20 unchanged, combined E1 (2,641,136 B) and five arches (803,964 B). Same nine verified canonical shared image slices. No new network endpoint, API key, flattener or Maps service request.
- All five original locks retained; protected GLB, AO layout/binary and original material maps untouched. No daytime glass adapter applied. Frozen v1 scripts, manifest, snapshot and native packed file remain available; candidate default in isolated branch uses v2 manifest and native packed file. Existing canonicalOriginal rollback is unchanged (v4/stage baseline, not v1 candidate).
- No current as-built certification: new opening depth, installed frame/grid and finish remain inferred where evidence is limited. No older rear stair, hoarding, graffiti or obstruction mesh.
- Static asset structural PASS; actual native Maps appearance, standalone visual inspection, physical cellular and release remain HOLD. Existing startup poster is v1 context only, not a claim it represents the v2 rendered detail.

Reproduce offline: python -B scripts/canonical_geometry_v2.py --east-native <exact native east review donor GLB> --proof-out <new proof directory>; node scripts/prepare-review-speed.mjs --geometry-v2; npm test; npm run lint; npm run build. The complete binary proof and full semantic snapshot are written to the new proof directory; only native runtime GLB, source derivatives, manifests, local evidence and deterministic recipes are committed.

## Local automated QA checkpoint

- Full npm test: 101 passed, 0 failed; old frozen verification and v2 verification executed first. Direct Node repeat: 101/101.
- Exact packed canonical/native semantic snapshot verifier: PASS; all 140 primitives and five protected locks checked.
- Installed-type lint: npm run lint -- --types vite/client,google.maps passed. Bare lint has pre-existing missing-google-namespace issue in unchanged tsconfig (only vite/client included); no type config or external dependencies changed.
- Offline Vite build: PASS, 1732 modules transformed, 33.23 s; existing >500 kB chunk and config-loader warnings. No actual Google Maps, browser, deployment or device checks done.
