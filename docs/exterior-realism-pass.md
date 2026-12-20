# Standalone exterior realism pass

Base: production `263892d8c3f9ce46927a1a971710fc4683dc2778`. New work is preview-only. The shared heritage GLB, Maps placement/mask, existing camera presets, apartment models, and basement are unchanged.

| What | Why | How |
| --- | --- | --- |
| Improve the readability of the canal elevation | Every direct-light preset came from the same, street-facing hemisphere. The rear relied on ambient light, which did not describe its recesses well. | Added a restrained, fixed world-space light from the open canal side, using a cooler color than the key light and less energy. It does not follow the camera or cast a second shadow. |
| Ground the building | The existing floor shadow was uniformly faint. | Vary the existing receiver opacity by lighting preset. A first comparison showed the distant shadow was too dark, so fade it outward from the displayed model bounds. Retain the same geometry, shadow buffer and on-demand rendering. |
| Differentiate morning, noon, golden hour and night | The previous presets used mostly the same sun elevation and a single sky/ground tint. | Give each preset explicit sky/ground tones, key direction, environment strength and entrance lamp level. These are presentation settings, not a solar or materials survey. |

The historic stone, lettering and approved provisional roof geometry remain as supplied. Do not claim that a standalone lighting change remedies residual Google photogrammetry at the canal.

Rollback: revert this commit on its preview branch. Production and the previous preview are separate.

## Canal water research

Recommended prototype: the MIT-licensed [Three.js Water WebGL add-on](https://github.com/mrdoob/three.js/blob/dev/docs/pages/Water.html.md). Water.js is present in the project's pinned Three.js 0.187.0; no new dependency needed. Build one separate short canal strip against a correctly placed bank before integration. Use dark grey-green base tones, low-amplitude dual-scale ripples, Fresnel reflections, no ocean swell, and no foam except where reference supports it. Begin with a 256px reflection target for desktop; compare 512px only after profiling. For mobile or reduced motion, keep the static ripples and environment reflection without a full mirrored scene pass or an always-on animation frame loop.

Alternatives: [drei-vanilla MeshReflectorMaterial](https://github.com/pmndrs/drei-vanilla) for a softer planar-reflection implementation reference; [screen-space versus planar comparison](https://github.com/m2-md/screen-space-reflections-water-plane) for off-screen reflection tradeoffs. Do not use the legacy WebGL Water2 as the base of new work: the [upstream migration guide](https://github.com/mrdoob/three.js/wiki/Migration-Guide) records its removal from the newer code path.

This is not a Google Maps fix. The Google native GLB path does not run Three.js water shaders; ordinary glTF PBR is the shared format. A water plane over the Google tiles could create shoreline errors, so no Maps patch or water geometry is included in this pass. A standalone prototype is illustrative until checked against current canal photographs and banks.

## Verification

- Dependency install used the committed Bun lockfile. TypeScript, 30 automated tests, and both baseline and candidate production builds passed.
- Baseline and candidate served the identical shared GLB (SHA-256 `7adcf13565c098e98487fea741c3adf1635bc213e618d089a9907cc8675e3fda`). No new textures, geometry, or runtime dependencies.
- Matched Chromium software-WebGL renders at 1160 × 770 confirmed the front and canal views load with the new rig. In the final noon comparison, the canal elevation is cooler and easier to read; the refined contact shadow fades away from the wall. The visual pass is not a mobile performance benchmark, Google Maps render, or as-built survey.

## Canal-side render materials

Base and rollback point: production `e64df4e7e0fde09c2d99325f7dbfa5a8cfe647bd`. The prototype canal water is **not** being made the default. This pass improves the building in the ordinary project Canal view; the pre-existing water trial stays opt-in.

| What | Why | How |
| --- | --- | --- |
| Fine rear-wall surface grain | A uniform rear finish can read as a flat panel even with better lighting. | Add one shared 128² mipmapped texture, generated in the viewer, carrying subtle pitting and roughness variation. Keep the existing scanned tint and rough matte character. |
| Restrained dampness and runoff | Exposed render benefits from gentle tonal variation rather than an evenly clean wall. | Layer world-space variation and stronger moisture shading near the base, affecting upright rear and side render only. These are illustrative cues, not measured stains. |

No new geometry, unverified openings, standalone assets, third-party dependencies, or changes to the heritage GLB. The front stone, glazing, doorway inscription, roof, interiors, basement, Google Maps and its mask are unchanged. The new source and this log live in the main project; revert the single release commit to go back.

Validation: type-check, 35 tests and build passed. The renderer test rechecked the actual WebGL shader after catching and fixing a preprocessor line-join error. Matched 1160 × 770 canal renders and a separate front-view smoke check showed no page or shader errors; the water remained off. Both builds used the same shared heritage model (SHA-256 `7adcf13565c098e98487fea741c3adf1635bc213e618d089a9907cc8675e3fda`). This is limited material refinement, not a claim of surveyed exterior detail or a fix for Google’s seam.

## Exterior glazing and painted window frames

Base and rollback point: production `4c31c87c2dfa28e1dd775d8ec8fd398084fe8a52`. Revert this one commit if the look is not preferred.

- **Daylight:** Use non-metallic glass shading, retain the existing glass texture and views, compress its brightest color patches, and leave the renderer’s environment reflections angle-dependent. Vary the finish between three small roughness bands without adding materials per pane.
- **Evening:** Gate emission on warm portions of the existing texture so cool baked reflections do not become bright window lights. Keep the approved entrance point light and avoid rendering a fabricated interior through transparent glass.
- **Surrounds:** Existing dark painted frames get a satin, non-metallic finish. Surround stone, reveals, dimensions and geometry are unchanged because there is no verified detail drawing for alterations.
- **Scope:** In-project Building viewer only. The shared GLB, Google Maps mask and seam, window and door placement, roof, water opt-in, apartments and basement remain unchanged. No Patch account, external render job, or new texture asset was used.

Validation: type-check, 37 tests and both builds passed. Six matched Chromium/WebGL renders at 1160 × 770 compared front noon, canal noon and front night against the prior release; no page or shader errors. The night comparison shows a more selective warm glow, not all existing photographic reflections lighting together. The front and rear share the same original geometry and the GLB hashes matched exactly. Water remained opt-in.
