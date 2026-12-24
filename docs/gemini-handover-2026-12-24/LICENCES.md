# Asset licences (interior/exterior furnishings)
Source of truth per item: `attribution` in src/data/furnishingManifest.ts.
- Poly Haven models/textures: CC0 (https://polyhaven.com/license) — no attribution required, credited anyway.
- Vinish models: CC BY 4.0 — attribution required; keep Vinish credit in app Sources panel + this file.
- Procedural in-app items: project-owned.
- 3DAssets items (soundbar, dishwasher, hob, LED strips): licence NOT yet documented — HOLD: prove licence or replace before commercial client use.
- /tex/* (teddy/oak/whitworth), env.hdr, plan images (apt02_fp.png, assets/aistudio/*): provenance NOT yet documented — HOLD as above; plan PDF is architect drawing, internal/demo use only until rights confirmed.
Manifest with bytes+sha256: docs/qa/interior-asset-manifest.json. Guard: scripts/check-assets.mjs.
- Kirivara Sprint 1 (2026-12-24, ?kirivara=1 candidate only): no new external assets downloaded. Bouclé set /tex/ultra/boucle_{d_2k,n_2k,r_1k}.jpg is project AI-generated texture (diffuse generated 2026-12-24, normal/roughness derived in-project), sha256 d=15147a6cdb42b773f444c5a633d594fb93efd5e794a1dd2b16e49984024eefc3 n=7eba50238210575930b7e4fc241d8d39ae41d96cc39f6412c0daa9f7b20edcb9 r=595d9f75950e3201ba8911b257cd7ecf15d0809aa64671d676fccf2f9092a3f3; desktop candidate only (+1.18MB), mobile loads none. Donor sofa/furniture Poly Haven CC0 per manifest. No Quixel/Megascans raw files used or committed. Existing /tex teddy/oak provenance HOLD above still applies to base scene.

- Kirivara Sprint 1 CC0 import (2026-12-24, ?kirivara=1 candidate only, Colin confirms before live):
  Poly Haven CC0 (https://polyhaven.com/license — commercial use + redistribution allowed, no credit required; credited anyway).
  Sets in /tex/kirivara/ (diffuse/normal/roughness, desktop + _m mobile, resized/re-encoded JPG from 2k sources, curtain from 1k):
  floor=laminate_floor_02 (Dario Barresi/Charlotte Baglioni), plaster=beige_wall_001 (Dimitrios Savva/Rico Cilliers),
  stone=marble_01 (Rob Tuytel), tile=floor_tiles_04 (Rob Tuytel), teddy=curly_teddy_natural (colormass/Rico Cilliers),
  rug=hessian_380 (colormass/Rico Cilliers), curtain=rough_linen (colormass/Rico Cilliers), wood=kitchen_wood (Rob Tuytel).
  Documented derivations: stone = single-tile crop + mirror-tile (grout removed for worktop);
  plaster diffuse lifted to near-white warm; rug diffuse lifted to warm palette; curtain diffuse graded blue->warm ivory.
  Exact source URLs, source+shipped sha256, sizes, dimensions: docs/qa/kirivara-materials-manifest.json.
  Shipped totals: desktop 1.23MiB, mobile 0.23MiB (budgets +1.5/+0.8MB). KTX2 conversion still owed (JPG interim).
  No Quixel/Megascans or Tripo assets used. AI boucle /tex/ultra/* no longer loaded by Kirivara candidate.

- Fab/Quixel Megascans (2026-12-24, Colin accepted Fab EULA exact wording; Fab Standard Personal+Professional free; raw zips kept OUTSIDE repo in workspace/barclay-takeover/fab-raw/, never commit raw to public branches):
  floor Wooden Planks https://www.fab.com/listings/bfb804ec-90db-4cee-90fb-c4d9f05e82ae wooden_planks_ub1obimfw_2k.zip sha256 05a349ff740032b2c603026b9731a890995228884ca0955e433ecd73323e8b66 — REJECTED candidate: grey-brown, not light oak.
  walls Plaster Wall https://www.fab.com/listings/e4513a33-b69e-442e-b3c6-355e1e937ee1 plaster_wall_th0mecug_2k.zip sha256 47c8ff39bd6127c5a55bbb20f56e2515c93d3dc6cc4c1b0fcc2511d3e184fd37 — REJECTED: grey/dirty vs near-white warm.
  worktop Tavera Marble https://www.fab.com/listings/5d3d1d4a-2dfa-4635-8ddb-3322157ea628 tavera_marble_tfyoeeec_2k.zip sha256 a8d7a416b75fd13c48a2f846a074d5b79b0d7a05d83bc889ab336b7be07f6be6 — APPLIED derived resized stone_{d,n,r}[_m].jpg in ?kirivara=1 candidate.
  fabric Cotton Plain Weave White https://www.fab.com/listings/5b36dee7-0dfc-4d85-929f-85e07554b807 fabric_clothes_cotton_plain_weave_white_xfeced0qx_2k.zip sha256 9b98e252a01662edf2b42ac156bcdb23866af9230b696e1c0d1169f07ac03f52 — APPLIED derived resized curtain_{d,n,r}[_m].jpg candidate; not boucle, sofa keeps CC0 teddy.
  rug Carpet https://www.fab.com/listings/e3993f6a-da31-45ed-b303-9a2fc13acd72 carpet_pgpidtp0_2k.zip sha256 b9346c6d8b755835dead11855c90c48b2b369ccca902ec178a5d1a382698453f — REJECTED: green.
  splashback Tiles https://www.fab.com/listings/1470c78a-99bf-496b-86a9-ce1d57930542 tiles_pgpi2ep0_2k.zip sha256 b3088781e0749a58babe63195227789d87fd44945e9d2e74b2d7bb15e1b3b93b — REJECTED: patterned multicolour.
  metals Brushed Metal https://www.fab.com/listings/62c9df06-d6eb-4595-87b4-a0f7e50da93b brushed_metal_shlacdjc_1k_ue_low.zip sha256 274fbc9b2d77dad405db52a283e97f265592f40eab20166669df64278255b056 — downloaded, not applied (gltf MR only, no texture-set).
- Fab expand (2026-12-24, EULA accepted Colin, free Personal+Professional, raw outside repo fab-raw/expand/, manifest docs/qa/kirivara-fab-expand-manifest.json):
  APPLIED floor Clean Wood Planks 4ba98236-2af8-4fc2-854f-eaa7218067de mean 209,190,161; plaster Drywall Plaster ae4e496b-fd5a-4a3f-aaf7-6002839b927c 184,171,152; tile Clean White Tiles dcacef7c-432d-4a4b-b7ef-a1b027dda100 212,205,197; rug Jute Plain Weave 60b9ca37-09eb-4393-b90e-f1d9c474f8b9 209,190,150; wood Light Wood Board 2b1576ca-ac59-4683-906a-cef714f910ee; metal Brushed Aluminum f3d67c52-1e4c-4fa8-bba5-0df40882e92b MR roughness derived.
  DOWNLOADED/REJECTED colour: Wood Planks alt grey, Fresh/Wall plaster grey, Plush/Carpet Tiles dark, OffWhite tile yellow-brown, Furniture Fabric blue/grey, Wool Brown dark, Ziarat/Beige marble (Tavera kept). No true boucle on Fab (search empty) — CC0 teddy kept. Hashes in expand manifest.
- Worktop rework (2026-12-24, ?kirivara=1 candidate only): stone_{d,n,r}[_m].jpg REPLACED Tavera (flat, diffuse std 4.2, critic Fail) with derived Ziarat White Marble https://www.fab.com/listings/3a50ef74-5bf8-442a-ad74-37e31c53683c ziarat_white_marble_tgzkdehv_2k.zip sha256 dcfdf1c8b33c724f195a437e8b784cb00ee3e2fe6b8e0e8e7d11e1d57664f374 (Fab Standard Personal+Professional free, EULA accepted Colin 2026-12-24, raw outside repo fab-raw/expand/). Derivations: diffuse gamma-lifted to pale warm quartz (mean 176/173/162), veins deepened (lum std 11.5, p2 144); normal derived in-project from vein height (source normal flat); roughness derived vein-correlated into 0.25-0.35 band (mean 0.286). Shipped sha256 stone_d 46640c0b13a4ac43f18bcf7b13ec0351cdfa3c34db818c6fd439693779edc7a6, stone_n 489c42f0f0c61f205ed2382bd39328e9b6ad2c306f0f090c1cb8d4f492be07a9, stone_r f47c603b0e360e4743e69efa105ad7566c3a1ba09b3398a9e844df89b1d39647 (+_m mobile). Previous Tavera stone set backed up outside repo fab-raw/pre-ziarat-backup/.
