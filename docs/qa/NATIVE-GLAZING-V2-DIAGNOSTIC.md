# Native v2 glazing lane: offline visual hypothesis, runtime HOLD

Source exact base 84e62e7. Local rendering evidence from prior read-only audit: native old glass banks look darker and overly amber than canonical static daylight; Colin values the current Night stone appearance and warm interior glow. This is a five-primitive daylight parity diagnostic only, NOT an installed glazing-color claim.

## Source register, phase and scope
Opened the windows specialist pack and checked source PDF hashes before work. Relevant pages:
- Window Schedule PD Rev D, 8469484e24b9f203dfe8a4c73e75c8786401042816ccbbfe30b1edecc6f79b3e (2018 existing window survey / proposed aluminium replacement; approval July 2019).
- 12982-D38 Rev B, 6eee538a14af34eccba469f8c3c4642626efa643aa0ddac9e91f7f21bf6b9466 (multi-sash front rectangular with top grille and lower opening vents; proposal 2020).
- 12982-D40 Rev B, 7bbe99028685ab999dc0cd72b1c4069b732c8fb66b8da86b42608db5f7ca3841 (arched replacement profile, top grille, proposal 2020).
- 12982-63 Rev J, 8c4aa42454a5191705cedd3c1cb0f695bd6b0a590ed72921efda9b738261a138 (proposed front).
- 2018 condition survey acabf753ba061da6920da9797bf49698670aa42e0eeb46494e6e52c88a9e4ddd, page 2: old CW20 steel single-glazed windows in poor condition, no basis for copying defects into finished model.
- 2025 MS-D 96b557c63ede4f9035f0ba38c0e27b5fb3abcdd2762f56b89bbdd69e98c6a644, numbered page 3: AluFold proposed aluminium RAL7016 with ventilation grilles to match recently fitted aluminium windows, plus photo of existing dark frames and variable neutral/green-grey reflected glazing. This is frame finish, NOT an optical glass tint/emissive spec. Approved materials condition 5a, not missing 2026 condition 2 B.
- User-supplied arch_front_close_up and mainentrance show similarly cool/neutral reflective panes; no basis for uniform amber daylight window emission.

## Exact five-only native adapter
Canonical packed 506ae9fc193d41ab931308013da118b4b33d45f4fdb7a509c08d8f783c71dece, native packed 14d9dde36f0815a13ab9ef4ae02cc51bcc958b178c6322079234d3157e29354a. Native existing mat9 Glass_dark is exact canonical nonemissive material, same texture9, sampler and original embedded image bytes. Nodes 7/11/14/18/23 (Window_01–05_glass; 1548 triangles total) currently use materials 34/35/33/34/35 with fixed dark base factor [.39,.41,.43] and amber emission [.4424,.2655,.1327], [1,.6,.3], [.0333,.02,.01]. Day-only diagnostic assigns only those five primitive refs to mat9. New arch, rear, side glazing, all frames, materials AB reliefs, projected weather and extant material definitions unchanged. Unique target attribute/index view payload 288,288 bytes. Entire BIN e12b4f75ce7075dca41dc05eceaec325c4adf0b5daf590456da238de490c85cb identical; reverse patch tests ensure no unrelated JSON bytes changed. Original GLB, UV0/normals/roughness/AO not touched.

Output 22,419,140B SHA 14ed5011e3c10f78c8d7786584be79ea195f4bc4e6ed774d3c066e2fe464dc5f. See native-day-glass-v2-proof.json. Not committed as binary/public asset; deterministic script writes only to new separate output path.

## Runtime gate: HOLD
Installed @types/google.maps 3.67.1 declaration hash 285b3e1a98d72b475b2ecbaeff13415d3f7f4d21da0f8841e63a979fffebe984. Local Model3DElement exposes only altitudeMode, orientation, position, scale and src setters; no material/emissive or per-mesh API, dedicated event interface empty. NativeBuilding chooses URL from search on attach, does not accept lighting state. Google parent CSS filter changes appearance of whole map, not glTF material. No guarantee full model replacement avoids city reload, redraw gaps, transfer or stale readiness. Blindly changing default to nonemissive would remove intentional legacy Night glow; no default or runtime changes.

Uncached identity payload of both full variants 44,838,284 B (~42.76 MiB), separate 192KiB preflights possible. Single old asset 22,419,144 B, day 22,419,140 B; locally measured illustrative gzip6 14,900,553/14,900,554 B. Full second asset transfer is not justified for only five references; cache hit/decode behavior unverified. Current URL-specific readiness gate rejects stale old model, range-only, pre-install timings and steady-before-transfer. Even correct full transfer + later map steady is not a dedicated model-render confirmation. A future split model with glass-only overlays might reduce full re-download but requires actual Maps multi-model visibility, placement, stitching, caching and reliable per-asset readiness approval; do not implement by assumption.

Offline tests: 4/4 deterministic proof/mutation/pin tests; 4/4 installed SDK declaration and synthetic readiness/transfer tests. All source locks unchanged. No visual A/B claim, no browser or Google requests, no push/deploy.
