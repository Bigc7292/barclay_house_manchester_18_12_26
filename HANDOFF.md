# HANDOFF — Barclay House / G.13 Kirivara (model-agnostic cold takeover)

Updated 2026-12-24 (Dubai). Any agent/model: start here, then `AGENTS.md`,
`docs/qa/kirivara-g13-sprint1-2026-12-24.md`, `LICENCES.md`.

## Baseline & branches
- Repo: `Bigc7292/barclay_house_manchester_18_12_26` — **visibility was PUBLIC
  at last audit (2026-12-24); expectation was private. Verify in Settings
  before pushing anything sensitive. Never push secrets or raw Fab/Quixel.**
- Baseline commit: `5086516b472898899956a377ced894e76b39c844`
  ("Gemini handover: Kirivara G13 candidate (opt-in kirivara=1, HOLD) +
  docs/manifests/licences, rollback e727dfc"). Parent/rollback:
  `e727dfc0e8ca35cb963ab3d84c31d543e690a9c1`.
- This handoff lives on a **candidate branch only**. Do not push candidate
  work to `main` without Colin's visual confirmation + gated release.
- **PR #12 "Muse coordination inbox — DO NOT MERGE"**: draft, coordination
  only (`coordination/muse-inbox` → `coordination/base`). Never merge it,
  never use it as a release branch. Leave untouched unless coordinating.
- Other branches at audit: `review/interior-g13-kitchen-2026-12-22`
  `6487924f…`, `review/external-first-2026-12-22` `882ccd18…`.

## Live production (do not break)
- https://barclayhousemanchestergf.vercel.app/
- Building: `?space=building&preset=front&tod=noon`
- Maps: `?space=map3d&preset=street&tod=noon&model=project`
- G.13 live: `?space=lowergf&preset=g13_lounge&unit=g13`
- Kirivara candidate: add `&kirivara=1` (opt-in only; absent/`=0` = live
  default, unchanged). Rollback = remove flag / revert to `e727dfc`.
- Publish rule: newest version live on BOTH Building + Maps, verify both in
  a real browser, Colin confirms visually first, one approval per milestone,
  explain the approval plainly before asking.

## Active gates (locked — do not self-promote)
```
Floor: Conditional Pass
Worktop: Conditional Pass
Sofa: Conditional Pass
Lighting: Conditional Pass
Bake: Incomplete
Overall: HOLD
```
- Critic mandatory, HOLD authority; PASS needs ≥85/100, zero P0, and Colin's
  visual confirmation. Last critic scores ~62–74/100 HOLD.
- Scope lock: G.13 kitchen + living only (canonical straight-run kitchen +
  lounge; Patch island/TV layout is a separate candidate, do not swap).
- Hero order: Floor → Worktop → Sofa → Walls. Swatch-first under fixed
  light before full-scene application.
- Screenshots: locked cameras, controls hidden/minimised, full load + 2s
  (in practice network-quiet 8–10s + 2.2s, ≥220 requests for identical
  lounge props), identical props Morning vs Golden.
- Preserve: Walk/collision/joystick/toggles/loading priority, front stone
  (perfect, do not touch), entrance granite, exact Smeg-slot range cooker
  (`range-cooker.glb`, never substitute), blue sofa per barclay-house.com.
  Questions: check barclay-house.com first, else logical decisions,
  quality/realism focus.

## File map (in repo)
- Candidate code: `src/three/kirivaraG13.ts` (+ test; material library,
  per-TOD HDRI PMREM, portals, contact-AO decals,
  `createKirivaraKitchenGrounding`), `src/three/buildLowerGfScene.ts`,
  `src/three/ThreeLowerGfViewer.tsx`.
- QA/status: `docs/qa/kirivara-g13-sprint1-2026-12-24.md`
- Manifests: `docs/qa/kirivara-materials-manifest.json`,
  `kirivara-fab-manifest.json`, `kirivara-fab-expand-manifest.json`,
  `interior-asset-manifest.json`; licences in `LICENCES.md`.
- Handover docs: `docs/qa/GEMINI_HANDOVER_2026-12-24.md`, this file.
- Derived textures (binary, NOT in Git — see below):
  `public/tex/kirivara/<surface>_{d,n,r}[_m].jpg`
  (floor/plaster/stone/tile/teddy/rug/curtain/wood/metal).
- Asset guard: `node scripts/check-assets.mjs`.

## Non-Git assets (local disk only — restore before enabling kirivara=1)
Local candidate tree has no `.git` (snapshot). Binaries cannot go through
the snapshot connector (UTF-8 text only) and must not be pushed as large
binaries: **Git LFS last verified 9.01/10 GB (90%, ~0.99 GB headroom,
resets 2027-01-01, uncapped = overage bills)**. Vercel free team hit 100%
of 10 GB deployment storage 2026-12-21 — frequent ~231 MB deploys refill it.
- Verified non-Git backup: `~/workspace/backups/barclay-kirivara-2026-12-24/`
  — 197 files: textures-kirivara 54 (2,371,623 B), patch-cycles 33
  (10,640,309 B, incl. `dl/out/g13-kitchen-living-cycles.blend`),
  shots 109 (70,305,502 B).
  `BACKUP_HASHES.json` SHA-256:
  `5e308a367e19b06def3d497ddb92bc039f37ec79602f3b90e88565c9c43739aa`
- Working copies: `~/workspace/barclay-takeover/repo/public/tex/kirivara/`,
  `~/workspace/barclay-takeover/kirivara-g13/patch-cycles/`,
  `~/workspace/barclay-takeover/kirivara-g13/shots/`
  (locked proof: `contact-grounded-before-after.jpg`,
  `groundedafter-{kitchen,lounge}-{morning,golden}.png`,
  `contact-final-before-after.jpg`, `finalafter-*.png`).
- Raw Fab/Quixel zips: `~/workspace/barclay-takeover/fab-raw/` —
  **never commit, never redistribute** (Fab Standard licence; EULA accepted
  by Colin 2026-12-24; free assets only, log URL/date/hash in LICENCES.md).
  `.gitignore` excludes `fab-raw/` and secret patterns — keep it that way.
- Sprint/playbook/history (local): `~/workspace/real-estate-3d-pipeline/`
  (`sprints/current_sprint.md`, `ENGINEERING_PLAYBOOK.md`),
  `~/workspace/gemini-handover-2026-12-24/` (+ `.zip`, docs only),
  `~/MEMORY.md`, `~/memory/topics/real-estate-3d.md`.

## State of the work
Done (candidate): continuous kitchen+living floor (single slab, world UV,
no seam overlay), Ziarat White Marble worktop (veined, roughness
0.25–0.35, clearcoat 0.30), blue bouclé sofa (teddy PBR + sheen),
per-TOD HDRI + window portals (Morning/Golden distinct, no blown windows),
kitchen assembly restored (fridge/cooker/hood/washer/wine cooler — earlier
"missing" was a screenshot loading race), kitchen grounding pass
(per-appliance tight contact AO + kickplate strip + threshold fade;
bounds verified: all appliance placement Y = floor top −0.700, zero gap;
critic: floating read reduced, not eliminated).
Patch.gg Cycles target exists (30 credits spent, session paused, ~395
credits left; Colin: use credits for quality) — procedural target only,
not exact G.13 geometry.

## Next (priority order)
1. Kitchen grounding: prove visible diff (side-by-side crops/heatmap);
   feather AO band, per-appliance soft pools, cooler/washer front edges.
2. Finish HDRI + AO/contact bake verification; Cycles lightmap bake still
   owed (Patch/Blender route) — Bake stays Incomplete until verified.
3. Re-run 4 locked shots (Kitchen/Lounge × Morning/Golden), identical
   props, load + 2s; critic re-score.
4. Compress textures (desktop ~1.83 MB > 1.5 MB budget), KTX2, phone/GPU.
5. Exterior-through-glass inconsistency, flat rug, Golden sofa crush,
   worktop in-situ close-up.
6. Only then: Colin visual confirm → publish Building+Maps parity →
   live-browser verify both → report plainly what is live vs missing.
