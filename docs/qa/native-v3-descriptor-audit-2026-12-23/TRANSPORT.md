# Equal-length transport contract review — source PASS, native runtime HOLD

Original and unpadded derivative preserved, resulting candidate independent path:

- Original: SHA256 6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03, 22,511,836 bytes.
- Unpadded metadata-only: SHA256 4ca6cd7d389d8ffa2faed92285d09df450a1bfdada6f09082a44082bfbe72ef3, 22,509,016 bytes.
- Equal-length metadata-only: SHA256 523cfe7b9751a83d808b5328f0ac6cc3c88ca037389d6c693f9f8e2ce3123125, 22,511,836 bytes.

The padded derivative adds exactly 2,820 ASCII space bytes as trailing JSON text whitespace. This is valid JSON whitespace; it does not introduce a GLB chunk. JSON chunk length190,540 divisible by four, BIN chunk header offset190,560 and payload190,568, entire original BIN chunk/header bytes unchanged. Existing canonical prefix196,608 includes complete JSON, BIN header and6,040 payload bytes. Parsed metadata equals unpadded candidate exactly. No image/geometry payload or material slot change beyond previously verified aliases. Independent separate file verifier passes all 619 binary views,749 accessors,158 primitives/157,633 triangles,64 recursively resolved full material objects including decoded pixels/sampler/UVs and same binary SHA. Asset SHA different despite length equality: do not confuse transport size guard with byte identity. Any eventual test must separately verify exact delivered derivative bytes SHA and record local interception, not a hosted change.

Seven mock/source tests passed using actual e0 preflightNativeAsset, assertNativeAsset and projectSceneReady functions: canonical exact full parser passes, exactly one range206 with bytes0-196607/22511836 and no fallback, full200 range-ignorant fallback passes one request, unpadded22,509,016 rejected by original canonical size predicate, partial206 rejected, premature ready rejected, stale response rejected. No app code was modified; no actual SDK, browser, network or Google call occurred. The source readiness test models genuine post-response steady predicate; does not establish actual SDK steady or renderer parsing.

Recommendation for strictly matched single local A/B: equal-length derivative isolates descriptor state and holds original app transport validation unchanged. Do not use unpadded derivative under old canonical size guard (would never qualify exact size), do not weaken size or ready controls; explicit separately versioned URL and declared exact candidate length cleaner for any eventual separately approved release, only if speed and visual gate pass. No production route, CDN cache or asset overwritten; no deployment or browser until owner/root approval and hardware slot. Equal-length candidate intentionally has zero transfer-byte improvement, runtime potential unmeasured.

Reconstruct safely from both original and unpadded input paths, output unique filename, no overwrite:

    python docs/qa/native-v3-descriptor-audit-2026-12-23/pad-transport.py public/hybrid/canonical-review/native-scene-v3-packed.glb C:/Users/Alfa/bh-native-v3-descriptor-review-20261223/native-scene-v3-descriptor-dedup-review.glb C:/Users/Alfa/bh-native-v3-descriptor-review-20261223/native-scene-v3-descriptor-dedup-equal-length-review.glb

Use --verify-existing if output already exists; exact regeneration must match bytes. Existing unique unpadded artifact remains untouched. Run independent verify.py on original vs equal-length output and set BH_DESCRIPTOR_REVIEW_DIR to candidate folder, then node --import tsx --test docs/qa/native-v3-descriptor-audit-2026-12-23/transport.test.ts src/utils/nativeAssetRange.test.ts src/utils/nativeStartup.test.ts. No external service needed.
