# Strict photorealism and launch acceptance — v2
     
Owner instruction, 25 Dec 2026 21:00 GST: realism checks must be "VERY VERY PICKY AND HIGHEST STANDARDS". Source pipeline and previous v1 QA remain recoverable from commit `3031ddf55684287c1adcc6d88f1de1b8cd65fa92`. This supplement raises the bar; it is not a public runtime change or proof any model currently passes.

## Requirements to say YES

The original fail-closed material rights, exact geometry, license, metrics, native runtime, owner approval, rollback and evidence digest gate remains mandatory. All of these additional criteria must pass independently:

1. **Two independent reviewers**, both separate from the author, independently scoring the same exact candidate with raw evidence. Each score must be **at least 95/100**, with each individual category at least 90% of its available points. Existing weighted rubric: materials 25, lighting 25, geometry 15, reference fidelity 20, browser performance 15. Do not average away a weak reviewer or category. Missing practical evidence means HOLD, never invent scores.
2. **No critical or major visual or interaction defect** and no substitute placeholder. Examples of immediate rejection: blocky sofas, compressed/tiny adult seats, rigid-looking pillows/duvets, dirt-like mottling on clean paint (except genuine source-required weathering), incorrect window/door shape, ghost or unsupported furniture, clipped geometry, floating objects, UV/normal seams, visibly repeating patterns, flat or overly glossy incorrect PBR, dark unusable corridor, unrealistic highlights, fake contact shadows, warped/reflected duplicate parts, source disagreement or copy-pasted layout. An attractive hero render cannot mask these.
3. Actual raw **matched reference renders** from fixed camera, comparable exposure/white balance/light state, and original baseline. Review overview + safe eye-level angle for every supported room/zone, plus close-up crops of key joinery, wood/floor, plaster, cloth/sofa, bedding/pillows, glazing/reflections, fixtures and contact shadows as applicable. Use actual raw rendered geometry, not image generation or retouched screenshots as evidence. Retain exact candidate SHA, camera and settings hash. A marketing category photograph is a category style reference, not evidence the exact apartment was surveyed; clearly label illustrative/conditional geometry. Document unresolved source dimensions and rights.
4. **Real browser/native QA**: robot enters each space using ordinary walking controls with unchanged collision rules, approaches furniture/appliances/wardrobe, returns to entry, tests all supported interactive actions and state restore (seat/stand, TV audio with user gesture, lights, curtains, cupboard, fridge/freezer, shower and doors as applicable). A static path, analytic CPU graph, successful shell GLB validation or screenshot alone is not actual native proof. Physical impossibility or ambiguous source leaf means HOLD, not widen or reduce safety radius. Keep the previous model and never overwrite source.
5. **Actual platform quality**: visual parity desktop/laptop/mobile, retractable controls, scene-ready first meaningful frame, interaction latency, frame stability, network and decoded asset budgets against prior proven baseline. Physical-device and CPU SwiftShader timings are distinct. No speed improvement by degrading quality or removing features.
6. **Owner scoped approval and recovery gate**: show representative complete evidence only after internal QA; the owner must approve the exact requested scope. E.g. approving clean plaster is not approval of the entire apartment or public release. Each candidate must be immutable, prior asset and source retained; exact Git branch/commit, private recovery archive hash, tested reverse switch or previous deployment, and release verification required. No automatic publication from scores.

## Decision and output

- `HOLD`: any missing evidence, low score, major/critical issue, native failure, material licensing uncertainty, unsupported source interpretation or regression.
- `ELIGIBLE FOR OWNER REVIEW`: every machine and independent reviewer gate satisfied; actual scope and exceptions clearly disclosed. Not yet publication approval.
- `OWNER APPROVED SCOPE`: only the exact approved aspect or full candidate; release still requires performance/native/rights and tested rollback evidence.

Report each serious finding with room/fixture, source/reference, image or trace digest, severity, cause or unresolved uncertainty, and precise reversible correction. A model can progress privately without being scored or certified. Keep v1 procedure and all existing release assets untouched.

## Source-specific material policy

Colin approved the actual clean painted plaster method from Bronze1 previously. Repeat the method only where the source calls for clean interior paint: licensed subtle material-scale microtexture, controlled low-frequency diffuse, correct roughness/normal, reference-specific color and lighting; no blanket same parameters across all units and no removal of genuine historic weathering. Keep PBR and textile realism matched to references.
