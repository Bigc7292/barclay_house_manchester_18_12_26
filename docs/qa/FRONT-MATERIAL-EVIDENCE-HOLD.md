# Barclay House: front material evidence gate

**HOLD a material change.** Exact baseline 84e62e7b1c61557b5ee015cef10c9c559176ae9f. No production, repository, render asset or model changes.

## Sources

- All 13 PDF hashes in MATERIALS_PACK.csv matched. D1 Rev A front PDF only calls out proposed roof finishes. D2 Rev C and September MS Rev D show sampled BBS Portland stone infill on targeted west works, Prata Dupla granite plinth and painted cast concrete. None grades historic street-front aged colour. January 2026 MS-A is superseded by missing April MS-B; 693648 cover Rev A/body Rev B is another case.
- Photo sources under applemaps_images_and_labels, all 1662×1239 without embedded ICC/EXIF:
  - front_left_full_elevation_slightly_tilted_to_avoid_construction_billboards.png SHA256 30b6ddc677db4cf6c5c2b86f5ca63077d1e03355324762dad6c8ef55a04d4261
  - front_right_elevation_slightly_tilted_to_avoid_billboards.png SHA256 ce0868c00fcb497a60da8d76695da2461f762a41552fd6d8e4c6234212fb57f6
  - mainentrance.png SHA256 6c35f21416480e98f951a5190ec4a155e1267ebfbea8bdaad5e7dc0c60e1bf90
  - arch_front_close_up.png SHA256 cf1fe8b5adbe59a8e4cc3bfee136f0e17847ec9f1b5fa6dcc90bc94f1ecfa133

## Narrow test area

First-floor belt ledge soffit above the first street arch right of the entrance, not the portal cornice, protected shoulders or upper faience. The entrance angle locates the darker interrupted underside and joints. The arch close-up corroborates generally darker recesses, not the exact same surface patch; wide shots only confirm the continuous band. Shadow from complex projection, soiling and exposure are inseparable across the supplied screenshots. Archived actual standalone Noon/Night comparisons in docs/canonical-geometry-v2-independent-qa/paired-noon.jpg and paired-night.jpg already show rendered band shading; the photos and A/B geometry are not camera/lighting matched. These are v2 predecessor 03b7cbd local renders, not a new rerender or native Maps validation.

Actual stage and native packed v2 GLB both use HERO_cornice node 2 / mesh 2 primitives 0/1 comprising Portland_stone.001 and MAT_Facade_Limestone: local X -0.300 to 37.835 m, Y -0.300 to 5.763 m, TEXCOORD_0 only. No separately named local soffit or face-to-photo registration. An adapter scoped only by the material or cornice name would alter the wrong areas; mapping the image darkness now risks double-baking shadows.

## Material verification

- Stage/plain SHA bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4. Native v2 packed SHA 14d9dde36f0815a13ab9ef4ae02cc51bcc958b178c6322079234d3157e29354a. Both verified from locked Git objects, no checkout changes. Canonical pack 506ae9fc193d41ab931308013da118b4b33d45f4fdb7a509c08d8f783c71dece per manifest only.
- Lower limestone slots 0/1/19 base-color factor identity in stage, [0.945, 0.96, 0.98, 1] in native; corresponding normal descriptors unchanged for these slots. Different material factors are not calibrated display RGB.
- Upper faience native slots 10/11 separately use [0.77,0.746,0.7,1], texture 38, no normal, roughness .71 versus stage texture 11/14, normal strength .11, roughness .59. Keep distinct. No changes to the four pale A/B carvings, glazing, roof, normal, roughness, UV0 or AO.

Reopen only after a second identified view of the same ledge across changed light, or a neutral documented close-up of this same patch. Establish exact target faces in both consumers; then test subtle inferred patina with a narrow base-color-only intervention, protected buffer identity and matched local Noon/Night and native A/B. No global tint, no copying photo pixels into the model, no installation or compliance claim.
