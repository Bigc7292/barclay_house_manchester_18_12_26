# Bronze Studio 1 furnished review — textile provenance and attribution gate

Date: 2026-12-26. Baseline public code: 3f5dd08ac830286e5d63409162d0fbb9048a3948. This is a source-only QA record; no model, public page, production deployment, or existing rollback point changed.

## Linen source chain — PASS for this specific texture

- Source: [Poly Haven Rough Linen](https://polyhaven.com/a/rough_linen), [Poly Haven CC0 license](https://polyhaven.com/en/license). Published creator credits: Rico Cilliers (processing), colormass (photography).
- The existing public `docs/g13-scanned-linen-manifest.json` (blob 27f867309661196ac33ff24508e0e2a130f244d0) records source 1k JPG SHA-256 `04897d7611d7390ddf5b2c6f7273f448dfc48341fdbd1f4f207fa30b331d7f57`, MD5 `663db789fb075462b685c1f740e58930`, and processed WebP SHA-256 `09945b0c3143c78c313acba1216a4a247d5cd293cd7ccfd355d9245dd97385ed`.
- Actual official JPG bytes matched the recorded hash and size. Actual exact-commit existing WebP 488,180 bytes matched the recorded SHA; decoded 1024×1026 RGB pixels were identical to the recovered intermediate PNG (all channels, max delta 0; encoding differs).
- Independent recreation of the archived neutral linen transformation reproduced the final embedded V3 texture byte-for-byte (997,181 bytes). This establishes the specific texture provenance, not visual realism, full asset rights, or release approval.

## Toilet donor attribution — must appear in the review viewer before release

Publisher: [Vinish free 3D models, bathroom](https://vinish.dev/free-3d-models/bathroom). The original donor provenance and existing repository credit/license text identify the CC BY 4.0 asset. An independent raw repository GLB redownload timed out, so do not claim that additional check passed.

Required visible attribution:
**Toilet** by [vinish.dev](https://vinish.dev/free-3d-models/), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); orientation/placement adapted and repackaged for Barclay House.

## Gate status

The exact original shell is unchanged. A separate furnished static-orbit viewer source has passed 11 scoped CPU integrity/policy checks. Native browser loading/scene association, actual orbit, visual quality, walkability, interactions, device performance, complete asset attribution, and release acceptance remain HOLD. Do not treat a static preview as a native walkable model. Preserve the original shell and furnishing sources and verified rolling production checkpoint. No raw supplied plan/photo or owner-only model is included in this branch.
