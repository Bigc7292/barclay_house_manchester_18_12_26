# Cloud production readiness and recoverability — 2026-12-25

This is an operations-only checkpoint. Main and the public Vercel deployment are unchanged. The acknowledged production baseline is `ace481a8b8fcda1e73f7b7fddc8a9c3e4296a7b2`, production alias READY. The identical rollback branch is `backup/pre-cloud-production-readiness-ace481a-2026-12-25`.

## Independently verified
- A managed cloud Linux workspace starts independently of the Windows laptop. Git clone/sparse checkout resolved exact main SHA; the GitHub connector reports write permission, and the Vercel connector resolved production READY with the exact SHA. Local CLI GitHub sign-in is not configured; use the authorized GitHub connector for safe commits or authenticate independently.
- A Blender 4.3.2 background mesh creation smoke passed; Python 3.12, Node 24 and Bun 1.5 were available. The cloud has no observed physical GPU.
- Authenticated private file transfer preserved the original plan archive (30 original, 30 scaled and 30 colored drawings plus provenance), all 61 reference photos plus style reference, shared fitted donor asset and licensed texture archive, and multiple generated model checkpoints. Archive SHA-256 and zip CRC checks were performed. Raw plan/photo content is private and is not committed to this public repository or uploaded to render providers.
- Exact Bronze Studio 2 portable native preview archive was materialized, SHA checked, unpacked in the cloud and served on loopback. HTTP 200 for root, private input and fitted GLB; no public host. This confirms portable source delivery and local serving, not a new WebGL/visual acceptance.
- Existing local model checkpoints and original laptop files remain intact. Source and previous generated variants are retained; later agent outputs add separate versioned archives.

## Remaining readiness checks
- Patch CLI installed. Separate cloud account authorization required via official device flow; never place tokens in repository, archives or chat. Prior desktop connection is independent. Cloud hosted GPU work uses available credits within a clearly bounded job, verifies actual usage and stops only its owned job. User authorized use of existing Patch/Kaggle/Modal credits; no spending outside available balances without separate approval.
- Cloud shell Playwright package is installed, but its Chromium executable is missing and official browser download returned access denied. Hosted browser and local physical-GPU testing are distinct; do not claim a completed native cloud GPU benchmark. Use independently authorized physical-device or cloud-compatible GPU test before release. Browser-ready production and model-ready production are separate.
- Pin environment and asset versions, validate every checksum, no raw unlicensed source shared externally. Exact source dimensions and real-world rights remain subject to existing per-layout gates. All new layouts remain illustrative/private until approved visual and native controls/performance gates pass.

## Reverse switch and checkpoints (mandatory)
1. Record existing public commit/deployment alias and verified baseline before any change. Create named backup ref and isolated feature/review branch. Do not force push, delete or overwrite baseline.
2. Keep source, prior GLB, configs, private asset provenance and migration archive unchanged. Validate archive bytes and member SHA-256; save new variants separately. Archive identifiers live only in the owner's private handover, not this public repository.
3. Test source conformance, collision and real renderer; preserve existing features, approved façade, and no basement. Record actual failures/HOLD, not estimated success.
4. Integrate only verified approved changes with exact rollback feature flag or previous commit/deployment. Verify the rollback and the public alias. If a change fails or regression appears, use the tested reverse switch/previous deployment, record exact evidence, and retain all work.
5. Scheduled pipeline runs resume from recorded artifact hashes and review branches; no agent run is unlimited. Prefer cloud for CPU/source production; use approved GPU service for render-only derived assets. Never turn a private prototype into a public claim merely to speed throughput.

No production runtime, model, environment secrets or source files have been changed by this document.
