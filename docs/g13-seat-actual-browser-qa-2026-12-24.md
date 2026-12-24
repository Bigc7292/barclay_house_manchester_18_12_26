# G13 trusted seat and stand browser verification

Exact runtime source checkpoint `d2654628fb98ce280d3a7d7989a9df59b47e59af` on a local laptop, 1280 x 720 viewport, G13 lounge only. Review route enabled `g13ModernSofaReview=1`, `g13LinenReview=1`, `g13DarkLinenReview=1`, `g13Seat=1`, `interiorHud=1`, `lowerGfDock=1`; plaster, soft-sofa variant and audio were off. Combined query included `g13AssetPriorityReview=1`, but the standalone exact-query priority gate does not activate for combined flags; no priority/speed claim. All 60 required lounge asset transfers finished successfully before trusted walking. First scene Ready 4.724s; relevant transfer gate 72.959s, not global network idle. One near Sit and one Stand; no camera injection, no external paid requests, all other units unchanged.

| Action | Actual browser observation | Status |
| --- | --- | --- |
| Trusted Walk to sofa | Rounded visible marker x=-7.53, z=-1.03, heading=-59.0 degrees | Pass |
| Explicit Sit | Trusted click hit enabled 73.73 x 44px button; dispatch-to-return 94ms, click-to-disabled `Sitting...` 33.9ms | Pass for acknowledgement |
| Transition | Marker moved in several samples in first 0.463s; approximately 19.98s subsequent observed DOM/marker gap; click-to-Stand enabled 20.401s. Seated marker x=-8.23,z=-1.84,heading=-176.2 degrees | Functional pass; responsiveness HOLD |
| Seated walking lock | Trusted W held 300ms; seated marker unchanged exactly to displayed precision | Pass |
| Seated looking | Trusted Turn Right button; fixed x/z, heading changed -176.2 to -155.7 degrees | Pass |
| Silent TV control while seated | Trusted TV Off to Ch 1; fixed seated marker; legacy procedural visual, no audio file selected, no music/audio played | Pass for visual channel only; music playback unverified/not included |
| Explicit Stand | Trusted enabled button click-to-`Standing...` 10.3ms; click-to-Sit enabled 516.4ms. Original rounded x=-7.53,z=-1.03,heading=-59.0 degrees restored exactly | Pass for visible x/z/heading |
| Subsequent normal Walk | Trusted S movement to x=-7.14,z=-0.70,heading=-59.0 degrees. Curtains remained Open throughout | Pass |

No local failed requests, JS page errors or media requests. External Google Fonts was deliberately blocked; no protected music or audio was fetched or played. Browser and local server closed after evidence collection. Actual camera pitch, vertical position and FOV are not exposed by the visible mini-map or public UI, so exact restoration of those fields was not measured in this browser session; the prior source restore p/t/FOV contract remains unchanged. Do not infer them from the rounded marker.

## Hold and next action

Functional seat/stand/control behavior is demonstrated on this one actual laptop session. The roughly 20-second gap mid-Sit is unacceptable for production responsiveness. The immediate phase acknowledgement improved versus the earlier accepted-but-incomplete run and the source planner had the exact replay speed improvement; the mid-transition DOM/marker gap does not by itself identify the cause (render/RAF scheduling, async geometry or shader/texture activity remain possibilities). Keep the current candidate review-only. Investigate transition timing using actual frame/long-task/renderer evidence before any performance release. No other units or exterior change. This document is evidence only, not permission to promote a deployment.
