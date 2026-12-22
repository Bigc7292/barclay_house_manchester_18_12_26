# EXT-2026-12-22-002 – East re-entrant E1 single-bay review

**GO for isolated review only. NO-GO for replication, E2/E3, staging promotion or production.** One provisional historic-photo-informed / drawn-existing W/F3/37 window prototype in the formerly blank east re-entrant skin. Current installed finish/grid cannot be confirmed by an unoccluded 2026 photo. No other bay or new lower opening added; no as-built or Condition-2 claim. Prior entrance V3 stays available at loopback 5376, unchanged. [E1 Canal Noon](http://127.0.0.1:5377/?space=building&preset=canal&tod=noon&model=project&externalReview=1) and [E1 Canal Night](http://127.0.0.1:5377/?space=building&preset=canal&tod=night&model=project&externalReview=1) are local-only, no Vercel deployment. Orbit toward inward wall and zoom; the outward East angle naturally occludes the prototype behind the wing.

## Phone-viewable evidence (actual render only)

![Matched baseline and E1 inward low-angle Noon and Night, with crops of single prototype window](e1-acceptance-render-only.jpg)

The above render-only comparison deliberately excludes source images/drawings; it is suitable for private authorized review. Actual 2020 Crime Impact Statement APM0309.20 p8 Pic5 (local crop `east-reentrant-e1-2026-12-22/crime-impact-pic5.png`) provides direct historic photographic evidence of the windowed diagonal inward plane, industrial glazing and row arrangement. Drawing support: 2018 Scheme Windows 12982-301-A / Window Schedule PD Rev D p5, 2020 E08-C existing and 67-D proposal and January 2026 12982-05-A EXISTING elevation. Source dimensions 3110 × 2080 mm W/F3/37. The actual photo shows broad industrial glazed rows; screenshot shows one 5×3 gridded study, not all those rows. Current photo is occluded; relative head/sill alignment, exact mullion profile, 110mm reveal, 70mm projecting sill, closed hopper state, coating and lighting are inferred. No adjacent bay count/shape, continuous bands or hidden opening inferred. Existing front pillars and 24 principal rear groups unchanged.

## Scoped asset integration

Parent branch `ecc8cc62110534826a95b6da8f461158433e7be2`; remote main preflight `252c4517e5b141bf3dd29cc6f89ca5688635904f` checked via GitHub. Opt-in manifest replaces only add entry `/review-external-first/upper-exterior-registration-review.glb` with independent `/review-external-first/upper-registration-e1-review.glb`; source old asset stays immutable in repository. E1 SHA-256 `054b5de6f78b469cb9f4d0312a857a050aa60bad0be76ac3b1765e9338f09b28`, 6,687,656 bytes; original SHA `498cfc47f31dc1811e2df96984310157a7564d9d5a39e451efda8738258d75af`, 6,656,136 bytes. Manifest SHA `3148863772f46da489629aa4074091efd8a13308f8a069befae6f9ad4387bf56`.

Source mesh38 `Registered upper east blank massing skin - review only`, primitive0 removes exactly source triangles ordinals 4 and 5 (out of 8), retains 6 in order. Appended 192 triangles (+190 net): substrate 8, reveal 6, sill 12, frame 136 and glazing 30. Exact original binary prefix and existing node/accessor/bufferView/material/image/texture/sampler descriptors; old UV0/normals/roughness/AO unchanged. Single opening center asset X=2.711m Z=-8.160m and Y≈14.981m, provisional model registration not surveyed. SideReturns independent geometry gate: 404/404 perimeter samples, 15,251/15,251 projected aperture closure, 188 coplanar pairs / zero positive-area overlaps, zero wall inside opening; max wall residual 3.36e-8m. New regression tests independently confirm exact asset hashes, mask/index order, source binary/descriptor preservation, single W/F3/37 node family, 192 tris without degenerate geometry or UV0, and no duplicate triangle.

## Runtime and visual results

82/82 tests PASS, explicit existing Google ambient typecheck `tsc --noEmit --types google.maps,vite/client,node` PASS, Vite build PASS. All 502 existing compiled non-code assets byte-identical vs V3; sole added artifact E1 GLB. All 6 manifest entries exact SHA/size, all five protected asset hashes match both source and compiled. No Cline, production, Google Maps/key/flatteners, original GLB or sidecar changes.

Same-profile paired actual Chrome run (old V3 vs E1) Front and Canal Noon/Night, outward east oblique, Canal zoom, inward low-angle plus deeper zoom all hydrated `externalReview=ready` with 10 model responses, no runtime/model/shader errors except benign local favicon404. Single window visibly seated in diagonal, subtle recessed frame and sill edge visible in close Noon and simulated warm pane glow Night; no neighboring material change. Real photo comparison shows historic row but prototype intentionally does not fill adjacent bays. Fixed-camera RGB max-channel delta >2 at 1360×850:

| View | Noon | Night | Scope |
|---|---:|---:|---|
| Front | 92 | 1 | Sparse raster variation; no broad material/geometry change |
| Outward east oblique | 1 | 1 | Window occluded by wing |
| Canal | 781 | 791 | Confined to window bbox x584–613/y400–435 |
| Canal close | 1,560 | 1,576 | Window bbox and small shadow onto adjacent deck; no broad changes |

Iris Xe hardware (ANGLE D3D11) 1.2s rAF orbit: V3 59.59 FPS, E1 60.62 FPS; both PASS. 10/10 HTTP304 each repeat, 2,729 header bytes and zero payload retransfer. Today local machine slower, marker+2RAF 7.521s vs 9.055s one sample; no meaningful FPS regression evidenced, timing cannot establish hosted performance. Previous V3 runtime code unchanged and V2.1 pinch and G13 share were physically simulated PASS; E1 targeted actual visual/orbit only, no physical phone or native Maps claim.

## Evidence retained locally (private raw material not committed)

Sibling `REVIEW_EXTERNAL_FIRST_2026-12-22/viewergate-east-e1/` includes `candidate-e1-dist-asset-parity.json`, `e1-pixel-diff.json`, per-view heatmaps, paired raw actual screenshot/QA records `east-e1-paired-2026-12-22T14-08-53-823Z/qa-report.json`, and focused lower-angle/deepzoom `east-e1-inward-close-2026-12-22T14-11-10-021Z/qa-report.json`. `e1-render-only-noon.jpg`, `e1-render-only-night.jpg`, `e1-acceptance-render-only.jpg` are same-camera synthesized render-only comparison. SideReturns local private `east-reentrant-e1-2026-12-22/` retains full source evidence and geometry reports (`east-reentrant-W-F3-37-audit.json`, `east-reentrant-W-F3-37-mask.json`, `e1-independent-geometry-gate.json`, `independent-upper-gate-e1.json`, builder+verification scripts). No raw photos or PDFs in GitHub.

**Colin decision via Muse:** approve this single review geometry/lighting study as a useful starting prototype, or request changes to its proportion, frame, sill or material? Do not use approval to replicate it or infer E2/E3. Need unoccluded current evidence, E2 ground/loading separate, E3 west oriel/attic separate, approved 12982-14 Rev D, Material Schedule Rev B, 12982-2060 P5, native Maps parity, actual cellular handset, and explicit release sign-off. Main and rollback remain untouched.
