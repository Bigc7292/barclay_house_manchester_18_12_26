# LowerGF staged light-family preparation: safety gate HOLD

Source: exact isolated base 5b2c7b2a3ef8abbc903206b351d865cfb15cc19a; previous burden plan 4d3146d. Read-only runtime and installed Three r187 source inspection; no browser/network or runtime/model changes.

## Why not ship a stage flag
- src/three/barclayAssetLoader.ts 588–744 creates ordinary slot groups, dispatches TV synchronously, loads GLTF asynchronously, removes placeholders, adds collision targets/children, hides fallback, invokes handle callback and redraw. It has no transaction across parent/child mount and failure statuses. buildLowerGfScene.ts 2686–2770 creates nested TV/lamp children only after parent loads. At 2870–2921 floor-lamp extras have **no procedural fallback**: only pendants and matching wall-art fallback references. Holding the family visibly delays floor lamps or requires invented stand-ins.
- ThreeLowerGfViewer.tsx 846–853 applies TOD default only to registered lamp handles. 1031–1084 resolves actual selected unit and falls back to all handles only if unit has none. Deferring handle publication changes the set exposed to a TV/lamp operation during stage (possibly other units). Fingerprinting state after event cannot replay those semantics. Publishing early creates invisible interactive controls not matching baseline. An abort must occur before every relevant operation.
- Installed node_modules/three/src/renderers/WebGLRenderer.js 1400–1502 compile() is synchronous: collects both source and target lights, configures current renderer state/clipping, traverses renderable materials. Live+future source risks duplicate lights; detached snapshot can model correct counts but not exact shader/render-target readiness. getProgram 2210–2330 may generate PMREM synchronously. prepareMaterial 1362–1384 compiles front/back variants for transparent DoubleSide; reused material may compile multiple object variants. compileAsync 1519–1568 checks each material's LAST currentProgram, not every generated variant. KHR readiness query does not eliminate preceding synchronous work. No public cancellation; disposal makes absent program count ready, stale callback must never publish. Cloned materials protect live currentProgram but cannot certify all actual variants.
- Actual Reflector (node_modules/three/examples/jsm/objects/Reflector.js 218–250) hides itself, switches HalfFloat render target and calls nested renderer.render with reflection camera; shader variants include color space/tone mapping as shown by getProgramVariant 2334+. compile() does not reproduce nested pass or normal render shadow/depth/upload. initTexture is synchronous; one texture per idle frame can still block.
- Prior full-furnished trace measured 14.64–20.62s stationary render stalls during insert/light transitions, collision zero. Opportunistic stage could consolidate variants, but an exact feature-preserving readiness barrier is unestablished. No fake readiness or control freeze. Future experiment needs explicit asset/interaction transaction controller, target pass coverage, actual GPU measurements. No new runtime flags tonight.

## Lossless cross-master duplicate audit
Parsed 46 normalized primary masters (45 distinct URLs), 144 texture entries, 111 exact encoded-image SHA groups. Seven groups span distinct URLs; three more same ornate-mirror GLTF parsed at two fit sizes. All observed groups match image bytes/dimensions, sampler (linear, trilinear mipmaps, repeat), glTF flipY false, UV channel0 and no transform; expected color interpretation matches (normal/metallicRoughness linear; base and emissive sRGB). Details in cross-master-duplicates.json. Source eligibility, NOT measured allocations.

| Group | Additional equivalent texture copies | RGBA8+mips saved upper |
|---|---:|---:|
| Dining table/chair/wardrobe 512x512 base+normal | 4 | 5.33 MiB |
| Seven kitchen appliances 256x256 base+normal | 12 | 4.00 MiB |
| Cooker/washing machine/microwave 256x128 display source (color and emissive) | 2 | 0.33 MiB |
| Floor lamp/study desk 256x256 base+normal | 2 | 0.67 MiB |
| Distinct-URL subtotal | 20 | **10.33 MiB** |
| Two normalized mirror fit masters 1024x1024 normal/base/ARM | 3 | **16.00 MiB** |
| Maximum modeled cross-master potential | 23 | **26.33 MiB** |

5.6% of prior 468.2 MiB per-master URI-or-bufferView/sampler upper estimate; not actual VRAM and not a fix for shader stalls. Same-file mirror already benefits from URL decoded-image cache but still creates separate Texture and Source objects (barclayAssetLoader.ts 106–139). GLTFLoader per-parser URI/bufferView+sampler cache excludes intra-master duplicates from this total. Three WebGLTextures _sources WeakMap keys by Texture.source, then texture cache key incl wrap/filter/anisotropy/format/type/mipmap/flipY/premultiply/colorSpace etc. Byte identity alone does not change cache identity.

Future opt-in candidate: source-identity registry before first GPU upload, retaining distinct Texture objects/material uniforms/UV and role, validate exact decoded bytes/all GPU state keys, same realized anisotropy tier, stable format/type/unpack/premultiply, explicit lifetime/refcount. Never share mutable whole Texture objects or alter normal/roughness pixels. Verify clones/disposal, simultaneous viewers, device-tier changes, cache invalidation/alt URLs, load-error fallback, canvas/video/render-target exclusion; measure renderer.info.memory.textures/load/long-task and compare exact views. No implementation tonight. This modest upper saving is secondary to plant/candle/lighting burden and shader-churn investigation.

No GPU, browser, production/deploy, key, raw asset or source modification.
