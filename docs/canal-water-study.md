# Canal water study · realism preview

Base: exterior lighting preview `51125a3ab26355696fe4260930d376f61b7c9fb5`. Optional and off by default. In Building → Canal, use **Canal water study** or open `?space=building&preset=canal&tod=noon&water=1`. The toggle is shareable and no water is rendered in other views or the guided tour. Activating the study lowers only its camera target to make room for the water; toggling off restores the standard Canal framing. The first visual pass showed regular checker-like ripples, so the final shader breaks up their phases and lowers both ripple contrast and highlight intensity.

| What | Why | How |
| --- | --- | --- |
| Calm, muted canal water | A narrow urban canal needs short ripples, not ocean swell or foam. | Three analytic ripple directions perturb Fresnel reflection; use grey-green water, subdued sky and time-of-day tint. No textures or new dependencies. |
| Live reflection on suitable screens | The building should reflect when the view angle allows. | Reuse pinned Three.js WebGL Reflector (MIT), with a 256² non-multisampled target and very small blur/distortion. This was chosen over Water.js because Reflector provides explicit target disposal when leaving the view. |
| Lower cost on mobile and reduced motion | A mirrored scene adds a render pass and ongoing animation costs. | At under 800 px, on coarse pointers or with reduced motion, use static ripples and a sky tint without allocating a mirrored render target. Desktop ripples request at most 12 additional updates per second and stop offscreen, after hiding the document, or when leaving the study. |
| Clearly identified test context | The project has no surveyed canal edge or water level in the standalone asset. | Approximate water strip and two plain banks are kept separate from the GLB. They are illustrative, not a statement about the real canal width, position or level. |

Google Maps, the native GLB/mask, existing lighting, interiors, basement and production are unchanged. This does not fix the Google Maps canal seam. Rollback: turn the study off, or revert this commit on the preview branch.

## Validation

Type-check, all 33 unit tests and the production build passed. Tested the actual built application in software-WebGL Chromium at 1160 × 770: off by default, desktop reflection rendered on toggle, URL added and removed `water=1`, a directly opened link used the static reduced-motion shader, and selecting Front removed the study. No page or shader errors were reported. Mobile policy is covered by automated tests; not a physical-phone benchmark. The two lazily loaded water/reflector bundles total approximately 3.3 kB gzip. The heritage GLB remains byte-for-byte unchanged (SHA-256 `7adcf13565c098e98487fea741c3adf1635bc213e618d089a9907cc8675e3fda`).
