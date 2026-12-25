# Generic offline cloud recovery playbook

This implements the recovery checkpoint policy (exact base commit `650fbf68184f434fe731c6268bb30e65c84bc9a1`). It has no project-specific plan coordinates, private Library identifiers, provider credentials, network installer, renderer execution, or deployment logic. It is intentionally offline and fails closed.

## Prepare independently authorized inputs
1. Confirm the chosen computer's environment and free space. Obtain a **fresh exact Git checkout** using the user's existing authorized Git connector/official sign-in procedure. Never checkout over existing work. Use the expected full 40-character commit; the CLI verifies local HEAD, clean tracked contents and credential-free HTTPS or SSH origin identity. Git LFS object data and submodule completeness require their own checked manifests; this script verifies Git HEAD and clean tracked files, not remote repository availability. Keep Git separate from source inputs and restored output.
2. Outside this script, materialize the precise named Library files (source, donor, checkpoint, optional lock, registry and evidence archives) in a separate existing absolute canonical input directory. Derive expected SHA-256 and byte lengths from prior verified receipts, not only the new materialization. Keep the original archive unchanged. Do not include secrets, auth/session configuration, proprietary reference data in Git, or private photos in renderer upload packages.
3. Create a private manifest from that known inventory. The manifest itself must have a separately known SHA; the script accepts no unknown manifest keys or missing required artifact kind. Each ZIP must include a member manifest, or an external preexisting SHA-bound inventory sidecar. It must list **every regular file** as {"sha256":"...","bytes":123}; an embedded manifest itself is excluded from its own inventory. ZIP CRC and per-member SHA are independently checked while streaming. Standard layer archives with no member inventory remain HOLD until a trusted sidecar is provided (don't fabricate member checks from missing data).
4. Use generic labels rather than personal filenames in transfer packages. Example shape only, literal placeholders must be replaced with known values. The top manifest and actual data remain private:

```json
{
  "schemaVersion": 1,
  "repository": "owner/repository",
  "commit": "<full expected Git SHA>",
  "requiredKinds": ["source", "donor", "checkpoint"],
  "artifacts": [
    {"name":"source","filename":"source.zip","kind":"source","bytes":123,"sha256":"<expected SHA-256>","zip":{"manifestMember":"member-manifest.json","maxUncompressedBytes":104857600}},
    {"name":"donor","filename":"donor.zip","kind":"donor","bytes":456,"sha256":"<expected SHA-256>","zip":{"manifestSidecar":{"filename":"donor-member-manifest.json","sha256":"<expected SHA-256>"},"maxUncompressedBytes":104857600}},
    {"name":"checkpoint","filename":"prepared.zip","kind":"checkpoint","bytes":789,"sha256":"<expected SHA-256>","zip":{"manifestMember":"manifest.json","membersField":"members","maxUncompressedBytes":104857600}}
  ]
}
```

The optional `membersField` selects a map from a wrapped inventory. Also support exact plain non-ZIP files, with the same filename, SHA and byte count fields and no `zip` block. Set `requiredKinds` according to the precise job; a full-layout rehydration should require sources/donors/checkpoints, while a pre-prepared verified isolated render package may require just checkpoint. Explicit ZIP size cap is mandatory (up to 200 GiB); size limits, safe paths, duplicate/casefold names, special files, encrypted members, missing/extra members, and known secret names/signatures are checked. A guard is not a comprehensive scanner: unknown secrets can hide in arbitrary binaries or filenames. Owner/custodian must independently vet the archive before sharing or copying.

## Dry default, then restore, then independently verify

Use Python 3.10+ standard library and Git. No network, no checkout mutation, no provider action. Example shell below uses placeholders and paths to **fresh** separate directories; give the script actual absolute canonical paths. Obtain the manifest hash from the prior trusted record, not from an unverified download.

```sh
# Dry verification is default, and doesn't create output:
python scripts/cloud-recovery/cloud_recovery.py \
  --manifest /private/input/recovery-manifest.json \
  --manifest-sha256 EXPECTED_MANIFEST_SHA256 \
  --repository owner/repository --commit EXPECTED_FULL_GIT_SHA \
  --git-dir /private/exact-checkout --input-dir /private/input \
  --destination /private/new-restore
# Only after dry pass and explicit scope, repeat same command with --apply.
# Repeat same command with --verify-restored to verify exact recovered inputs
# and restored member inventory again. This is idempotent and doesn't rewrite.
```

Dry-run confirms input checks, exact Git, free disk and host physical memory (not cgroup availability), pins and Python version. Apply refuses existing destination even if empty, demands enough free space for originals plus extraction, creates a new private directory exclusively and uses binary exclusive writes. Original archives retained under `archives`, extraction under `restored/<label>`, sidecar inventories under `inventories/<label>`. A start marker is retained. Only the completion receipt after independent extraction recheck and repeat verifier pass qualifies the recovered payload. Interrupted/incomplete destinations are kept as evidence, never overwritten; choose a new fresh directory. Restore never mutates the original source or Git. It will not automatically restore configuration for a paid provider, browser cache, cookies or credentials.

## Pinned tooling and later explicit environment readiness
The restore emits an npm package recipe and Python direct-pin recipe:
- bun **1.5.0**
- @patchgg/cli **2.14.1**
- @sparticuz/chromium **158.0.1**
- playwright-core **1.66.1**
- shapely **2.2.0**
- trimesh **5.2.6**

These are exact direct package pins, not an assertion that a new platform supports every binary or that transitive dependencies are locked. Include separately verified package-lock and fully hashed compatible Python lock/wheel inventory as named `toolchain-lock` artifact(s) when available, then install in a fresh isolated environment using the official package manager (for example npm ci from approved matching lock; pip --require-hashes using approved full hashed lock). No packages auto-installed here; do not run unknown setup scripts or borrow credentials. Verify installed package metadata by adding `--check-installed-toolchain /absolute/isolated/node_modules` to dry CLI, running with that exact Python environment. Actual Bun/Chromium binaries, renderer readiness and real browser interactions need additional runtime proof; CLI metadata verification is not runtime acceptance. Reauthenticate providers only through verified official supported flows when independently needed. No paid job retry until exact previous session/job is terminal, final charge inspected and allocation confirmed.

## Verification history

25 stdlib fixture CLI tests passed; one actual archive verification of 3 previously verified recovery packages (56+41+19 manifest members) passed independent ZIP CRC + SHA. Fixture Git local HEAD/origin cleanliness, dry default, apply/verify twice, no overwrite, tampered checksum, malformed paths and wrong Git, sidecar, symlink, secret guards, missing kind and ZIP cap checked. Actual pre-prepared package had been regenerated to exact original prepared receipt; this proves archive recovery only. The generic tests use a synthetic Git fixture, not a claimed live production checkout; no npm/pip installation, no browser, no paid work, no model modification, no deployment.

```sh
cd scripts/cloud-recovery
python -m unittest -v test_cloud_recovery
```

Save completed receipts and raw evidence in private Library after every meaningful stage and verify a readback before proceeding. A verified runnable pre-run checkpoint does not constitute visual or native quality acceptance; apply strict independent review and rollback gates separately. Git backup branch `backup/cloud-bootstrap-parent-650fbf6-2026-12-26` preserves exact prior policy.
