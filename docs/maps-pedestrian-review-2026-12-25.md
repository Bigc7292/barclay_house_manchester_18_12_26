# Maps 3D pedestrian review (2026-12-25)

Base production: `fb0872bff23cf2308eb129ae9f0d944ad4d754c1`. This review is opt-in only, `?space=map3d&preset=eye&mapPedestrianReview=1`. Removing the flag restores existing source behavior; no deployment promoted.

## Existing baseline and gap
The map is Google's photorealistic 3D mesh, **not** Google Street View photography. Existing eye preset starts at the calibrated street datum 32.177 m ODN + 1.7 m, with range 21 m and tilt 90°. Existing split retractable/look and move pads already allow camera movement. Continuous move offsets the map target (center), not camera eye; there is no WASD pathway. Discrete tilt animates around a center and can displace the eye; 360/Overview can leave the eye preset label while flying above it.

Google's [camera position documentation](https://developers.google.com/maps/documentation/javascript/3d/camera-position) and [Map3DElement reference](https://developers.google.com/maps/documentation/javascript/reference/3d-map) explicitly distinguish camera position from the viewport target. This review uses the actual native camera position in the pedestrian control branch. No new SDK calls requesting imagery, elevations or route data are introduced.

## Review
- Entry label Walk surroundings; Move joystick opens on entry, retractable; existing Look pad switches between pitch/yaw; WASD moves and arrow keys look. Opposite directions cancel and combined keys/pad normalized to 1.7 m/s. Native camera orientation changes preserve current eye position; translations preserve its altitude. FOV zoom remains the existing 35–80°.
- Keyboard clears on release, focus change, blur, document hide and exit. Editable inputs and dialogs are excluded. Camera writes only for active input; a stalled frame cannot advance more than 136 mm.
- Back to overview exits eye preset, instead of silently invoking aerial orbit while keeping its label. Existing aerial mode, model/lighting, markers, exterior/interior files and route behavior remain unchanged when flag absent.
- Actual vertical terrain tracking and physical walkable path collision are not provided; altitude is held at the current absolute value, not elevation sampled from the surrounding city. Photogrammetry quality, narrow passages/bridges, native camera limits and interaction with native map gestures are still HOLD. This is a pedestrian viewpoint control, not road/pavement navigation or new panoramic imagery. 

## Evidence
Focused unit tests: flag disabled by default, movement across five headings with exact preserved altitude and inverse travel, normalized diagonal, bounded stall step, cancellation, pad+keyboard combination. 11/11 including prior map pose/zoom/route compatibility tests. Ambient TypeScript check passed. No full app build; no actual native visual QA yet. Do not promote without ordinary live map visual verification of desktop and mobile, calibrated floor clearance, heading and FOV, release, entry/exit, share restoration, original map attribution and custom model parity.
