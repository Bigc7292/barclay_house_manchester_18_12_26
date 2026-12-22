# External-first review - 22 Dec 2026 (local only)

Baseline: 252c4517e5b141bf3dd29cc6f89ca5688635904f. Remote main and live production unchanged; rollback b194fdc / dpl_GY84vh2NkbJL4UCXMVy1nWuPbGZe ready. All five protected assets exact bytes. Existing UV0, normals, roughness, AO sidecars, Cline files and production untouched. No external reference downloads or archive scraping; project repository synced, local PDFs/photos and existing dependencies only.

## Review route
Opt-in standalone Building route ?space=building&preset=front&tod=noon&model=project&externalReview=1. If any candidate hash/byte-length, source index cardinality or ownership fails, baseline remains visible. Default route does not fetch candidate assets. Existing model and AO undergo unchanged verification before review masks are applied. Mask only runtime cloned index buffers, not original disk files; no vertex channels regenerated. No Maps masks/flatteners changed.

| Lane | Result | Exact candidate |
|---|---|---|
| Forum lookdev | PASS research-only | UV1/multiply only: local gravity-driven runoff and damp sheltered zones. Inferred, not as-built. |
| FrontArch | HOLD replication | W/FG/10 single bay five-column grid; 1022 new and 116 masked tris; zero collapsed or UV-degenerate. Preserves portal, stone, glass and 5-gap repair; existing shoulder flecks not declared resolved. |
| RearCanal | HOLD dimensions/appearance | 24 principal groups, two six-column and four four-column per floor; true openings & slim sills, nine two-pane awnings; 11364 new tris, 700 canonical and 4704 old rear overlay masked; zero degenerate. Broad pair fit 6.856/6.476m vs historic 3.9m scheduled; exact footprint alignment unresolved. Dark/busy rear glazing needs further appearance work. |
| SideReturns | HOLD final fidelity | East access recess 5 x 4 = 20 openings, 2372 tris and four source wall tris masked. First 3 floor widths observed schedule; fourth height inferred, individual sills review-only (photo has continuous bands). West oriel and ground-floor proposals unresolved; west unchanged. |
| WestEscape | PASS isolated model | Six flights, four levels, rigid 100mm registration shift toward canal removes four pre-existing landing-jamb overlaps. 12040 sill pairs no overlap, conservative clearance 80.23mm, frame/glass 58mm; 2580 tris exact topology and normal/color bytes. Actual installation and egress compliance unverified. |
| ViewerGate | pending final cache report | 69/69 tests, TypeScript local google.maps/vite/client/node and Vite production build passed. No physical cellular result. |

Candidate 4 add-on GLBs total 9456084 bytes; manifest 31e34315d63d2555b711f77278672f254590aa2a9840df330cb5805f952634b5. 820 original canonical triangle ordinals removed from runtime cloned geometry, 4704 old rear overlay triangles masked; existing stair node hidden only in candidate. Add 17338 triangles including replacement stair, net +9234. No original mesh vertex, normal, UV or texture bytes changed.

Separate offline native rear/east candidate in sibling sidereturns folder. Native Maps source/wiring remains unchanged; API quota/key separate and no live Maps candidate claim. No provider imagery copied. Candidate builders, local reference comparisons, masks, reports, and A/B evidence remain in durable sibling review subfolders.

## Material discovery: rear footprint root cause
2026 site survey 01-A north outline, scaled 10m/192px: west-to-kink approximately 11.80m, kink-to-east site apex 14.40m, closely matching pinned 11.936m/14.827m. Dimensioned 2025 building regs roof 2017-A (37.442m grid span): roof perimeter approximately 11.99m and 8.13m. 2020 E07-C and 2025 D3-A principal rear elevations independently support approximately 19.9m total. This strongly suggests the current upper-model rear facet uses the larger site/lower car park boundary instead of the actual building roof upper boundary. HYPOTHESIS requires registration against upper floor/site/roof plan and current photos. No footprint alteration or Maps flattener expansion authorized or performed.

## RFI and release decision
NO-GO staging PR / final Condition-2 or as-built claims. Await 12982-14 Rev D, Material Schedule Rev B, 12982-2060 P5; reconcile rear facet massing with site/roof and upper-floor grid, confirm ground windows and west oriel/attic, repeat one-bay front proof before any replication, complete genuine physical phone cellular. Reversible preview only; no merge or deployment.

 
## Glazing QA follow-up
Render shows rear prototype panes overly dark/mottled, and at night near-zero warm windows relative to baseline side. Verified runtime classifier in src/three/refurbishment.ts only adds material names starting "Glass" to exterior lighting pipeline; new names "Rear review E9 glass", "Rear review E10 glass" do not match. This is a concrete implementation discrepancy; repeated glazing texture within panes also warrants visual comparison at newly corrected massing. No adjustment to original shader or maps made in this review. Next pass classify only new rear glazing into the existing day/night pipeline, validate controlled pane variation and avoid repeated specular baked highlights. Fix footprint first; no release of this candidate.
 
## Final actual viewer QA
- Tested six fixed Front/Entrance/Canal Noon/Night views, all candidate-ready; no shader/runtime errors (favicon 404 only). Existing shoulder flecks remain; no new visible flecks. Front change local to studied arch.
- Iris Xe hardware ANGLE D3D11 orbit 60.63 rAF FPS vs baseline 60.76. 390x844 emulated two-finger pinch works; physical cellular phone not tested. G13 share roundtrip exact incl externalReview=1.
- Three repeat visits all 8 assets HTTP 304: 127B header overhead each, 1016B aggregate, zero repeat GLB payload.
- Candidate scene-ready ms Front Noon 24607 initial, Night 10746; Entrance Noon 4718 Night 5099; Canal Noon 6066 Night 5204. Warm Front 4493/3404/4511 median 4493ms; including settle median 5704ms vs baseline 2686ms. Local dev under concurrent load, NOT production/mobile measurements. Cold/warm load regression needs optimized re-test.
- Native offline combined rear/east derivative 23,253,544 bytes SHA256 77e243fdab89f306374e04af5a23f6e29516c1a8cd92160ecc24f938a4727da2; live Maps unchanged.
- GO isolated local visual inspection; NO-GO staging PR. User can open http://127.0.0.1:5368/?space=building&preset=front&tod=noon&model=project&externalReview=1 while local review server is running.
- Comparison contact sheets: sibling viewergate/FINAL_CONTACT_SHEETS/contact-sheet-noon.png and contact-sheet-night.png. Rear site/roof diagnostic: sibling rearcanal/REAR-SITE-ROOF-REGISTRATION-DIAGNOSTIC.png.
