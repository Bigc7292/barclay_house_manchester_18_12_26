# Current LowerGF native appliance and ordinary seating acceptance / guidance review

Exact tested public-source main **8ee2878272a344731ab68494923a1047ccb7006f**, no new layout or renderer edits in actual tests. Private QA-only observer branch `review/lgf-remaining-current-actual-private-2026-12-25` commits d8551e013bd76f8336383505992ac23bc9dbb9a5 and 176104f794f4c54976d733fd80b4a38378d4015c (hash-pinned viewer b19d5808...). Same actual Chrome 1280x720, trusted unit overview, Walk, W, pointer, E and ordinary Sit/Stand button. No Jump, no audio, no teleport, no global radius changes. Exact raw source and all captured screenshot/pose witnesses remain private. Four bounded runs, all browser/server closed; GPU released. No reported errors.

## Native G13 refrigerator/freezer actual PASS

Previously close appliance stance correctly refused motion. Source reconstruction of full 75° sweep center G13[-5.082942,.250991], hx.406649,hz.325301 means former stance was inside .36 reserve. Candidate physically reached [-5.1,1.2] at67.234s; actual eye[-5.04075868709029,.85,1.24708142336141], outside fully reserved sweep. Native E fridge -75°69.124s, closed0°71.006s; freezer -75°73.041s, closed0°75.255s. Actual screenshots show door bins/cabinet interior. Native safety unchanged, no guard bypass; no extra media. Living→entry true104.532s after later seat attempts. Existing G12 fridge/freezer independently passed earlier release; no changes needed to appliance behavior.

## Ordinary seat from central/blocked approaches HOLD (expected correct safety)

G13 both near cushion approaches reached but actual native refusal at87.969/93.857s. World positions [-8.170565,.85,-.865741] and [-8.789686,.85,-1.046936], strict target valid; exact 460 contact /461 standing collision descriptors captured each. Source replay isolates Coffee_Oak_ThinTop/long rail both sides, right side also exact leg/end rail; actual camera approach near table insufficient safe space. G12 both near cushion approaches reached, refused at44.020/47.107s; stable stand poses [2.927790,.85,-.215077],[2.821024,.85,-1.155131], direct CoffeeTable_01 both, right side also bowl/candles and Dining_Chair_3. No Jump, stuck button or invalid route claim. G12 true entry return57.527s. Ordinary access from arbitrary blocked start remains limited by real geometry.

CPU source-grid replay actual exact captured source obstacles: 2,132 legitimate strict entries each at20mm spacing, G13 90 bidirectional contact-clear/73 standing extra-margin clear, G12 69/36. Actual feasible existing outer end; no need to move furniture/reduce radius. Robust candidate G13 world[-7.621757,.85,-1.279867] minimum .0716m margin across 15mm sample offsets; G12 [2.846558,.85,-1.495861] minimum .0115m contact margin across offsets (standing margin >.02). These are modeled source candidates; actual native verification below, not geometric blanket safety.

## Actual ordinary Sit→Stand from source-backed outer end PASS both units

| Actual gate | G13 | G12 |
|---|---|---|
| Physically attained safe ordinary standing eye | [-7.646783763590962,.85,-1.315680655377295] | [2.8464656535582242,.85,-1.4948092125699004] |
| Native actual ordinary Sit time/eye | 52.986s / [-8.226111622355296,.48,-1.8423765526657137] | 47.881s / [3.520983090976074,.48,-1.3953237835159245] |
| Actual Stand (settled) | 54.230s | 49.404s |
| Restored exact original position / quaternion difference | 0m /5.55e-17 | 0m /5.66e-17 |
| Native return to entry | 68.236s | 61.106s |
| Actual poses/trusted inputs/block attempts | 231/133/3 |177/97/0 |

Actual regular buttons, native standing input and one bounded actual fine alignment, no forced state setters. Real seated eye1.18m faces the corresponding TV, Stand resets original eye1.55m and direction exactly; no arbitrary seat choice claim, and no music playback. Native radii still .36/.34.

## New UX-only review proposal

Strict `?space=lowergf&seatGuidanceReview=1`, ordinary absent or malformed/0 unchanged. If and only if existing ordinary route refuses, validate exact current named original donor (`AssetSlot_g13_sofa` or `AssetSlot_g12_sofa` and exact fitted bounds), current same-level visitor within2.5m of an actual source-derived outer-end candidate. Re-evaluate full current contact sweep bidirectionally and conservative standing extra clearance, plus nearby reversible ordinary mesh-ray walking lane using unchanged `loungeStandingLegClear`. Only then display **Face the sofa. Walk around the coffee table to the outer right/left end, then tap Sit again.** G13 right, G12 left, from the seated-facing-front visitor's perspective when they face the sofa; no automatic motion, marker, Jump or guarantee of a clear path from currently obstructed stance. If any validation fails, existing generic hint remains. G11, alternate procedural sofa, fallback geometry, any changed bounds, far user and unrelated modes untouched. No furniture/asset edits, no safety radius or native route change. CPU replay of all four actual failed-source attempts with conservative analytical native collision corroborates the corresponding text; actual UI/mesh ray gate remains pending before default/public. 11/11 focused new guidance/native seat tests passed, 2/2 original fridge source tests, ambient TS and normal Vite build pass. Public asset tree unchanged 140f9877103b17545d4738f86862962511708574.

