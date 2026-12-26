# Building duplicate-texture owner preflight — 27 December 2026

**HOLD — exact source observation only.** Base and public rollback: `3f5dd08ac830286e5d63409162d0fbb9048a3948`. Continue the [previous isolated source allocation audit](https://github.com/Bigc7292/barclay_house_manchester_18_12_26/commit/ff96e0e6963c9696d7d7fd2cafc138d03833a929), not its proposed future optimization. No code, geometry, material, texture, shader, renderer, public alias or source asset was edited. No actual pre-render/runtime ownership, allocation, image decode, material parity, memory, performance, or lifecycle acceptance is claimed.

## Exact source and scope receipts

The following 18 Git source files were fetched at the exact base commit. Source byte lengths and Git blob SHA-1 were independently checked against the connector prior to reading; these are source receipts, not a full repository checkout. The newly checked west mask blob is `601c971f88be06336b9b261afd16a2df195de36c`.

| Source file | Git blob SHA-1 |
|---|---|
| src/components/Exterior.tsx | 68080c083a36c1656a1dc5c591e1233b8f7e5670 |
| src/three/reviewTextureSpeed.ts | d30262609f3e6b5df0a435d21524a6763ac14bc4 |
| src/three/exteriorRelease.ts | e81431f75d45cdb9638313336c40280db8586629 |
| src/three/externalFirstReview.ts | ac23704e134aac63c3772f20224fbf88a00be84c |
| src/three/reviewTextureSpeedV3Manifest.json | 8e65fbca4461d8a3bde25e4dbf234a07509a3136 |
| src/three/westCornerReviewRoute.ts | 65da7aee8b79bc514fe618eb9b3ea431577c2481 |
| src/utils/canonicalRoute.ts | 98701a227b530e2876bf610d27101cd2d509aa93 |
| package.json | dee7554358be80ea8bd0875194208f7b61e59905 |
| src/three/sideRearPaletteReview.ts | aba690c7ca98349602829105a811bb829f5f0bf0 |
| src/three/westUpperGfReview.ts | 5944cc5925e1ad62b70d7ee81b5319e234b5f9d4 |
| src/three/exteriorReviewManifest.ts | fa5c183e04b7bfc101a54c440e54d2f1c6978990 |
| src/three/exteriorPatina.ts | bbe5a82dcca8cf80be5cbf52b2994d634b379249 |
| src/data/exteriorAssets.ts | debb8cb108d2f1e4b02982b6f6341fb68711b5d1 |
| src/three/westCornerMasonryReview.ts | 0faed563295678353ffe577ba3f4491f9608d690 |
| src/three/latestOwnerMarkReview.ts | 23a029c44e2e14cd4060b0d2368b968cc0d83c3c |
| src/three/redCornerIndexReview.ts | 7cc48b20829923da030e5c1e2a19cc84939ccb4c |
| src/three/lowerMatteShadeReview.ts | 90a52009d0fb2db2e11ef4c56ec66b7cdf7d5eb0 |
| src/three/westCornerReviewManifest.json | 601c971f88be06336b9b261afd16a2df195de36c |

Independent read-only checks of the two exact GLBs already recovered in the authorized speed workstream:

- canonical `/stage/plain.glb` 17,149,972 B, SHA-256 `bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4`
- derivative `/review-speed/addons/upper-registration-e1-v3.glb` 2,768,244 B, SHA-256 `4333d8053d65ed65b59eea008bc47eb9a25235ef69fd41dc64f6442a1f6ae144`

Parsed the exact GLB JSON and BIN buffer views in Python without altering either file. Enumerated every primitive using the target material indices; decoded indexed POSITION arrays using accessor offsets, component type and byte strides. Composed node matrix or TRS and parent chain in double precision. For every referenced source vertex calculated the same conservative side/rear geographic exclusion boundary used by the app, **without imposing the vertical-normal constraint** (horizontal projecting sills are legitimate texture owners): front setback `z - (10 + .078 * (x + 24.62)) <= -2.50`; left bay exclusion `x > -20 || z <= 5.050`. These model-local values are an independent source-geometry check, not an as-built survey or a runtime scene-membership claim.

## Exact 16 expected parser primitive owners

The source groups below have the candidate normal and metallic-roughness bindings. The runtime diagnostic must require numerical parser mesh/primitive/node/material associations plus verified content hash, not inferred names. Source triangle totals below derive from index accessor counts. For canonical mesh 25 primitive 2, exact west mask removes **all four source triangles [0,1,2,3]**. Keep this zero-triangle logical owner accounted for; it is an explicitly inert expected owner, not permission to ignore hidden/unknown owners or assume no material setup. Canonical mesh 34 primitive 1 has no west mask. The final material cloning stage still has to be checked against exact retained geometry and original wrapper identity.

| Parser | Mesh/prim | Node | Material | Vertices | Source tris | West mask removed | Maximum front setback (model units) |
|---|---|---:|---:|---:|---:|---|---:|
| canonical | 25/2 HERO_body | 26 |14 |8 |4 |0,1,2,3 |-26.365859 |
| canonical | 34/1 HERO_side_block_base |36 |14 |8 |4 |none |-26.425133 |
| derivative |0/0 Rear E9 weathered wall cutouts |0 |0 |68 |34 |none |-28.442501 |
| derivative |1/0 Rear E9 reveals |1 |0 |128 |64 |none |-28.352813 |
| derivative |2/0 Rear E9 sill profiles |2 |1 |384 |192 |none |-28.428229 |
| derivative |12/0 Rear E10 weathered wall cutouts |12 |4 |100 |50 |none |-26.365859 |
| derivative |13/0 Rear E10 reveals |13 |4 |256 |128 |none |-26.331899 |
| derivative |14/0 Rear E10 sill profiles |14 |5 |768 |384 |none |-26.419609 |
| derivative |37/0 Registered lower retained HERO_body material14 |37 |11 |18 |6 |none |-26.365859 |
| derivative |41/0 East reentrant W-F3-37 projecting sill |41 |11 |36 |12 |none |-18.830835 |
| derivative |46/0 East reentrant W-F2-39 projecting sill |46 |11 |36 |12 |none |-24.599878 |
| derivative |51/0 North wing short return W-F3-34 projecting sill |51 |11 |36 |12 |none |-19.258973 |
| derivative |55/0 North wing short return W-F3-35 projecting sill |55 |11 |36 |12 |none |-17.052391 |
| derivative |60/0 North wing short return W-F2-34 projecting sill |60 |11 |36 |12 |none |-19.258973 |
| derivative |64/0 North wing short return W-F2-35 projecting sill |64 |11 |36 |12 |none |-17.052391 |
| derivative |69/0 East reentrant W-F3-40 projecting sill |69 |11 |36 |12 |none |-27.564134 |

All 16 source primitives had zero left-bay boundary violations and maximum setback well behind -2.50. Actual final membership, transforms, hidden state, custom shader bindings and retained-index equality remain unverified. Source sum canonical 8 triangles (4 expected remain), derivative 942 triangles (942 expected remain); do not count as actual rendered triangles. Canonical material14 is MAT_Canal_Render. Derivative materials 0 Rear review E9 wall, 1 Rear review E9 sill, 4 Rear review E10 wall, 5 Rear review E10 sill, 11 MAT_Canal_Render. Original expected canonical normal texture18/image13 and metallicRoughness texture20/image15; derivative normal texture1/image1 and metallicRoughness texture3/image3. The latter must be considered one map jointly used in both metalnessMap and roughnessMap.

**Geometry guard correction:** canonical 25/2 has POSITION,NORMAL,TEXCOORD_0,TANGENT,COLOR_0; canonical 34/1 additionally TEXCOORD_1. Derivative 37/0 has POSITION,NORMAL,TEXCOORD_0,TEXCOORD_1,COLOR_0,TANGENT. All other target derivative owners have POSITION,NORMAL,TEXCOORD_0,TEXCOORD_1 without TANGENT. Do not impose a blanket tangent requirement, regenerate a tangent, or mutate normals: compare the actual exact semantic attributes from the source through retained geometry and material cloning. If a runtime parser builds interleaved attributes, use exact logical accessor comparison rather than guessing or normalizing away differences. The existing canonical AO verifier is still mandatory.

## Encoded map metadata checked from exact canonical buffer slices

Both PNG payloads were verified from the matching canonical GLB binary slices and nominal image dimensions. Their encoded byte hashes match the existing source manifest. This does **not** establish runtime decoder pixel equivalence.

| Role | Bytes | SHA-256 | Exact PNG non-IDAT receipt |
|---|---:|---|---|
| Normal |1182646|0d31beac9f6c73a02917cc6050389809f5c95de67ba1f3d632fe53d72ffc6a7c|IHDR 1024×1024 RGB8, IEND; no color/profile/exif chunks|
| MetallicRoughness |591655|14073a9c66c27041a88977242f09d674485aca150c194c7f9ad0953b929aa8bb|IHDR 1024×1024 RGB8, sRGB intent=3, gAMA=45455, cHRM, eXIf, oFFs, pHYs, IEND; no iCCP|

The previously inspected shared-URI loader must still check the exact canonical slices, derivative asset SHA and all shared-image requests. Report observed decoder backend, source/image/Texture identities, dimensions and RGBA readback hashes (a 2D sRGB canvas readback is **supplementary only**, not raw WebGL upload bytes; embedded profile conversion may matter). Never silently replace images, create a donor copy, mutate UVs or infer pixel equivalence from equal PNG hashes.

## Read-only diagnostic implementation requirements

The attempted local source module draft was written, but the cloud transport dropped before it could be archived. A single reattachment came back read-only with the old working directory absent. That unarchived draft was lost; no durable source module, integration diff, syntax/CPU test pass or browser run exists. Original pinned assets and existing code remain recoverable. The exact observed owner map above is the durable input for the next reversible source-only build.

- Narrow route: loopback HTTP localhost/127.0.0.1 only, exact path / and only five single-occurrence query keys `model=project&space=building&tod=noon&preset=front&textureAllocationDiagnostic=1`; no hashes, auth, unknown/duplicate values or rollback flags. Load observer dynamically only when exact opt-in (ordinary build/view unaffected). Require existing canonical SHA/AO/manifest verified, west ready, westUpperGf/externalReview/reviewSpeed/sideRearPalette datasets ready, and root still hidden at Exterior before make-visible. Any failure yields diagnostic HOLD without changing app fallback or visibility logic.
- Capture canonical parser associations immediately after verified parse/AO and before model add. Capture exact derivative parser associations inside reviewTextureSpeed.load after the existing verified SHA/length and image-decode checks, before scene return; only exact derivative URI/hash. Keep scoped WeakMaps with owner, original material/geometry, wrapper/source/image identities and sampler/UV/source version snapshots; never retain parser or raw asset bytes globally. Capture exact source index/attribute arrays only for those 16 expected owners, prove unchanged final sequence except canonical 25/2 mask, compare final indexed vertex coordinates using read-only root-local transform composition.
- Scan **all scene owners** including hidden and material arrays, shadow/custom materials, shader uniforms and scene environment/background; fail on extra or missing slots, unmatched wrapper/source/image identity, hidden or outside-model owner, source owner duplicated, mixed protected owner, opaque ownership or any mutable/custom/unsupported texture source. Record canonical masked owner as explicitly inert, not a silent omission. Distinct material clones may be expected only if exact original map wrapper and final geometry match and the source association is preserved; all three material slot aliases verified. No global texture dedupe, no renderer changes. Scene traversal cannot alone prove process-wide external ownership; that remains HOLD.
- Frozen Three r187 WebGLTextures.getTextureCacheKey order observed in version-marker 187 source: wrapS, wrapT, wrapR-or-0, magFilter, minFilter, anisotropy, internalFormat, format, type, generateMipmaps, mipmapsAutoUpdate, premultiplyAlpha, flipY, unpackAlignment, colorSpace. Include normalized separately as it affects getInternalFormat. Compare mapping/channel, matrixAutoUpdate, actual UV matrix/offset/repeat/rotation/center; source dataReady, wrapper/source versions, update ranges, class/target, mip level count/dimensions and profile. No manual mipmap, compressed/data/canvas/video/array/cube/external/render-target texture or dynamic callback. For the exact stock non-colour RGBAFormat+UnsignedByte, internalFormat null, normalized false and generated 1024×1024 mips, predicted RGBA8/TEXTURE_2D/11 levels only if no resize; never claim actual storage from prediction.
- With pinned r187 renderer.properties.has(object), check all candidate wrappers and source objects before and after asynchronous supplementary image readback, while model is hidden. In r187 WebGLProperties.has only checks the WeakMap; avoid .get(), which creates entries on absence. Existing properties mean fail-closed even if allocation is not yet established. Collect exact source/readback/owner receipt locally; no WebGL calls or mutation in observer. Even a complete preupload observation is `allocation not measured; reuse not authorized`.
- Build and archive source before tests; independent restore before any actual render. Native actual renderer source+cache-key handle/storage/upload/deletion evidence and lifecycle tests remain a separate subsequent gate; only then consider preupload sharing candidate and five-view/four-TOD+true controls/physical performance proof. No public release or protected façade edit.

No paid work or browser/Blender run occurred in this source lane. All existing production and backup paths remain unchanged.
