# Canonical full-scene exact packing — HOLD native runtime

Follow-on to canonical geometry parity commit 4c7caaecd5501b29d2629f4736aad59faaee1b78. No model-routing or production change. One canonical scene source of truth stays frozen; this is a deterministic packing pass only.

## Reversible scope

Pin exact proof input SHA and repack each backend separately. Retain every declared image, texture and sampler object in original order (even unused texture objects, intentionally to avoid shifting native texture identity); material slots/descriptors and all texture/sampler/image indices remain unchanged. Keep every mesh/node/scene graph, including hidden old west node and nonvisible metadata. Remove only accessors no primitive references and then bufferViews not retained by any accessor or image. Deduplicate identical full buffer payloads only if descriptor excluding offset and SHA match, with exact byte comparison to rule out hash collision. Remap only accessor/bufferView pointers, preserve all referenced pixel bytes (no PNG/JPEG recompress/resize), geometry bytes, attributes, vertex and index order, transforms and names. Preserve declared image metadata including MIME/name and signed-zero numeric descriptors; exact stable JSON comparisons verify no other metadata drift. No compression extensions, no Draco/KTX2/meshopt, no texture alias rewrite. Native AB already present in frozen input, not changed during pack.

## Verified output

| Asset | Unpacked bytes | Packed bytes | Raw saved | Python gzip6 unpacked→packed |
|---|---:|---:|---:|---:|
| Canonical full scene | 29,192,616 | 22,202,360 | 6,990,256 (23.94%) | 19,888,243→13,342,050 |
| Native full scene | 31,199,884 | 22,072,228 | 9,127,656 (29.26%) | 21,673,011→14,865,410 |

Canonical packed SHA 56aee66a7e8bf4ced035b88e3e6e819a24117f760ce941f8b72a1e85768a0da7; native packed SHA ee7dd4eac0f87da8281a371f3a41f087b022b646e499971b9e3d14960dec393f.

Canonical 624→595 accessors, 661→553 bufferViews; native 637→574 accessors,680→539 bufferViews. Exact duplicate images 6,384,933 B in both; all duplicate view payloads 6,669,309 canonical and 6,660,477 native; unreachable view bytes 311,724 canonical and 2,453,444 native. Original 37/43 image objects, 55/61 texture objects, 16/17 samplers, 60/63 materials retained exactly in canonical/native. No input bytes altered.

All 149,335 triangles /105 visible mesh nodes /122 primitives remain exact by previously frozen world-triangle + index/all attributes + resolved material/image/sampler snapshot. Image payloads compared per image object; signed-zero descriptor comparison preserved. Four additional pack tests pass: repeat generation exact hashes/bytes, all image bytes + stable objects, frozen full geometry/material snapshot equality, wrong input rejected, altered packed material rejected. Prior seven canonical generator tests remain PASS.

### Actual comparison and caveat

Same local Python gzip6 implementation for prior assets: native v4 20,245,304 raw /13,148,415 gzip; combined east+AB only 18,154,576 raw /12,750,211 gzip; original standalone stage17,149,972 raw /11,207,495 gzip. Packed full native is **still 1,826,924 raw bytes (9.02%) larger than current v4**, and 1,716,995 gzip bytes (13.06%) larger than v4. Compared with limited east+AB candidate it is 3,917,652 raw bytes larger. Full reviewed scope adds 30,477 triangles versus original native and 28,109 versus limited east+AB. Thus packing substantially reduces the full-scope proof, but do **not** claim faster model load than smaller current production. Gzip estimates are local only; real wire/caching/Google scheduling and first draw need actual authorized native test. User may prefer to keep smallest verified partial scope while canonical visual/streaming work is pending.

## Reproduction

```powershell
python scripts/canonical_scene_pack.py --proof-dir <unpacked-proof-dir> --output <new-local-packed-dir>
$env:BH_CANONICAL_PROOF_DIR='<unpacked-proof-dir>'
$env:BH_PACKED_PROOF_DIR='<packed-proof-dir>'
python scripts/test_canonical_scene_pack.py
```

Uses existing Python/NumPy only. Output dir must not exist. Generated assets/report are in sibling packed-proof-final, no binary committed; report includes full per-view dedup and remap ledger. Prior exact source locks stay unchanged. No actual native render, no appearance, AO, dynamic rear shader or runtime integration claim. HOLD until authorized real native and standalone viewing with original presentation features, source evidence and speed acceptance.
