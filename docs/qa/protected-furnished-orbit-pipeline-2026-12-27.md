# Protected furnished-orbit pipeline verification — 27 December 2026

Status: **owner review only**. No production apartment, exterior geometry, source plan or production alias changed.

## Review composition and safety

- Retain the original shell, immutable materials and each separate model. Compose a separate furnished orbit review from its exact, world-fitted GLB parts at identity transform. Match byte and SHA-256 manifests, active primitive ownership, root association and finite model transforms; reject wrong, swapped, missing, malformed or duplicate parts.
- Preserve strict owner-preview origin/path checks and provider authentication. The browser scope guard is not authentication. No public source sheets or derived owner-only model assets belong in this repository.
- Use restrictive CSP and same-origin requests. Three.js decodes embedded GLTF images using blob: URLs, so narrowly permit blob: for connect-src as well as images; no arbitrary remote origins or unrestricted scripts. Hash the exact inline import map.
- Retain source attributions and transformations. CC0 material provenance and CC BY 4.0 fixture credits have specific receipts; private draft use is not blanket commercial/legal approval.

## Actual validation

Bronze Studio 1: 11/11 CPU tests, 15 exact local HTTP file checks and seven rejection checks. Native pinned Chromium 158.0.8127.0 verified 14 exact HTTP responses, 18 image bitmap loads, no CSP violations or warnings, 1280×580 canvas; initial view matched the prior rendered image exactly (742,400 pixels), trusted orbit changed 74,577 pixels, and reset restored all pixels. Local single-run readiness is not a production performance benchmark.

The protected hosted variant had 16/16 exact provider source references. Seventeen distinct unauthenticated URLs at each generated and stable host returned SSO redirect with no-store. Authorized browser reached the correct model page and loader; its WebGL renderer could not initialize because that browser has disabled graphics. Hosted native render, walking, fixture interaction and photorealism remain unaccepted.

The catalogue change passed 28/28 CPU/interface checks. 111/111 hosted source refs match, 108 were retained unchanged, only three catalogue metadata/UI files changed. Generated host protected checks 41/41; stable representative checks 6/6. Actual browser navigated from main site's Apartments → Owner review → catalogue → Bronze Studio 1 furnished draft. The old shell and all 27 layout links, 30 plans, and four existing production entries remain. The extra view is not an extra apartment.

Bronze Studio 3: four distinct roughness sources resolved in six embedded image instances; 1,553,408 G-channel pixels exactly matched recovered licensed source maps and R/B packing was verified. Five fitted parts (identity transforms only) passed 14/14 source CPU tests and 18 exact local HTTP file checks. Native review and hosting remain pending.

## Recovery

Public main and its verified rollback branch remain identical at 3f5dd08ac830286e5d63409162d0fbb9048a3948. Private access-controlled source, model and receipt archives were saved and independently restored byte-for-byte. Previous protected hub deployment remains available for alias rollback; no asset/history deletion or public alias move. Keep all historical unique source and evidence. Protected owner-review receipt IDs and deployment references are recorded privately, not in this public repository.

Next: physical GPU owner walkthrough, source-fit checks, high-standard rendered realism, actual fixture/robot walk, speed measurement and approval before model production release.
