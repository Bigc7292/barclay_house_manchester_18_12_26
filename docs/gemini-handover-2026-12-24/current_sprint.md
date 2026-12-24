# Kirivara Sprint 1 — Barclay G.13 kitchen/living materials + lighting
Date: 2026-12-24. Verdict: USEFUL, implement narrowed. One hero area only: G.13 kitchen/living. Candidate screenshots, Colin confirms before live. Critic mandatory, HOLD authority, cannot PASS alone.

## Contract (numbered)
1. Scope: G.13 kitchen/living surfaces only — floor, walls, kitchen units/worktop, splashback, island, sofa/fabric, rug, curtains, glass, metals. No geometry/layout change, no other rooms, no exterior/Maps.
2. Preservation: dollhouse + Walk, collision/door gaps, joystick/toggles, loading priority, fridge/sofa separation, rounded cushions, grounded plants, flush art, mobile DPR caps. Rollback flag `?kirivara=0` (opt-in `?kirivara=1` until Colin confirms).
3. Budgets: +≤1.5MB desktop / +≤0.8MB mobile textures (KTX2), first usable ≤3s desktop/≤5s mobile target, no new draw calls >10%, 60fps desktop / 30fps mid phone in Walk.
4. Sources: Poly Haven CC0 first (commercial, redistribute in GLB, no credit — polyhaven.com/license). ambientCG CC0 backup. Every asset in LICENCES.md + manifest with URL/date/hash.
5. No silent invention: colours/finishes from Colin reference photos / existing palette; conflicts listed, not guessed.

## Materials (Poly Haven CC0 picks — verify exact slug at download, record hash)
- Floor: light oak plank set (albedo/normal/roughness/AO), 2K desktop / 1K mobile, plank width scaled to real ~190mm, repeat no visible tiling at Walk eye height.
- Walls: subtle plaster set, near-white warm; roughness 0.85–0.95, normal strength low (0.15) — kill flat CG white without dirtying.
- Kitchen units: matte painted MDF — procedural colour + fine noise roughness/normal (no photo texture needed); worktop: light stone/marble set, roughness 0.25–0.35 with clearcoat-ish env reflection.
- Splashback: ceramic tile set or procedural tile with grout AO; metal handles/tap: metalness 1.0, roughness 0.25 brushed normal.
- Sofa: bouclé/fabric set (already candidate 2K AI bouclé — replace/validate vs CC0 fabric), sheen in Blender, roughness 0.9; cushions separate fabric, no double-tint.
- Rug: woven fabric normal+roughness, edge bevel/thickness; curtains: fabric + translucency approximation (emissive tint by sun, no SSS cost).
- Glass: physical transmission only hero panes if perf allows, else transparent PBR roughness 0.05, envMapIntensity high, fresnel via standard material — no black glass.

## Blender steps (target look, then bake/export)
1. Import current G.13 geometry/GLB or procedural scene export; lock dimensions, camera presets = live presets (lounge, kitchen, Walk spawn).
2. UV check: floor/walls/worktop texel density ~512px/m desktop; unwrap hero furniture, no stretched exact_box (≤3% distortion).
3. Principled BSDF per material above; bevels 20–45mm upholstery, 6–12mm tops/edges; weighted normals.
4. Lighting target: HDRI (Poly Haven CC0 interior/sky, low strength) + sun through windows single direction + area-light window portals; Cycles render locked cameras = reference target Colin approves.
5. Bake: AO + contact-shadow/lightmap for static shell/furniture (2K atlas desktop, 1K mobile), pack ORM (AO/rough/metal), KTX2 compress, meshopt GLB, mobile variant.
6. Export GLB with KHR_materials clearcoat/sheen only where Three.js supports; validate glTF, size, draw calls.

## Three.js changes (small, flag-gated)
- Shared material library module for G.13 (kill double-tinting: albedo once, colour multiplier white unless tint documented).
- scene.environment from PMREM HDRI (small 512), environmentIntensity per time-of-day; window portal RectAreaLights capped (≤3), night sun=0, practicals warm point lights capped, shadows only key light 2048 desktop/1024 mobile.
- ACES tone mapping, exposure per tod preset; SSAO/bloom existing caps kept, contact shadows from bake not extra passes.
- Texture streaming: core kitchen/living first, decor last (existing priority queue), immutable cache hashed assets.
- No renderer swap this sprint.

