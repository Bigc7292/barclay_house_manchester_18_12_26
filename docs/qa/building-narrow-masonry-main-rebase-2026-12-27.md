# Narrow masonry uniform source rebase — 27 December 2026

Status: **source-only HOLD**; no production promotion, new full build, native test or speed claim. Scope remains exact loopback-only, default-off experimental flag `masonryUniformReview=1` on verified canonical west/GF. No public asset or visual content change.

## Exact source and rollback

- Original candidate code: `458cfc4769612308d342d786924e89b2a8bbb0d9` on the independently retained review branch. Original candidate base: `bd2f81d248e618d1ee728e4a1577d9da1f1039dd`.
- New review branch created from live main `3f5dd08ac830286e5d63409162d0fbb9048a3948`, which remains identical to `backup/current-live-verified`. Original candidate and backup remain untouched.
- Main and original base diverge through `ace481a8b8fcda1e73f7b7fddc8a9c3e4296a7b2`; both directions were checked. Old-base-only disk timing instrumentation in `buildingCoreDiskReview.ts` and its test is intentionally not imported. Main-only owner review Gallery/source documentation is intact.
- All four candidate-modified original files were full-content and blob-identical to main before copying. Full candidate files were uploaded byte-identically and read back by SHA/content. No merge conflict, unrelated rewrite, or partial source substitution.

| File | Main/base blob before | Exact prior candidate/new blob | Review commit |
| --- | --- | --- | --- |
| `src/three/exteriorPatina.ts` | `bbe5a82dcca8cf80be5cbf52b2994d634b379249` | `53aeec5505d6c65a203396adffbfe9c779f087e4` | `168e80cdbac454819c09be503d7985aae0b094fa` |
| `src/three/exteriorMasonry.ts` | `597e4c14f7c7d07a7efc529ee42363e5c7ed8547` | `d1db0bcc42fabfea73b5e5a83d90154a0db74ce0` | `16ac5a4e8a9d6e6b842d7dc670ff5dc8583259e8` |
| `src/three/westCornerMasonryReview.ts` | `0faed563295678353ffe577ba3f4491f9608d690` | `5f52ba4f9504e09604ed99060703acecbdb1657a` | `d5afadb50305468fc5209dc3f55d7e902791363c` |
| `src/components/Exterior.tsx` | `68080c083a36c1656a1dc5c591e1233b8f7e5670` | `10d49fdfcd021ebdfcdaeb9192f315001a1059bf` | `a70a5abe4f02be66ba30387a31bd17a5ed559e33` |

Owner Gallery preserved exact blob `f658057205105f81334496cc3c16eb77f8d55d40`. Main disk cache implementation and test preserved `1dfacac314157a21f52088aaebb7c750278e797d`, `d932bf1831d5235a70a472038325e4d68e19def0`. Source compare before adding these notes: exactly four code files, ahead four commits, behind zero; additions/deletions identical to original two-commit candidate code delta. Public main unchanged.

## Next evidence gate

The previous compiled baseline and candidate had passed raw-only Front/Noon census on pinned Chromium 158.0.8127.0 at 1440x900; visible canvas 1440x839, candidate disabled and enabled matched all 1,208,160 recovered baseline pixels in two captures per arm. Actual pose publication missing, earlier second baseline was observed rather than durably archived, and single cloud timings are incomparable. This evidence **does not certify this rebased full-source build**. No prior raw files or private evidence included in the public Git repository.

Full frozen rebase build and exact source/asset checks, paired camera-pose diagnostics, stricter all requested views/time/device raw parity, trusted controls, repeated alternating scoped native timing and release approval remain pending. Keep default-off and no production changes until the full acceptance protocol passes. Reverting or discarding this isolated review branch leaves the existing live main and backup intact.
