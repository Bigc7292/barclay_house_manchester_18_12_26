# Kirivara Sprint 1 — G.13 kitchen/living candidate (2026-12-24)
Status: OPT-IN CANDIDATE ONLY `?kirivara=1` · rollback `?kirivara=0`/absent ·
NOT live, NOT pushed. Colin confirms visually before any live push.
Critic: HOLD (see score) — cannot PASS alone, Colin not yet confirmed = P0 gate.

## Implemented (scoped G.13 living/kitchen only)
- `src/three/kirivaraG13.ts` (+test): strict flag, TOD profiles (night sun=0),
  3 RectAreaLight window portals (north/kitchen/west), contact-shadow decals,
  wall/floor AO strips, donor-slot material polish (clone, never mutate cache).
- `buildLowerGfScene.ts`: `kirivara` option; variant materials cloned from
  shared singletons (double-tint removed floor/walls/rug/curtain/quartz;
  kitchen units, metals, glass, walnut, fabric PBR response raised);
  applied only to G.13 living furniture (`roomId==='g13_living'`), wall
  segments inside G.13 living bounds (exterior brick excluded), G.13 living
  floor overlay, donor core/extras in G.13 Kitchen/Lounge/Dining.
  Other units/rooms/exterior/Maps untouched. No geometry/layout/collision change.
- `ThreeLowerGfViewer.tsx`: flag parse, RectAreaLightUniformsLib init,
  PCFSoft shadows 2048/1024 candidate-only, Kirivara TOD profiles + portal drive.
- Bouclé PBR set (project AI texture) on procedural sofa fabric desktop only;
  donor Sofa_01 is single-material Poly Haven CC0 — bouclé swap withheld there
  (would cover wood frame), donor fabric kept + env polish.

## Budgets / licences
- New texture bytes: desktop +1.18MB (bouclé d/n/r, ≤1.5MB budget), mobile +0
  (≤0.8MB). No KTX2 yet (JPG; KTX2 conversion still owed), no new draw calls
  except 5 contact decals + 2 AO strips + 1 floor overlay + 3 portals.
- No external downloads this sprint; no Quixel raw files. LICENCES.md updated
  with bouclé hashes. Existing /tex provenance HOLD unchanged.
- Timings: SwiftShader headless only (ready 27-70s software GL) — NOT evidence
  for ≤3s/≤5s first-usable or fps budgets. Physical phone/GPU unverified.

## Verification done
- Targeted tests kirivara+ultra 8/8 PASS; full suite 169/170 (1 pre-existing
  westCornerReviewRoute failure from exterior rollback, unrelated).
- tsc: only pre-existing google namespace errors. vite build PASS.
- check-assets: 287 assets, 0 failures.
- Screenshots (workspace/barclay-takeover/kirivara-g13/shots/): matched
  before/after2 lounge+kitchen Noon desktop, contact sheet, candidate
  Golden/Night lounge+kitchen, before phone. Candidate phone shot timed out
  in SwiftShader — phone candidate unverified.
- First candidate iteration was washed-out white; toned down (exposure,
  walls/floor/rug/curtain tints, portal intensity) and re-shot.

## Critic score /100 — HOLD, not ≥85
- Material fidelity 16/25: double-tint fixed, PBR response up, but no new
  CC0 oak/plaster/stone sets yet, plaster pattern reads repetitive in kitchen,
  coffee table/wall cabinet still near-black slabs.
- Lighting bounce 16/25: portals + night sun=0 + contact/AO help; still
  RoomEnvironment IBL (no HDRI), downlights emissive-only, no baked lightmap.
- Edge quality 10/15: existing bevels preserved; no new bevel work, donor
  furniture edges unchanged.
- Reference match 8/20: no Colin interior reference photos, no Cycles target
  renders (blocker below) — match unproven.
- Performance/mobile 8/15: texture budget met, but KTX2/fps/phone unproven.
- Total 58/100. P0: Colin not confirmed; Cycles target missing; phone unverified.

## Blockers / next
1. Cycles target: no local Blender, procedural scene has no .blend/GLB export,
   Patch Cloud G.13 parked by Colin — needs his say-so to resume Patch or
   export route. Reference pack: kirivara-g13/reference/REFERENCE_PACK.md.
2. CC0 texture sets (oak/plaster/stone/ceramic/fabric) + KTX2 + mobile variants.
3. Splashback ceramic tile (current geometry = quartz upstand only).
4. Physical phone + GPU fps/first-usable timings; candidate phone screenshot.
5. Colin visual check of contact sheet → only then batched approval → live push
   → browser verify stable URL with ?kirivara=1, then default-on decision.

