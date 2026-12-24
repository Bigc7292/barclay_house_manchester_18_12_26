# G13 combined style and seat regression verification

Runtime checkpoint `a15303e0e5876cbb33396b6bc8e7b200a3401098`, local laptop browser, 1280 x 720 viewport with 1280 x 628 rendered canvas. G13 lounge only. Exact review flags for modern sofa, scanned dark linen, soft sofa, coffee style, media style, grounding, seating, HUD and dock; plaster, bed and audio off. Combined query included the asset priority flag but does not activate the isolated exact-entry priority gate. No camera injection, no external paid requests, no other unit or exterior edits.

## Readiness

First scene Ready 5.049s. Complete 96/96 exact HTTP200 asset transfers, matching local byte lengths (28,882,811B), at 78.149s. List derived from G13 core and extra source placements and nested glTF dependencies, all G13 rooms plus six linen/shared oak maps. Intentional G13 source replacements for sofa, coffee table and media cabinet, and procedural TV require no old donor download; the media soundbar remains included. The only two pending asset paths at this observation were wooden bowl and brass candleholder model requests associated with other-unit coffee-table donor decorations; G13 source coffee route does not mount these props. Transfer readiness does not itself certify GPU decoding or global idle. The exact review route has a separate actual visual capture; this test prioritizes real interaction.

| Action | Actual observation | Result |
| --- | --- | --- |
| Trusted ordinary Walk near sofa | x=-7.51, z=-1.05, heading=-59.0 degrees | Pass |
| Explicit trusted Sit | Enabled 73.73 x 44px hit target, dispatch-to-return 347ms, click-to-disabled `Sitting...` 276.9ms | Pass for acknowledgement |
| Transition | Click-to-Stand enabled 21.401s; longest observed mini-map/phase gap 16.536s. Settled seated x=-8.23,z=-1.84,heading=-176.2 degrees | Functional pass, responsiveness HOLD |
| Seated movement lock | W held 300ms; position/heading unchanged | Pass |
| Seated looking | Trusted Turn Right, fixed x/z, heading -176.2 to -155.7 degrees | Pass |
| TV while seated | Trusted Off to Ch 1, fixed seated marker. Silent legacy procedural visual, no audio selected or played | Pass for visual channel only |
| Explicit trusted Stand | Click-to-`Standing...` 23.7ms, click-to-Sit enabled 1.009s, original visible x/z/heading restored exactly | Pass |
| Subsequent ordinary Walk | Trusted S movement to x=-7.15,z=-0.76,heading=-59.0 degrees. Curtains remained Open | Pass |

## Exact rendered camera restoration

Read-only observations of the actual perspective view and projection matrices were accepted only when the rendered eye and heading matched the visible mini-map and projection aspect matched the canvas. This did not mutate the app's camera or scene. Matched pre-Sit and post-Stand values were identical at captured precision (all seven component differences zero):

- Eye in model metres: [-7.505839026100247, 0.8499999431340299, -1.0514154711315697].
- Direction: [-0.8369446396827698, -0.2176056057214737, -0.5021668076515198].
- Vertical FOV: 69.99999907664099 degrees. Canvas aspect: 2.038216514996411.
- Seated eye: [-8.226111585453303, 0.48000001555916905, -1.8423764669969955]. Lowered by approximately 0.37 m. Seated perspective FOV remained the same.

No local failed requests, JS page exceptions or media requests; external Google Fonts was deliberately blocked. No music/audio was generated, fetched or played. The local browser/server closed after one trusted Sit and one trusted Stand. Source files, main, production and other units were not changed by this QA.

**Decision:** combined current-style seating functional regression PASS on this one actual laptop session, including actual eye/direction/FOV restoration. The 21.4s mid-Sit transition is unacceptable for production responsiveness and remains HOLD. Source planner speed is not the same as render/animation timing; actual frame/long-task evidence is needed to determine the gap's cause before any performance release. This document is evidence-only, not permission to promote.