## Critic scoring (raise bar, /100, PASS ≥85 and no P0)
Material fidelity 25 (PBR maps present, scale correct, no tiling/stretch/double-tint), Lighting bounce 25 (soft window light, contact shadows, no blown windows/black corners, night believable), Edge quality 15 (bevels, no razor CG edges/floating/intersecting), Reference match 20 (vs Colin photos + Cycles target, same camera/tod), Performance/mobile 15 (budgets above, phone screenshot).
P0 instant HOLD: floating/intersecting hero item, blurry hero texture, blown window, broken Walk/collision/toggle, licence undocumented, Colin not confirmed.

## Verification
Locked screenshots: lounge/kitchen/Walk spawn × Morning/Noon/Golden/Night, desktop + phone size, before/after contact sheet. Tests/build, asset guard 0 failures, timings cold/warm. Show Colin; only on his confirm expand to other rooms / push live (one batched approval, explained plainly first), then live browser verify stable URL.

## Feasibility / licence risks
- Tripo3D: GO later for hero props only, PAID plan only — free outputs public/non-commercial/conflicting terms, Tripo retains rights; paid = commercial rights, private. Input image rights still Colin's problem; generated topology/UVs need Blender cleanup, scale/collision refit. No free-plan asset ships.
- Megascans/Fab: GO selective — free since Nov 2026 under Fab Standard License, any engine, commercial, ship inside project; NOT raw redistribution/public repo, re-claim old Bridge assets on Fab. Keep raw files out of public repos; record claim date. Poly Haven CC0 still safer default for SaaS templates.
- WebGPU/TSL: DEFER — feasible (WebGPURenderer auto WebGL2 fallback, TSL one codebase) but ShaderMaterial/onBeforeCompile/EffectComposer break, async init, Safari/Firefox coverage gaps. Spike isolated route after materials sprint; do not destabilise nav/mobile for it.
- Ashwood: same material library + critic after G.13 proven; vegetation/terrace hero second.

## Sprint order
0 Reference pack + Cycles target (Colin check) → 1 CC0 material library + floor/walls/kitchen → 2 lighting/HDRI/portals/bake → 3 fabric/rug/curtain/glass → 4 critic + phone + Colin confirm → 5 live push + verify. Ship small each step, rollback flag throughout.

## Fab.com Agent Access
Read https://www.fab.com/llms.txt first. Base https://www.fab.com endpoints /p/agents/ Accept application/json. Free only, show licence + human approval before download, never purchase, never commit raw Fab/Quixel public, record LICENCES.md manifest URL/date/hash/licence, respect rate limits. Search oak/plaster/marble/boucle/rug/ceramic/brushed/curtain, prefer Quixel, PBR sets. Tools blender/megascans/material/gltf/pipeline.

## Acceptance Criteria
Floor continuity binary pass/fail kitchen+living same material UV plank no seam. Lighting Morning+Golden no blown windows/washed, contact shadows visible, lower HDRI first. Only then locked before/after.

## Kirivara Sprint Playbook Updated
Orchestrator, scope G13 kitchen+living, HOLD candidate, Colin confirm live. Hero order floor/worktop/sofa/walls. No full after until library/HDRI/AO bake verified. Material ball/swatch before full scene. Status format every turn. Locked cameras load+2s before/after identical.

## Active state Colin 2026-12-24 11:20
Floor In progress, Worktop In progress, Sofa Conditional Pass, Lighting In progress, Bake Incomplete, Overall HOLD. P0 fridge restore, floor continuity, worktop proof locked load+2s.

## Gate sync 2026-12-24 11:59
Skills pillars Kirivara/engineering/critic/Fab-PolyHaven/Patch/browser/GitHub-Vercel/Live Agent Visual. Status conditional heroes, lighting in progress, bake incomplete, HOLD.

## Kirivara Sprint 1 Playbook Gate Sync
Active skills: Kirivara Sprint Playbook; Engineering Playbook; Critic/QA; Fab/Poly Haven PBR; Patch Cycles; Browser/Live Verify; GitHub/Vercel Publish Parity; Live Agent Visual.
Floor Conditional Pass; Worktop Conditional Pass; Sofa Conditional Pass; Lighting In progress; Bake Incomplete; Overall HOLD.
Next HDRI+AO bake canonical G13, load+2s, 4 locked before/after identical props.