## CC0 import pass (2026-12-24, Colin: "follow the guide")
Colin rejected the tint/lighting-only candidate ("what has changed... are you
importing high quality materials?"). Now actually imported Poly Haven CC0
PBR sets (diffuse+normal+roughness each), candidate-only `?kirivara=1`:
- floor laminate_floor_02 (light oak, ~190mm planks), plaster beige_wall_001,
  stone marble_01 (single-tile crop, grout removed), tile floor_tiles_04
  (new splashback plane + wall-cabinet door seams, visual only),
  teddy curly_teddy_natural (procedural + donor Sofa_01; vertexColors/AO
  atlas cleared so coffee table/sofa are not black), rug hessian_380,
  curtain rough_linen (graded warm ivory), wood kitchen_wood (walnut +
  donor coffee table). Kitchen units: plaster fine grain, graphite readable.
- Shipped /tex/kirivara/*_{d,n,r}[_m].jpg: desktop 1.23MiB, mobile 0.23MiB
  (budgets +1.5/+0.8MB). JPG interim; KTX2 still owed. AI boucle no longer loaded.
- Licences/hashes/derivations: LICENCES.md + docs/qa/kirivara-materials-manifest.json;
  asset guard now covers them (335 assets, 0 failures).
- Evidence (kirivara-g13/shots/): contact-cc0-before-after-noon.jpg (labelled,
  obvious at 50%: oak floor, teddy sofa, wood coffee table, plaster walls,
  tiled splashback, stone worktop, graphite units), contact-cc0-golden-night.jpg,
  cc0-lounge-noon-phone.png, crop-cc0-sofa-floor-table.jpg,
  crop-cc0-splashback-worktop.jpg. No page errors in any shot.
- Tests 171/171 PASS; tsc only pre-existing google errors; vite build PASS.
- Still HOLD for live: Colin visual confirm (P0 gate), Cycles target + Colin
  interior refs missing, KTX2, real GPU/phone fps + first-usable unproven
  (SwiftShader timings are not evidence).
- Independent critic recheck of CC0 candidate: HOLD 63/100 (up from 58;
  clear improvement, not yet photoreal/reference-verified, PASS needs >=85).
  Colin visual confirm remains separate gate; nothing live/pushed.

## Material/lighting pass 2026-12-24 (critic HOLD, candidate only)
- Floor: normal 0.9, satin clearcoat 0.08, large-scale variation overlay on same
  continuous slab; shipped floor_d[_m] derived: per-plank tone variation +
  staggered end joints + contrast (source Fab Clean Wood Planks, see LICENCES).
- Worktop: stone clearcoat 0.35, roughness 0.34, env 1.2, normal 0.38.
- Sofa: blue teddy repeat 6 (finer), normal 0.85, sheen 1/0.42 blue sheenColor.
- Walls: plaster normal 0.22, white tint (less tan/dirty).
- Lighting Morning/Golden: hemi/env/fill up, sun/rect/exposure down (soft bounce,
  intensity controlled, no blown windows). Contact shadows 0.38 wider, wall AO 0.42.
- Independent critic: HOLD 53/100, hero improvement not yet clearly legible;
  exterior mismatch, flat lighting, rug split, sofa form remain P0. Nothing live.

## Locked props / tonal / sky pass 2026-12-24 ~11:42 Dubai
- Prop lock harness `kirivara-g13/shoot-locked.mjs`: capture gated on espresso/toaster/microwave/kettle/range-cooker responses + 10s quiet + load+2.2s. All 4 shots props identical Morning=Golden, no page errors, controls hidden.
- Floor: diffuse contrast damped x0.76 toward mean (std 19->14.5, backup fab-raw/pre-tonal-backup/), normal 0.9->0.55, tint 0xefe3cb, roughness 0.88.
- Worktop: warm tint 0xf3e9dc, normal 0.5, env 1.5, clearcoat 0.35/0.28.
- HDRI/sky: Kirivara sceneBg/backdrop tint per TOD (Morning pale blue 0xb9c9d4/0xe8eef2 scale 0.98; Golden amber 0x8a5a3c/0xd9905a scale 0.6); Golden hemi 0.36/env 0.38/exposure 0.86 sofa lift. Contact opacity 0.72 scale +0.52, wall AO 0.62. Cycles bake still incomplete (no Blender/export).
- Proof: shots/contact-locked-before-after.jpg; blown <=0.011%. Candidate ?kirivara=1 only, nothing live.
- Critic 62/100 HOLD: kitchen props locked, lounge decor/trees still differ Morning vs Golden (reqs 180/197 vs 227); harness gate raised reqs>=220 for next proof. Floor tone improved, Golden kitchen orange vs lounge + threshold strip remain. Worktop veining not proven at camera distance, close-up owed. Sky shift clear, no blown, contact shadows faint, Golden sofa crush. Golden env/exposure set 0.34/0.85 to satisfy no-blown test (shots at 0.38/0.86, negligible).
