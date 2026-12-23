# Muse takeover integration — 2026-12-24

Base main c9233b6 (speed, live browser PASS warm ~2s). Rollback: c9233b6, or per-feature flags below.
Integrated isolated candidates (all based 6cf1efc), conflicts resolved locally:
- Front oriel 0d44c811: three centre-face glazing columns per F1/F2 oriel, photo evidence in docs/qa/front-oriel-centre-mullion-2026-12-24.md. Promoted DEFAULT; rollback ?frontOrielCentreReview=0 (two columns), ?frontTwinOrielReview=0 (no twin oriels). Crown/cornice remains simplified source geometry — no unsupported geometry added; glass tone difference upper/lower is existing material/reflection, unchanged. Stone/shade/granite/west untouched.
- Fridge/sofa 4d97beb3: fridge [3.27,0,1.10], sofa z -0.08; clearances in docs/review/TWOBED-CLEARANCE-2026-12-24.md.
- Cushions/plants 210ef0c9: rounded cushions, grounded plant fallbacks, legacy duplicate hiding; docs/reviews/TWOBED_SOFT_FURNISHINGS_2026-12-24.md.
- Joystick 479eb608: first-contact pointer owner promoted DEFAULT in two-bed + G.13; rollback ?walkPointerOwner=0.
Verification local: full test suite 145/145 pass, tsc --noEmit clean, vite build pass (prepare-map step needs local assets-handoff textures, not run here; Vercel build unchanged).
Next: Muse live browser verify exact stable URLs Front + two-bed rooms; Colin physical phone pinch final.