Private evidence hashes (not actual files committed):
- G13 fridge and ordinary refusals ledger 504d0db8d63fcbab801b0a8bad20f490d34fce0fa0fc5fac36b60c19a06b68e1; trace 5dc3b6be959ff1025bbe44aa2f6699e33af691da31f61b38691a40e202e7087f.
- G12 ordinary refusals ledger e1c43579ec814302904c85c3e390f51fb9ac78e9183d1a42a8590cb2a1c49849; trace c619352cfa6eaa59221eedb88a2ed4b72b67960c93fb40c2c5ba88cae68df873.
- G13 outer PASS ledger 112a29edba80c933d4c5d50912b1ec42239555632dbbb87e1f808893a45efe92; trace bdcf8f1d95e6a44f356b62dc01e8cf5e100936d8be2ff6d9a09476ef7b4ef86c.
- G12 outer PASS ledger 038854606659135ee649fee184229f7c3c6b9ff09d581e9bb2cb953e9e4270bd; trace 1746df7b68a8882d8558f9b3506a48fe23eaef9d3ea0b9bc1ef22cbc6ae1a5d2.
- Actual paired seat/stand visual proof d898bc7d8769142481de8acd945f1392b3d26442b97df81bb9ad0fa1c69defb5.

## Actual 520de00 guidance test and responsive corrective checkpoint

Three exact laptop native trusted QA runs: G13 and G12 flag=1, G12 flag=0. Four attempted ordinary cushion starts produced directional text and **zero position change**; native .36/.34 remained. G13 near positions [-8.043418,.85,-.914249] and [-8.775872,.85,-1.050643] gave right hint at 50.262/56.044 s; G12 [2.908158,.85,-.210523], [2.829314,.85,-1.145241] gave left at 50.053/55.420s. All had genuine entry return and no errors. Actual screenshots clearly display guidance unobscured below desktop HUD. G12 explicit rollback =0 at [2.859615,.85,-.151577], [2.849145,.85,-1.166279] produced exact original generic refusal "No clear route to the sofa from here. Try the other cushion." Both stationary, native return, no errors. Prior unchanged native outer Sit/Stand actual PASS is documented above; no auto-travel.

Mobile CSS/DOM fixture HOLD on original: exact Vite compiled stylesheet, actual toast markup and measured HUD attributes, representative clearance 192px, no WebGL (software-only browser). At 390x844 170px toast x=-73, 360x640 140px toast x=-58, 844x390 right hint x=-243.875. Text wraps without internal overflow but translation cuts off outer text. Existing legacy toast class is not altered. Corrective scope: only guidance text gets a dedicated class and removes the Tailwind -translate-x-1/2 utility; retain desktop placement and reserve existing measured mobile minimap space, apply safe-area margins. Exact compiled normal Vite output DOM fixture then passed both directions at 390x844 (x12 width170 height74), 360x640 (x12 width140 height90), 844x390 (x12 width511.75/503.53 height26), 1280x720 (same desktop geometry x384.125/388.234). All eight fit viewport, scrollWidth/clientWidth and scrollHeight/clientHeight equal, pointer-events-none retained, no WebGL or actual touch claim. Normal Vite build and clean tracked-source ambient TS passed (private QA harness scripts contain unrelated TS diagnostic errors when copied into production working directory; isolated back outside it). **Actual repaired mobile touch and explicit rollback still pending. No default/public promotion.**

Private actual screenshot SHA-256 witnesses: G13 hints 0d018ce9396f7057515cee0633060fe5350e9bbf88a4be27e39eb70889c9d8c4 and 6a96157cc9b1d8c362483ee18dcf394188bbd936976ebc39b7e4e19029a92a04; G12 48d8b86dc65503703d0c1b52d81d89c970d4f4e567bde380f9e4277a7028bd65 and 68950c70b18e6cc1a7d0b88808ab11ba15838f290589937b390b0e6d44631b63; G12 rollback 126e4e4f708ab99d09b3b15e1692012bbe6f4678f6ce77bd452ca22740c3e2f7 and d6cd71018af79a374490e531f9a140e1e501acdb53eceb1dcf152600d4d74361. Raw pose and trace private, not committed.
