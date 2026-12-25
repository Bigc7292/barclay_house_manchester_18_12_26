# Lower GF renderer ownership review - experimental only, 25 Dec 2026

Base exact public standalone palette commit 0dfdb8817ae21eb9e9c0e84073bd8c94b82b9288. Previous KHR trial HOLD documented on 3d29ddb39ff7a612943d22778c7627796cdbfdc7: first renderer return 29.874s, Lamp 12s timeout. No main change, deployment, model/asset changes, paid job, or quality downgrade.

## Source and limits

This isolated desktop test page is not the application UI/floor switch: locally run `/lower-gf-worker-review.html?mode=worker` or `?mode=main`. Both use the **same actual** `buildLowerGfScene` and existing source models/materials, same default released features, authored all-floor camera, desktop antialiasing, ACES/exposure, shadow map and lights, full texture resolution, and unchanged mirror recursion. The harness's orbit, Main Light and Lamp are real state and circuits; it does not yet port Walk/seat/collision/doors/wardrobes/audio/measurement/React HUD. It does not simulate these or claim them passed.

Two canvas and direct image-decoding adapters preserve original DOM canvas/TextureLoader in the normal app. Worker uses OffscreenCanvas and ImageBitmapLoader with default upload flipY baked at decode; other GLTF source path remains unchanged. Real visual parity, including texture orientation/color and all asset completion, remains a mandatory browser gate.

Main UI accepts and displays numbered local intents, queues at most one in-flight (plus latest desired snapshot), waits for actual renderer return rather than just accepted before sending the newest camera/lamp snapshot. Worker receives state and acknowledges separately; renderer return is **not** claimed to be a GPU fence/presented frame or complete asset settlement. External browser screenshot is required to prove display. Shadow/lighting settings unchanged, no KHR trial used in harness.

## CPU/build gate

26 existing and focused tests pass (bounded transport, stale acceptance/return, unchanged DOM adapters, exact source profile and builder-option expressions, ceiling circuit, existing coffee/media/bed). Ambient TypeScript `node node_modules/typescript/bin/tsc --noEmit --types "vite/client,google.maps,node"` passed. Dedicated Vite worker build passed (worker 901.13kB minified, harness owner 895.33kB; expected size warning). Dedicated build config uses publicDir:false for compile-check only, not a deployable complete asset bundle; run locally with the repository public asset tree. This build has not been run in browser yet.

## Physical GPU test gate, not cleared
One bounded separate physical Chrome hardware test; fixed viewport, external requests blocked, actual same-origin assets; worker first, then main harness only if worker initialization/controls/first actual frame is viable. Record trusted UI acknowledgement wall, worker acceptance, actual render return, asset request/failure/settle, source triangles and screenshot. Compare same scene state at matched asset completion, same camera, R/G/B full visible canvas and lamp toggles. No claim of faster graphics or application-level fix merely from healthy UI labels. Full existing app integration and walk/collision/seat are future work if the independent worker proves the tradeoff.
