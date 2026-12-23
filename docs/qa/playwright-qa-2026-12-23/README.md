# Dedicated Playwright BrowserQA lane — Barclay House

Task PLAYWRIGHT-QA-2026-12-23-001. QA-only isolated sparse worktree; production baseline exact e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7, READY deployment dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48. Existing Node Playwright 1.64.0 successfully imported from local npm cache; no installation. Explicit installed Chrome executable, fresh isolated Playwright browser/context, no user profile.

## Matrix and acceptance criteria

| Control/state | Exact expected route or evidence | Owner |
|---|---|---|
| Bare Maps V3 | Native element actual true steady, valid camera, guard clears, exact canonical GLB; screenshot | ViewerGate |
| Maps lighting | Actual selected route tod changes via desktop buttons or mobile cycler; screenshot; state response only, not proof of photometric realism | ViewerGate |
| Street level / Back overview | actual native route preset eye/street, genuine new steady and valid pose | ViewerGate |
| Controls expand / Look expand/retract | trusted input and actual supported panel/pad visible (Look drag uses pointerdown/up rather than click) | ViewerGate |
| Aerial/roof | native aerial preset actual heading/range/steady, screenshot; distinguish roof visible from whole elevation | ViewerGate |
| East/west native look pad | actual trusted hold/drag, known heading target near 270°/90°; genuine steady, screenshot; side visual subject to neighbors | ViewerGate/Exterior |
| Show Google original | exact model=google feedback; separate settled/visual proof, no repeat on timeout | ViewerGate |
| Show Project model | explicit later retest; re-attaching triggers another full native asset visit, not repeated for this bounded one-visit baseline | ViewerGate |
| Close facade/Entrance/Rochdale Canal (custom) | source routes to standalone project Building, not native route; do not falsely claim successful native close, test corresponding standalone presets | ViewerGate |
| Map→Building | exclusive route switch, visible standalone canvas ready +2 RAF, actual screenshot, settled central patch | ViewerGate |
| Building Front / Entrance / Roof / Canal / Overview | exact route preset, trusted click/touch, actual screenshot and patch settle | Exterior/ViewerGate |
| Building East/West | actual supported orbit gesture from front, screenshot side identity validated visually (not named preset) | Exterior/ViewerGate |
| Building reset | actual Overview route, screenshot | ViewerGate |
| Building lighting | all four visible states desktop and mobile | ViewerGate |
| Building→LowerGF | trusted header entry, exact space=lowergf, ready+2 RAF, screenshot and settle separately | WalkControls |
| G13 overview | click visible unit strip/drawer, exact unit/preset/walk=0 | WalkControls |
| Walk | trusted button, actual walk=1 + G13 lounge, ready+2 RAF, screenshot and settle | WalkControls |
| Joystick | real pointer/touch movement, actual screenshot difference and stable patch; no fake camera position; visual interference distinct | WalkControls |
| Walk wheel/pinch | actual wheel or 2-finger touch on canvas, visual difference, stable patch; no fabricated FOV/distance | WalkControls |
| Exit Walk | actual walk=0 route, screenshot/settle separate from UI feedback | WalkControls |
| G12/G11 filter | exact unit routes if visible, no guessed selector if unavailable | WalkControls |
| Return Maps | separate measured warm transition retest, no second native visit in one-device matrix | ViewerGate |
| Candidate escape | exact guard source build a5be378, browser-only same live origin, actual early trusted center action and Building-ready screenshot | ViewerGate |

Additional student-route destination integration, Labels/Pin, Share, Plan/CAD, TV/light/curtain controls, measurements, section and physical cellular need dedicated scope/time. This is the requested main-controls matrix, not blanket coverage of every feature or all route permutations.

## Instrumentation and bounds

- Strict trusted visible target hit test before actual Playwright click/tap (no forced click, no element.click). Look/joystick/pinch use actual mouse/touch via Playwright mouse or its CDP session. Feedback uses exact URL state or visible panel; native steady comes from direct listener on actual gmp-map-3d, not wrapper ID. Top frame only, avoids iframe duplication.
- Feedback and 2-RAF usable separately from central 160×100 actual PNG-patch stability (<=0.15 mean RGB-channel delta/255 and <=0.5% channels differing >2). Central patch is only a sampled compositor-stability signal, not whole-image equality or proof no subsequent movement. Native camera actions require actual event + pose. Screenshots reviewed separately.
- RAF gap p95/max/count and longtask/click records per step; network status group plus same-origin model paths, sanitized errors (no key, raw URL/query, unrelated content or browser profiles). Browser budget desktop205s/mobile175s/candidate65s. One initial native visit per baseline; no reload/loop on timeout. FAIL for actual control failure only; HOLD for missing evidence, ambiguous target, transient timeout or visual coverage. A harness classifier deficiency is not an app defect.
- Desktop run used initial v1 control code; mobile v2 adds pointerdown acceptance for draggable Look button, checks actual panel visible, better bounded heading holds, captures screenshot even if cardinal target missed, and adds trusted interior wheel/pinch pathway. Source version and report differences are explicit. No production release or Maps key changes.

Run requires root exclusive browser slot, separately verify live alias exact, use fresh unique output outside repo:
```
node docs/qa/playwright-qa-2026-12-23/playwright-qa.mjs --approved=yes --commit=e0c1da3e423ffa3a96a19e8cc22cb7f20f6c8da7 --deployment=dpl_71zGSt9zhSAFQpLWUPoYC9oMRN48 --mode=desktop --out=<unique-local-directory>
```
Use mobile/candidate-escape only in the same approved scope. Candidate is same-origin local-intercept actual guard code; it never writes key/modified key-bearing JS and does not change production. The key-bearing script's recorded SHA is the original sentinel build SHA, not a payload containing the key. No profile archived.
