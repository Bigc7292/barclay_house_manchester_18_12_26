# Barclay House · Audit response

[Public project](https://barclayhousemanchestergf.vercel.app/) · [Source audit](https://chatgpt.com/s/t_6b27ee5de25c819182e66f2e54d0c493)

The audit scored the earlier site 6.8/10. No new score has been assigned. The immediate goal is a reliable public presentation with a clear distinction between the proposal and Google's imagery.

## The eight presentation blockers

| Finding | Change | What to check |
|---|---|---|
| 1. Old Google roof on first visit | Building opens on the project. Maps requests the project by default. The header offers Show Google original and Show project model. An explicit Google link stays on Google. | Maps can still show underlying tiles during startup or if native placement fails. A failure notice identifies the fallback. |
| 2. Blurred opening in the presentation | The presentation opens on the standalone project overview, followed by the frontage and canal. Each stop waits for the viewer readiness signal. The next interior module can load early. | Timing begins at viewer readiness. Slow textures, GPU compilation and every frame of every transition have not been benchmarked. |
| 3. Railway blocks the entrance | Project entrance and close façade buttons move from Maps into the unobstructed building viewer. Maps 3D returns to city context. | Original Google mode retains its own camera and railway. |
| 4. Dark canal and strip of old imagery | The project canal button also opens the standalone elevation. The tour uses that view. | This bypasses the tile seam. Free navigation in Maps can still reveal it. Compare model normals, backing walls and the footprint against a measured boundary before changing the mask. |
| 5. G.13 Bedroom 1 framed timber | Moved to the opposite side of the room. | Visually checked the bed, wardrobe, open door and remaining clearance in a browser at 1280 × 720. |
| 6. Typical Bedroom 2 inside fabric | Moved back towards the entry and aimed across the bed. Added moving curtain panels to collision targets. | Visually checked the bed and arched window in Apt 02 / 03 at 1280 × 720. |
| 7. Shared links restore the wrong scene | Preserve model choice, Professional mode, destination and travel mode. Save settled Maps centre, altitude, heading, tilt and range. Reject malformed camera data and use the requested preset. | Copy after the map settles. Building and interior links use named presets. Freehand indoor movement, furniture state and live orbit animation are outside the link. |
| 8. Campus times contradict routes | Removed fixed travel times and unverified offers from destination descriptions. Only resolved journeys feed the weekly estimate. | Compare MMU and University of Manchester in walk and drive modes. A schematic fallback is unsuitable for timing. |

## Controls and navigation

| Audit item | Response |
|---|---|
| LOOK covered the comparison control | Model switch now lives in the header, including while viewing destinations. |
| Walking hints overlapped the switch panel | Desktop hints occupy a separate row. Small displays hide the long hint. The mini-map starts collapsed on smaller screens and opens above the dock. |
| MOVE drifted after resizing | Recalculate pad positions relative to the resized container and clamp to bounds. Touch devices and very short landscape screens still need device testing. |
| Range displayed 0 during orbit | Reject zero range readings and retain the last usable range. |
| Short taps did little | Brief taps get a minimum input interval. Hold and drag remain continuous. |
| Clear UI left floating controls | Hide header, pads, cards and dock. Use Show controls or Escape to return. Required map attribution stays visible. |
| Walking could clip objects | Sweep the direction of travel at two heights and three widths before each movement component. This is an approximation. A closed-volume collider, recovery from a door closing around the viewer and exhaustive furniture checks remain open. |
| Campus discovery | Place universities first and show a scrolling cue with other categories. |
| Professional clutter and labelling | Restrict coordinates and detailed dock telemetry to Professional mode. Use positive west longitude. Reduce repeated branding and strengthen pad labels. A full colour and accessibility review remains open. |
| Tour controls moved with titles | Fixed-width responsive bar with flexible caption space. Hide room tools during the presentation. Keep the Professional mode selection. |
| Reset, door state and inspect | Reset returns to Overview. Longer door messages and a hint for unspecified surfaces improve feedback. |

## Architecture, interiors and performance

- **Roof and survey.** The lead-grey finish and stepped enclosure remain provisional. Verify ridge and parapet heights, plant, hatches, flashing, falls, drainage, maintenance access, street level, canal edge, party walls, railway clearance and model origin from current evidence. Adding speculative equipment would undermine accuracy.
- **Stone.** Retained the scanned stone, existing dressed courses, mouldings and recessed details in the shared asset. Check joints, weathering, reveal depth and lower-course contrast against close photographs before further modelling.
- **Glass and light.** The standalone viewer varies glass roughness and night emission and adds a warm entrance light. Morning is cooler and the golden sun is lower. Maps keeps labels legible with restrained sky effects. Real interior parallax, individually staged curtains, baked Maps night lighting and a verified reflection environment remain open.
- **City context.** Street, aerial and viaduct remain context views. Tile quality, elevated viewpoints and distortion require visual checks from supported devices. The standalone exterior remains isolated. A measured immediate street setting and consistent photographic window views would improve continuity.
- **Interior composition.** The two blocked bedrooms were the priority. G.13 lounge context, G.12 sofa and bed framing, G.11 lounge and toilet sightlines, bathrooms, kitchen contrast, living-room plant, hall mirror and tight store still merit a second room-by-room pass. Match wood, tile, plaster, plant scale and furniture style to approved specifications. Drawn scenery remains visible through some windows.
- **Existing features.** Preserve dollhouses, plans, measurement, sections, solar controls, lights, TV, curtains, mini-maps, room stepping and route instructions. Full repeat testing of all 26 viewpoints and 14 journeys remains outstanding.
- **Performance.** Cap resolution by display size, retain on-demand rendering, use the supported PCF shadow mode and preload upcoming viewer code. Profile before instancing or compressing the native model to avoid breaking Maps compatibility. The audit goals of UI under 2 seconds, scene under 5 seconds, 60 desktop and 30 mobile FPS, transitions under 500 ms and zero blank frames are unverified. Test cold and warm loads separately.

## Product recommendations

| Item | Current decision |
|---|---|
| 4.1 Lettings | The comparison drawer uses project areas and bedroom counts. Copy enquiry requests weekly rent, availability, bills, furnishings, dates and viewings. No messages are sent. Verified price, orientation, booking and CRM records are needed. |
| 4.2 Student lifestyle | Weekly return trips multiply the selected Google journey by two per visit, assuming a matching return. Add verified teaching-building destinations before claiming door-to-door times. |
| 4.3 Compare and share | Open the interiors drawer and expand Compare homes. Select layouts and copy a shortlist. Apt 02 / 03 represents a typical layout. |
| 4.4 Railway noise | Do not assign noise scores without measured values by façade, floor, time and window position. |
| 4.5 Sunlight | Existing lighting is illustrative. Seasonal heatmaps need verified orientation, surrounding geometry and validated calculations. |
| 4.6 Audience paths | Explore, Professional and Presentation remain the primary modes. Student and parent needs are served by comparison and routes. Investor, architect, developer and letting-agent workflows need approved data and role requirements. |
| 4.7 Cinematic tour | Added an overview, entrance, kitchen and golden-hour close with directions to comparison and student routes. Live route playback and skyline footage remain outside the reliable tour. |
| 4.8 Progress slider | Requires dated, licensed, camera-matched photographs and approved milestone annotations. The Google comparison is undated. |
| 4.9 Snag review | Professional links can locate an issue. Author, revision, object, screenshot and status records require shared storage and access controls. |
| 4.10 Concierge | Keep the searchable room directory. Verified inventory, approved answers and escalation contacts are prerequisites for a reliable leasing assistant. |

A survey-linked digital twin, live leasing integration and reusable multi-property platform are separate development programmes. The current unit metadata and view links are useful foundations. None of those programmes is represented as complete.

## Mobile touch follow-up (protected preview)

Baseline and rollback: e8284bafd55e4bd89b70102fc7d525a899a1fd3e. Restore both touch commits by reverting them on this preview branch; leave main alone. Both rear wall sections and the north=off comparison stay unchanged.

At 740 x 360 the expanded Google Maps dock blocked the LOOK zoom targets. LOOK and MOVE now close the expanded dock, the dock closes the pads, and short viewports constrain pad height with space for the compact dock. Pointer ownership, cancellation, lost capture, tab hiding and retraction stop pad movement; keyboard zoom still works. Camera telemetry is grouped instead of driving React on every Maps property event. Apartment canvas taps use pointer input without treating drag or multi-touch as interactions. Check portrait and short landscape on the protected deployment; no measured frame-rate or physical-device claim.

Browser follow-up: measure the actual rendered dock exclusion (compact or expanded), open only one pad at a time, keep Zoom above the Look touchpad, and use a discrete quick zoom distinct from the sustained hold. Production stays unchanged.

Maps retest found animated quick zoom could emit zero range and drift off the building. The quick/keyboard action now changes only native range, bounded to the same limits as hold zoom, and falls back from transient ranges to last usable telemetry. Camera-event and share handling are unchanged; verify both on the ready preview.


## Standalone apartment control follow-up

Base and rollback: 96c930d preview. Both apartment views expose zoom buttons for Walk lens or Orbit distance, retain wheel/pinch, and follow right/down drag. Joystick capture/cancellation and short-landscape alignment are guarded. In software WebGL, walk simulation uses a single bounded timer while drawings continue to respect GPU backpressure; hardware rendering and room geometry are unchanged.
