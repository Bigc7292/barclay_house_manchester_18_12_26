# One-bedroom 4 stationary capture preflight — 27 December 2026

Private QA only; no app, scene, controls, audio, or production change. Exact previous source and rollback restored; 29/29 CPU guards passed. Actual Chromium 158.0.8127.0 loaded 21 expected exact HTTP bodies; prior source identity, trusted Walk spawn, stationary pose, idle original TV material, zero movements/interactions/audio, and two actual RAF callbacks were verified.

The fixed crop failed closed **before any screenshot request** because actual upper HUD bottom was y=151, overlapping the former crop's y=135 start by 16 pixels; five of 25 actual element-hit checks were not canvas. This is separate from the earlier compositor screenshot timeout on the full TV route. No capture/TV playback/route or visual acceptance. One expected legacy shadow-map console warning; bounded browser close timeout, context and owned server closed, no surviving process observed. Software initial readiness 8.698 s is not visitor performance.

A separate source-only V2 changes exclusively the fixed crop y=135 to y=189, preserving x=160, 480×180, scale 1, 40s deadline and unchanged exact HUD/25 live hit and stationary/response guards. It leaves 38px clearance both above and below against the recorded HUD rectangles. 31/31 source/negative tests repeated with independent restored archive; new hit data synthetic only, actual capture not yet proven. No render flags, device viewport, source geometry/collision, material, audio, timing thresholds, or original driver changed. One separate future exclusive test only; no blind retry.

All actual and source-only evidence independently restored and checksum-verified. Public production and recovery checkpoint remain unchanged. No hosted or release claim.
