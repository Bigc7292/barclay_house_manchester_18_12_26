# Rolling live recovery checkpoint

Owner direction, 26 December 2026: maintain one primary rollback checkpoint at the latest successfully verified live version. Move it forward only after successful release and verified recovery, then retire redundant superseded checkpoint copies where safe. This does not authorize deletion of unique source work, Git history, or unverified backups.

## Current primary checkpoint

- Public URL: https://barclayhousemanchestergf.vercel.app/
- Main commit: `ace481a8b8fcda1e73f7b7fddc8a9c3e4296a7b2`
- Active Vercel deployment: `dpl_GB5fnLvnwtsZL1PxvFGvQW5iefJp`, Production READY, public alias confirmed 26 December 2026.
- Existing recovery branch: `backup/pre-cloud-production-readiness-ace481a-2026-12-25`.
- Keep the current deployment, commit, required assets and exact manifest recoverable until a replacement passes the release and recovery checks.

## Move the checkpoint forwards

1. Preserve current primary checkpoint and exact candidate assets before modifying anything.
2. Work in isolated review scope; commit changes, document affected files and asset integrity. Distinguish draft/preview from production-ready.
3. Verify the candidate against the relevant actual visual, native interaction, loading and safety checks. Do not treat a source build alone as acceptance.
4. Verify the new version on the public alias after approved release. Record deployment ID and commit SHA; confirm rollback to the prior version remains possible until the new build is independently restored and tested.
5. Once the new live build and recovery are proven, designate it the new primary checkpoint. Keep one clear current reference, not many competing rollback targets.
6. Retire only redundant superseded recovery copies whose content is already preserved and independently recoverable. No unique assets, unfinished candidate work, original plans, source history, or rights/provenance records may be lost. Do not rewrite Git history to free quota. If a storage issue requires deletion or payment, verify the exact affected store, quota, and durable recovery first.
7. On failure, stop, preserve evidence, and restore the last verified live deployment. Never move the checkpoint to an unverified candidate.

The repository remains the source/version history; large binary files should use verified, access-appropriate storage with exact integrity manifests, not needless replicated snapshots. Git LFS is a metered account service; neither regular repo size nor an unverified warning establishes quota exhaustion. See https://docs.github.com/en/billing/concepts/product-billing/git-lfs.

This document changes no application runtime, deployment or stored asset.
