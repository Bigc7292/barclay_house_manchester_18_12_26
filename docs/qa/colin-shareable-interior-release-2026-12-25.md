# Colin-approved shareable interior release (25 December 2026)

- Restore the reviewed interior from the verified production exterior baseline e727dfc; retain the exact previous main 5086516 and its experimental Kirivara implementation on the existing backup branch. No force push.
- Keep the existing Poly Haven CC0 Sofa_01 geometry in G13; clone only its local material, tint neutral fabric blue in the shader while preserving dark wood, texture, UV, normals, roughness, transform and collision. The previous alternate modern sofa still has its explicit review flags.
- By default enable the previously reviewed G13 coffee/media/bed style and soft extras, independent wardrobe leaves in bedroom 1, independent fridge/freezer, shower, seating, local-file TV audio, grounding, dock and retractable HUD. G12 bedroom passage clearance only in the two diagnosed zones. No other unit furnishing modifications or exterior asset changes.
- No bundled music. TV local playback requires a visitor-selected authorized file.
- `?interiorRelease=0` disables the new default flags; each previously explicit review flag may still be opted in separately. Full rollback: previous production e727dfc, backup main 5086516, prior integrated 7969ff1, G12 review c15198f.
- 91 focused automated tests and ambient type check passed. Browser timing and the full G12/wardrobe/fridge walkthrough remain incompletely verified. Proposed furniture is illustrative and not surveyed as-built.
