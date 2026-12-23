# Stone shade release gate — 2026-12-23

Colin reviewed actual before/after front, west corner and night renders, then explicitly requested the documented change on the live URL at 20:38 UAE. Scope: standalone Building shade correction only; no other pending features, native Maps, interior G.13 or Walk changes.

## Exact checkpoints
- Previous production main: `061efe968eeaa19a2c1dcc150b13d1b813d98e83`
- Verified previous production Vercel deployment: `dpl_FD3qyoyJdJZhF1DNNxdA31xBs3tz`, READY and serving public alias before release.
- Candidate runtime: `85ef221c08dd4eaa6a16a7f621532b978a0274e3`
- Candidate source and QA history checkpoint: `b3be11c2b84e52819b9b4607fb10a9a2de6ae0ab`, private review branch. First failed calibration intentionally retained in history; no deletion/force.
- Revert immediate standalone shade using `?space=building&shadeReview=0`; durable previous deployment rollback plus non-destructive reviewed Git revert if necessary.

## Independent actual QA — scoped GO
16 matched actual Iris Xe desktop 1360×850 and mobile-emulated 390×844 renders, Front and Overview, Noon and Night. Zero page/HTTP errors; standalone one canvas; no Google/native calls. All 11 protected asset locks exact. Upper front and west wall/window patches pixel-exact. Front ground Noon RGB167/162/146 → 140/135/119 versus upper139/133/121 unchanged; Night131/130/121 →101/100/92 versus upper90/87.5/82. Relative texture contrast preserved .08033→.07463 Noon and .11764→.11128 Night. West lower Noon164/158/142→146/140/124; Night71/71/68 unchanged; local gradient21.69→21.67. Mortar and surface weathering visibly retained. The two materials remain physically distinct, not flattened. No claim of all-pixel identity: six of eight paired views zero outside projected target plus 2px, desktop Overview 13/14 edge pixels reproduced as same-arm cross-run drift in both baseline and candidate. Prior mobile 84-pixel exception not reproduced. Strict global raster identity HOLD; source and visible protection GO. Physical phone cellular/native Maps excluded. Independent locally preserved evidence manifest SHA256 da0978251592294ad62b64b6bcc3141b9053023df5c6fd097ccabb642ca89ca7.

## Release
Fast-forward only from exact verified previous main after owner authorization; Vercel production status and hosted standalone appearance to be checked before declaring live. No other release or scope expansion. If regression, preserve records and restore known-good deployment; no history rewrite.
