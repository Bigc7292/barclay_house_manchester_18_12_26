# Gemini Handover — Barclay House G.13 Kirivara Sprint 1
Date: 2026-12-24 Dubai. Colin directing Gemini takeover. Continue without needing Colin except visual confirmation before live publish.

## Status (locked)
Floor: Conditional Pass
Worktop: Conditional Pass
Sofa: Conditional Pass
Lighting: In progress
Bake: Incomplete
Overall: HOLD — candidate only, nothing Kirivara live.

## Live production (do not break)
- https://barclayhousemanchestergf.vercel.app/ (main e727dfc, rollback 71484c1)
- Building: ?space=building&preset=front&tod=noon
- Maps: ?space=map3d&preset=street&tod=noon&model=project
- G.13 live: ?space=lowergf&preset=g13_lounge&unit=g13
- Candidate: add &kirivara=1 (local only, not pushed)
- Repo: Bigc7292/barclay_house_manchester_18_12_26 private, PR #12 coordination DO NOT MERGE.
- Local candidate tree: ~/workspace/barclay-takeover/repo (726M, NO .git — snapshot, cannot git commit/push from here; GitHub sync needs one explained approval via connector snapshot push, parent to arrange)
- Publish rule: newest live on BOTH Building + Maps, verify both, Colin confirms visually first, one approval per milestone, explain approval before asking.

## Canonical layout
Straight-run kitchen + lounge (NOT Patch island/TV layout — Patch is separate candidate). Smeg-slot range cooker exact same brand/model file range-cooker.glb — never substitute. Blue sofa per barclay-house.com. Questions: check Barclay website first, else logical decisions, quality/realism focus. Screenshots: controls minimised/hidden, locked cameras, full load +2s, identical props Morning/Golden.

## What is done
- Continuous floor kitchen+living single slab world UV (seam overlay removed), oak PBR.
- Worktop Ziarat White Marble (Fab free, veined, roughness 0.25-0.35 mean .286, clearcoat .30).
- Blue bouclé sofa teddy PBR sheen.
- 18 Fab free sets downloaded + Poly Haven CC0 sets; applied/rejected logged LICENCES.md + manifests in this folder. Raw Fab zips: ~/workspace/barclay-takeover/fab-raw/ (548M) — NEVER commit raw Fab/Quixel publicly.
- Per-TOD HDRI PMREM + portals, contact-shadow/wall-AO decals, Morning/Golden distinct, no blown windows.
- Kitchen assembly restored (fridge/cooker/hood/washer/wine cooler) — was screenshot loading race, harness needs network quiet 8-10s +2.2s, ≥220 requests for lounge identical props.
- Patch.gg Cycles target: 30 credits spent (425→395), session paused. Blend: barclay-takeover/kirivara-g13/patch-cycles/dl/out/g13-kitchen-living-cycles.blend, AO floor png, contact sheet patch-cycles-contact.jpg. Procedural target only, not exact geometry.

## Remaining (priority)
1. Finish HDRI + AO/contact bake verify (Cycles lightmap still owed; Patch blend available).
2. Locked before/after Kitchen/Lounge Morning+Golden identical props.
3. Critic ≥85/100 zero P0 (last ~56-66 HOLD), Colin visual confirm.
4. Compress textures (desktop ~1.83MB over 1.5MB budget), KTX2, phone/GPU test.
5. Exterior-through-glass inconsistency, rug flat, Golden sofa crush, worktop close-up.
6. Then publish Building+Maps parity, live browser verify both.

## Key files
- Sprint/playbook/licences/manifests/QA: this folder (copies).
- Candidate code: repo/src/three/kirivaraG13.ts, buildLowerGfScene.ts, ThreeLowerGfViewer.tsx
- Textures: repo/public/tex/kirivara/ (floor/plaster/stone/tile/teddy/rug/curtain/wood/metal d/n/r + _m mobile)
- Screenshots: barclay-takeover/kirivara-g13/shots/ (contact-*.jpg latest: contact-locked-before-after, contact-holdfix-proof, contact-bake-before-after, worktop2-acceptance-proof)
- Backup manifest with SHA-256 for 322 files: BACKUP_MANIFEST.json in this folder.
- Full history: ~/MEMORY.md, ~/memory/topics/real-estate-3d.md, workspace/real-estate-3d-pipeline/

## Rules
Engineering playbook contract/preservation/plan-first/verify/ship-small. Critic mandatory HOLD authority. Preserve Walk/collision/joystick/toggles/loading, front stone perfect do not touch, entrance granite. Fab: llms.txt→free only→licence→EULA accepted 2026-12-24→log hash. Patch credits: Colin said use them up for quality.
