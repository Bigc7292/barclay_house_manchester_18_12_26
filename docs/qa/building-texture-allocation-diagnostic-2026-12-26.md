# Exterior duplicate texture allocation diagnostic — 26 December 2026

**HOLD — source analysis only.** Base: [3f5dd08](https://github.com/Bigc7292/barclay_house_manchester_18_12_26/commit/3f5dd08ac830286e5d63409162d0fbb9048a3948). No runtime code, asset, shader, material or deployment changes. No actual GPU allocation, performance, visual or measured memory result claimed. Scope excludes the protected front/left bay and Maps. The current release and recovery pointer must remain untouched.

## Source receipts

Earlier exact texture census archive SHA-256 `b50b1da26fb19bccf47219e395397fc9e8ace54e22fc589eff672230c2971e25` (26,866 B) and prior source archive SHA-256 `02af4bd400c40cb4773f4cf34602fc29b555e06ab7e9ca52e7a82d7a81756bf2` (8,685,754 B) were materially recovered and digest-checked via the approved file transfer. This pass independently compared Git blob hashes of the following 26 local source files against GitHub fetches at the exact base commit; all match:

| File | Git blob SHA-1 |
|---|---|
| `src/components/Exterior.tsx` | `68080c083a36c1656a1dc5c591e1233b8f7e5670` |
| `src/three/reviewTextureSpeed.ts` | `d30262609f3e6b5df0a435d21524a6763ac14bc4` |
| `src/three/barclayAssetLoader.ts` | `8125eec5b16331d83f427cea5f2cbf94906d9271` |
| `src/three/sideRearPaletteReview.ts` | `aba690c7ca98349602829105a811bb829f5f0bf0` |
| `src/three/exteriorPatina.ts` | `bbe5a82dcca8cf80be5cbf52b2994d634b379249` |
| `src/three/exteriorMasonry.ts` | `597e4c14f7c7d07a7efc529ee42363e5c7ed8547` |
| `src/three/exteriorRelease.ts` | `e81431f75d45cdb9638313336c40280db8586629` |
| `src/three/externalFirstReview.ts` | `ac23704e134aac63c3772f20224fbf88a00be84c` |
| `src/three/reviewTextureSpeedV3Manifest.json` | `8e65fbca4461d8a3bde25e4dbf234a07509a3136` |
| `src/components/NativeBuilding.tsx` | `9c89fde0ca1151b8961ec185fae01939d08850f6` |
| `src/three/refurbishment.ts` | `0837c8bfde3df80090e45278de27d0d4833f6c8c` |
| `src/three/rearRenderFinish.ts` | `18d71313d726242b4141243ec2dca4682ab40c04` |
| `src/three/westCornerMasonryReview.ts` | `0faed563295678353ffe577ba3f4491f9608d690` |
| `src/three/latestOwnerMarkReview.ts` | `23a029c44e2e14cd4060b0d2368b968cc0d83c3c` |
| `src/three/redCornerIndexReview.ts` | `7cc48b20829923da030e5c1e2a19cc84939ccb4c` |
| `src/three/lowerMatteShadeReview.ts` | `90a52009d0fb2db2e11ef4c56ec66b7cdf7d5eb0` |
| `src/three/frontTwinOrielReview.ts` | `604f7a13042976b3d35bc035ac6214b55a6f7a8c` |
| `src/three/exteriorGlazing.ts` | `d44b326b804fead79461c4ad988fc8a9aef95d57` |
| `src/three/entranceGraniteReview.ts` | `d990bc3f710cff39679a2895507893a9945e6b2f` |
| `src/three/entranceGraniteJambReview.ts` | `d8952bc895469aa7df66be39c9e73ed06934704c` |
| `src/three/westUpperGfReview.ts` | `5944cc5925e1ad62b70d7ee81b5319e234b5f9d4` |
| `src/three/westCornerReviewRoute.ts` | `65da7aee8b79bc514fe618eb9b3ea431577c2481` |
| `src/utils/canonicalRoute.ts` | `98701a227b530e2876bf610d27101cd2d509aa93` |
| `src/three/exteriorReviewManifest.ts` | `fa5c183e04b7bfc101a54c440e54d2f1c6978990` |
| `src/data/exteriorAssets.ts` | `debb8cb108d2f1e4b02982b6f6341fb68711b5d1` |
| `package.json` | `dee7554358be80ea8bd0875194208f7b61e59905` |

Relevant upstream Three.js r187 files were fetched from the named public tag (source-level analysis only, not installed or executed here):

| File | Git blob SHA-1 |
|---|---|
| [`src/renderers/webgl/WebGLTextures.js`](https://github.com/mrdoob/three.js/blob/r187/src/renderers/webgl/WebGLTextures.js) | `98c3a11442788cef95933c4c756fe33af56cfe9d` |
| [`src/textures/Texture.js`](https://github.com/mrdoob/three.js/blob/r187/src/textures/Texture.js) | `c6a0be45ed445be3522b2403d9922a73a3b6ca5c` |
| [`examples/jsm/loaders/GLTFLoader.js`](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/loaders/GLTFLoader.js) | `09228b946ffab3753b734cc8855531951c534f7e` |
| [`src/loaders/ImageBitmapLoader.js`](https://github.com/mrdoob/three.js/blob/r187/src/loaders/ImageBitmapLoader.js) | `eac3e6f603dd7895fcdddb120e440c4d6bcf4a47` |
| [`src/loaders/TextureLoader.js`](https://github.com/mrdoob/three.js/blob/r187/src/loaders/TextureLoader.js) | `9bac9cb522c17cecf727fdd33c670d1e4f715db1` |
| [`src/materials/MeshStandardMaterial.js`](https://github.com/mrdoob/three.js/blob/r187/src/materials/MeshStandardMaterial.js) | `903ec6981b669ae0ea782f3acb201827cb0bf939` |
| [`src/textures/TextureSource.js`](https://github.com/mrdoob/three.js/blob/r187/src/textures/TextureSource.js) | `9bad929d9c50eb7ce0b5eb5ee47374c99143d1f4` |

## Exact source pair and ownership constraints

The previous census verified 15 selected GLBs (32,495,312 B) among 22 assets (45,656,787 B) on the sampled default route. It found 25 unique image byte hashes from 60 image definitions. This includes pre-existing canonical URI transport sharing; **do not re-claim byte-transfer savings.** Only consider the following two non-colour maps, subject to actual final ownership:

| PBR slot | Exact encoded SHA-256; size | Source mapping |
|---|---|---|
| normal | `0d31beac9f6c73a02917cc6050389809f5c95de67ba1f3d632fe53d72ffc6a7c`; 1,182,646 B | canonical `/stage/plain.glb` material 14, image 13, texture 18 → derivative `/review-speed/addons/upper-registration-e1-v3.glb` image 1, texture 1 |
| metallicRoughness | `14073a9c66c27041a88977242f09d674485aca150c194c7f9ad0953b929aa8bb`; 591,655 B | canonical same material 14, image 15, texture 20 → derivative image 3, texture 3 |

Both nominally RGB PNG 1024², UV0, non-colour, repeat wraps 10497, linear mag 9729 and trilinear min 9987. The roughness image contains gamma metadata; equal encoded bytes is not a claim of matched runtime decode. Both maps are independently bound in the exact manifest to canonical GLB slices. Source-level owner paths (not final Three scene membership):

- Canonical `MAT_Canal_Render` material 14: HERO_body primitive 2, HERO_side_block_base primitive 1.
- Derivative texture slots: material 0 Rear review E9 wall (two primitive owners); 1 Rear review E9 sill (one); 4 E10 wall (two); 5 E10 sill (one); 11 MAT_Canal_Render (eight, including registered lower retained body and projecting sills). One metallicRoughness texture also supplies both Three metallic and roughness material map slots; do not count those as two independent allocations.
- Nominal additional two RGBA8 full mip chains: 2 × 5,592,404 B = 11,184,808 B (10.67 MiB) **hypothetical upper bound only**, conditional on independent actual allocations using that exact format/dimensions/levels. Hardware/backend storage and allocations may differ. No measured gain.

Exact full final triangle ownership and live texture identity are unverified. Do not share a wrapper or source owned by protected front/left geometry, or hide unknown owners through name-only filtering. Unknown, duplicated, inaccessible, mixed protected/unprotected, or mutated owner → HOLD.

## Why independent parsers matter (not sufficient proof)

`exteriorRelease.ts:86–105` verifies model/AO/layout and parses the canonical GLB using its own GLTFLoader; `reviewTextureSpeed.ts:63–100` verifies the canonical slices and derivative GLB, creates nine temporary shared-URI blobs, maps each exact expected URI and loads each derivative with a fresh GLTFLoader/LoadingManager. `externalFirstReview.ts:77–135` likewise parses independently, prepares masks transactionally and releases failed loads. The derivative loader returns only its scene, not parser associations. A shared blob URL does not itself establish a common TextureSource or WebGL allocation.

r187 GLTFLoader has parser-local texture/source caches (2680–2681); ImageBitmap route creates a fresh Texture for new decode (3462–3470); same-parser additional wrappers clone existing Texture and retain its source (3407–3410, Texture.copy at 499). TextureLoader is the alternate decode backend; verify actual decode type and conversion (ImageBitmapLoader set options, no color-space conversion). GLTFLoader's metallicRoughnessTexture assigns both metalnessMap and roughnessMap (3726–3727). In WebGLTextures the source-object identity is the first-level allocation key (787–794), sampler/upload properties the second (588–608, 799–845); no automatic cross-parser dedupe by PNG hash. Upload only if source version differs or new allocation forces upload (974–977). This source proof makes the candidate *plausible*; it does not prove live independent allocation.

Application lifecycle: Exterior.tsx:414–484 loads the canonical and verified overlays; `refurbish` and patina run at 488–489, then granite, lower matte, side/rear palette and masonry/owner masks, then independent glazing clone variants through 515. `refurbishment.ts:19–25` only calls the generated rear detail for `Concrete_block(?:\.001)?` (rearRenderFinish), not these MAT_Canal_Render/E9/E10 materials. Side/rear clones retain maps via material copy (Three MeshStandardMaterial.copy:433,441,443); TOD alters material color or shader uniforms, not these immutable normal/roughness sources in the inspected path. Granite replaces different, explicitly selected materials with generated maps; glazing variants are separate. Model is hidden on the requested west path until all verified prep completes (Exterior.tsx:434,522), but controls/other rendering may be active; prove candidate textures were never uploaded before source binding.

Release: Exterior.tsx:38–52 traverses meshes, disposes map objects from each material and then materials; unmount aborts work, disposes the scene/renderer at 562–594. r187 `onTextureDispose` removes that wrapper's dispose listener and deallocates its allocation (349–366), then decrements Source+key usage count and deletes only at zero (418–465); repeat dispose of the same wrapper should not decrement again. Distinct wrappers retaining the same source can thus be reference counted in one renderer. Never reuse wrappers globally or rebind after upload, because deallocation uses the texture's *current* source. Do not write the donor's image, Source.data, or mark its source updated; Texture.needsUpdate increments both wrapper and Source versions (782–789).

## Next bounded read-only native diagnostic (one heavy slot)

1. Use exact rollback-safe private frozen build based latest current source (no shader candidate combined); opt-in scoped to the default verified standalone west path only. Require canonical source SHA and AO, west overlay/manifest, westUpperGf ready, externalReview ready and reviewSpeed ready; reject fallback/original, invalid/duplicate flags, Maps, non-building modes.
2. Capture canonical parser associations right after verified parse and AO; capture derivative's exact asset manifest SHA and parser associations inside its loader before returning scene. Keep only temporary diagnostic WeakMaps. After all masks/material clones/patina/glazing/masonry ready, before model visibility at Exterior.tsx:522, enumerate ALL model owners including hidden and material arrays via exact mesh/primitive/slot/source indices/UUIDs and geometry identity; record final selected/retained triangles and verified side/rear exclusion. Verify membership matches only expected owners, and all affected source/texture owners are exhaustively accounted for. Reject unknown/missing/extra, names ambiguous, mismatched parser index, protected front/left, hidden owner uncertainty, external shared consumer, unexpected material or slot, animated/mutable source, procedural/data/compressed/render-target/video/cube/array/external wrapper. A texture serving another slot must retain all its aliases; do not treat roughness and metalness as separate owners for allocation.
3. Compare actual TextureSource and image identities, pixel decode hash/decode backend and dimensions, source.dataReady, Source/Texture versions, texture class/target, complete mip chain and generated-mipmap policy, sampler/upload tuple (wrapS/T/R, mag/min, anisotropy, internalFormat, format, type, generateMipmaps, mipmapsAutoUpdate, premultiplyAlpha, flipY, unpackAlignment, colorSpace, plus normalized because internal-format selection uses it), mapping, UV channel, transform matrix/offset/repeat/rotation/center and matrixAutoUpdate. No assumptions from nominal glTF metadata. Record identity before any draw and prove neither candidate wrapper was uploaded early.
4. In a diagnostic-only pinned renderer, record actual allocation/cache source+cache-key association at r187 WebGLTextures.js:772–845, creation/deletion identities, upload calls, actual storage allocation format/size/levels, timings/counters, and renderer.info.memory.textures. Preserve exact source/texture/asset/pose checks; no allocation inference from names, GLB PNG size, or renderer.info alone. Both canonical and derivative targets must actually be rendered/uploaded separately with *exact* equivalent keys; if already shared or one unused, no candidate.
5. **Only if above passes:** separately propose swapping the derivative Texture.source before first upload to the proven canonical source. Keep canonical source/texture unchanged, both wrapper identities and every material/UV/state/mip/key unchanged. No global cache, no source or image mutation, no assignment post-upload or synthetic memory savings. Preserve off-state original byte-identical build.
6. Actual lifecycle diagnostic: both wrappers use a single source+cache key after candidate (two independent wrappers; no one shared Texture object). Baseline record their separate handles; candidate assert one WebGL handle, two wrapper uses. Dispose wrapper A once, verify B still samples correctly with exact pixel checks, repeat A disposal no second decrement, dispose B once and assert exact single deletion when last use reaches zero. Repeat reversed order. Abort/failure before first draw, retry/fallback, unmount/remount, Building↔Maps mode switch, context loss/restoration with real new default source objects; no leaked/dangling allocation, no shared state across renderer instances, no stale data or double-delete. Never dispose borrowed donor during any failed derivative construction; if live ownership/disposal cannot prove safe, reject.
7. Before speed tests require all 5 fixed view/preset × 4 TOD image+pose exact protected and full parity, native controls/route/mode tests and disposal tests. Then repeated uninstrumented cold/warm same-device baseline/candidate first meaningful frame, actual input long tasks, upload counts/bytes/timing & memory; separate measurement from instrumentation. Preserve realism; no LOD, compression, resolution, lighting, material, geometry or sampler changes. No release unless actual speed/memory benefit + visual/behavior/lifecycle parity independently verified and authorized.

No browser, render, GPU, runtime allocation, new install or paid credits used for this source audit. Cloud disconnected during additional exact asset-local recovery; no fresh geometry-specific ownership verification or candidate output claimed. Exact original current source remains pinned and recoverable.
