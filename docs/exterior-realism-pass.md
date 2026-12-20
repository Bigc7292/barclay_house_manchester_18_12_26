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
