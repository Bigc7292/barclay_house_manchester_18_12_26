# Building-only retractable HUD — default release gate

Exact public base ce751d781c5fdf3f4ab4c2f5764a810aac96438f.
Remote rollback review/rollback-main-ce751d7-2026-12-25 verified.
Candidate 77b2ad332fd587b8c1779a9d53fc7a355b623b93 on
review/building-retractable-hud-2026-12-25. Five source/test files
only. No exterior/model/material/asset/Maps/interior rendering source
change, no renderer vendor change. Existing interior clean HUD
unchanged; Building has independent state/pure gate, user-visible eye
control and plain H shortcut, focus handoff, touch 44px hit targets.
Default only actual Exterior/Building component outside tour/clear.
Optional buildingHud=0 disables it; duplicate/escaped/malformed flags
fail closed. Header, view dock, explicit tilt/zoom and model labels
hide; clean view retains critical loading/error/retry UI. Escape
via visible eye or H. No URL, camera preset, time-of-day, water or
scene lifecycle changes. Same mounted Exterior renderer, camera and
OrbitControls; HUD reset cancels double-tap and active captured
gesture via public disconnect/reconnect without changing world pose;
HUD layout resize updates projection aspect and renders without
resetting aim. Original visible resize logic retained. No shared
interior reset event, no Maps external API calls.

Six focused CPU tests pass incl prior interior shortcut policy,
Building scope/rollback, pointer-release order, resize policy and
source lifecycle. TypeScript with existing Google ambient type
passed. Full production build pass, exact approved side-rear hash
de38ef62b3d23a52389722be90d3f02f4a9fd341e74a8d01a5f3fd56906c4f26
and canonical native dd6e5eea3ccf3f5acaa354ce59d86c0e1b2254e7833e2be340797011ec7caea1
regenerated unchanged.

## Actual ordinary production build device/view QA PASS

Physical Chrome Iris Xe D3D11, disposable context; external network
blocked, only ordinary Building Front route without HUD flag.
Actual read-only WebGL view/projection matrix observation in browser
test, no instrumented production app, no external requests.
Desktop1440x900, laptop1280x720, touch-emulated mobile390x844.
Desktop/laptop genuine drag to a new nonpreset pose before hiding;
both actual full view matrices bit-identical across hide/restore
(max component difference0), same DOM canvas identity, no remount,
same URL query and camera state, same before/restore canvas rect.
Mobile trusted taps, 44px hide target and restore target inside
viewport; view matrix same exactly. Header/dock/heading absent
when hidden, restored when shown, focus goes to visible appropriate
button. Clean screenshot inspected without any controls except
the top-right eye. Canvas height851→900→851 desktop,
671→720→671 laptop,753→844→753 mobile. Model-region screenshots
before/restore bit-identical pixel-wise for 587,520 desktop,
412,160 laptop,141,180 mobile pixels. No appearance change.

Laptop H while real pointer held cancels existing orbit gesture,
view matrix diff0; later pointer movement while held does not move
camera (diff0), following fresh drag works (matrix max diff7.96)
and H restore preserves new pose. Desktop actual Front→Entrance→
Front preset navigation after restore passed. 27 local responses per
viewport, zero local HTTP/page errors, zero pending at end. First
ready6.845/5.390/3.853s (observational only). Mobile device viewport
emulation, not physical phone. Actual Maps/interior navigation not
run in this isolated task; covered by source gating and existing
unchanged interior tests, no claim whole-app regression test.
Browser/server closed and GPU released.

Private report SHA256
53BA1630347D2FCCEDEBB76FB89CAA59FF03C9ED715B190980643122D7B46D32.
Decision: Building-only retractable HUD default PASS on all three
tested viewports. Root owns release. No main/deployment.
