# G.13 ML-data provenance decision (capture variant only)

| Source family | Treatment | Training/export disposition |
|---|---|---|
| Third-party catalogue meshes/textures, including two unknown 3DAssets sources, claimed CC0 and CC BY | No imported bytes in intended capture; default denied, dimension proxies only | Exclude original imported assets from ML capture; verify runtime audit |
| Asset dimensions and placements | Derived from retained catalogue and room design | HOLD until rights holder/intended use documented |
| Architect plan-derived building/unit geometry | Original G13 geometry preserved; no architectural claims beyond current scene | HOLD until appropriate architect/project rights and ML use authorisation verified |
| Oak/teddy image assets, including unreferenced variants | Original solid texels or existing procedural oak roughness; file fetch denied | Exclude original jpgs; confirm runtime absence |
| Whitworth photo | Solid neutral substitute and capture-time backdrop detach | Exclude raw image; confirm zero material references |
| Existing application procedural maps/meshes and artwork/TV | Existing generated content, no blanket ownership claim | HOLD source-code authorship/licence and ML-use rights review |
| Three.js renderer and RoomEnvironment | Existing pinned dependency, generated environment | Verify dependency terms and attribution; not artistic source clearance |
| New capture proxies and solid texels | Original unbranded primitives and colors | Local QA only at present, not independent clearance for mixed dataset |

The 168-frame historical set remains unchanged and HOLD. This variant is **not** an assertion that G.13 is training-rights-clean: actual rights-holder/source evidence plus user-approved service/transfer and compute budget are required. Do not export raw drawings, photos, or source assets. Keep local capture artefacts segregated, and rerun camera integrity checks only after the runtime source-denial proof succeeds. A synthetic generic dataset is the current safer path for ML pipeline smoke testing.
