# Barclay House: open entrance and annotated front details

The protected Building view has one exterior model. Open
`?space=building&preset=entrance&tod=noon&model=project` for the close entrance, or
change the preset to `front` for the complete frontage. The former `lintelReview`
and `entranceReference` URL fields are ignored and stripped from links; old bookmarks
retain their Building camera. The Maps overlay, original Google imagery, ordinary
Maps GLBs, apartment models, and basement are not part of this change.

## What the annotated corrections change

| Pins | Project change |
| --- | --- |
| 1–2 | Original low, simple disks are replaced by two modeled oval RB & Co. cartouches near the outer arch crowns, with leafy surround, lobed relief and local stone placement. The outlines are reference-fitted, not scanned. |
| 3–6 | Four projecting inboard keystone tips end under the continuous stone ledge; the two outer peaks and nearby projecting bay glazing are kept. The ledge is a real modeled stepped profile. |
| 7–9 | Three misplaced high stand-ins are removed from their original mesh instances. This is not a wholesale removal or reinterpretation of every actual carved panel on the frontage. |

The doorway uses the single open reconstruction from the close reference: carved
pilasters and pendant details, a separately framed geometric diamond transom,
BARCLAY HOUSE in the original glyph geometry below the glass, the threshold and
recessed stair and landing. No traffic post, marks, or other street foreground was
recreated. It is not a survey of the stair or verification of today's access.
These evidence limits live here, not in the Building UI.

[ManchesterHistory entrance photo 4](https://manchesterhistory.net/manchester/tours/tour7/barclayhouse4.jpg),
[cartouche photo 5](https://manchesterhistory.net/manchester/tours/tour7/barclayhouse5.jpg),
[existing elevation E05B](https://docs.planning.org.uk/20210803/27/QKTOMYBCKT600/goza3b6sv2a2q83u.pdf),
the supplied straight-on reference and the owner's marked pin images inform the
layout. [July 2025 street photo](https://www.geograph.org.uk/photo/8144686) corroborates
the broad surround and transom order, not the as-built stair. No source image is
embedded, projected, or packaged.

## Generation and verification

`npm run build` writes one Building GLB `public/hybrid/heritage-entrance.glb` and
one matching exterior-only 128-view AO slice. The generator preserves original
geometry buffers, uses isolated appended accesses and scoped node assignments,
and verifies the lighting row length against the exported traversal counts.
The ordinary Maps asset and the shared visibility index and binary (including
every apartment entry) are not written by this Building step. No former
closed-door/option-specific asset is preloaded or emitted by this step.

Run `npm run lint`, `npm test`, and `npm run build`. In Browser, check one
Building-model request for the current and old annotated URL, inspect Entrance
and Front/noon, count the two lower reliefs, four tucked tips and removed three
stand-ins. Verify no mode labels/controls are shown. Native Maps continues to
use its previous asset. Revert this isolated commit on preview to restore the
earlier entrance review workflow.

## Carved stone and faience detail pass

The supplied ornamental sheet and the straight-on frontage reference identify
separate carvings. They are a matching guide, not a material or depth survey,
and no reference photograph is projected, baked or packaged.
The supplied April 2025 street view corroborates both seated heads are visible
from the oblique entrance angle and confirms the three-plus-one panel order.

- The paired entrance corbels are separate reliefs on the existing pilaster
  caps. They replace the two small placeholder heads only. The silhouette uses
  a tall mane over a squared backing, projecting muzzle with a genuinely lower
  carved mouth, and recessed eyes under broader brows. The lower pendant,
  threshold, transom cames, stair, and original BARCLAY HOUSE lettering do not
  change. Both use the existing Portland-stone material. Front rays verify
  their carved faces clear the projecting returns while their backing still
  seats through the existing masonry.
- The three *central* upper motifs are the paired crossed torch/wreath plaques
  and the small separate fan/rosette, within the source façade's verified panel
  bands between window openings. These are not the three misplaced higher
  medallion placeholders removed in the earlier correction. Upper reliefs use
  the existing glazed faience material.
- The separate winged medallion belongs to the lower central panel between the
  two lower stacked windows. It is a visual reading of the crest, not an exact
  identification of heraldic species or surveyed sculptural depth. It does not
  replace either lower end RB & Co. cartouche.

The detail meshes nest in the single default Building asset. Verify Front in
neutral noon light, Entrance straight and slight oblique, then inspect the
upper and lower panel boundaries. The new reliefs should come from the facade
face, not hide adjacent glazing; existing access, room selection, and Share
remain as before. A release revert removes just this carving pass and restores
the previous single open Building entrance. The native Maps overlay, original
Google imagery, basement and shared visibility files are unchanged.

## Centring the upper carvings

Colin's marked April 2025 street view draws a purple centreline through the
middle glazing bay, not the lower entrance. Orthographic projection of the
model towards the street puts the central glazing mullion, rosette and lower
winged crest on the same façade-local U = −4.937 axis. The torches already sit
at U = −6.504 and −3.370, exactly 1.567 model units from that centre. The
entrance frame is centred separately at U ≈ −4.994; it does not move.

Front-normal ray samples of visible relief area centre both torches at
Y ≈ 13.090, versus a prior rosette centre near 13.150. Only the rosette lowers
by 0.060 model units to meet the same horizontal course, keeping its shape,
width, depth and material. Front rays confirm it remains on glazed terracotta, not glass.
The upper pair, lower crest, openings and stone course are unmodified.
Guides on the QA export are measurement aids only; the app has no new overlay.
These numbers are model coordinates, not a site measurement.

The broad right-hand generic pier formerly projected across parts of the
central glazing and made the otherwise centred group look off-centre. The
April 2025 elevation shows a matching pair of slender piers. Change the
continuous assembly, not just the spandrel: the builder removes the uniquely
selected 12 shaft and 12 cap triangles and adds matching restrained fluted
stone profiles in the two original masonry gaps. The shaft centres are
U = −5.72125 and −4.15425, symmetric about the existing bay gaps. Their
midpoint differs from the ornament axis by less than 0.001 model unit.
All original glazing vertices and neighboring trim are preserved; the
revealed glass is original model geometry, not a newly drawn opening.
Only this pair, the old right assembly and the rosette are affected.
Revert the pair and level commits to restore the 2f488b9 Building finish;
Google Maps, entrances, and interiors are not part of this release.

### Plain centre pier profile update

The blue markup identifies the two former fluted shafts; the red examples
identify the plain, broader neighboring style. In the source façade model
the central masonry gaps are each 0.3268 units wide; repeating the original
0.760-unit wide pier there would hide about 0.217 units of adjacent glazing
on each side. Keep the existing symmetrical centres, fit 0.304-unit bodies
with a flat 0.286-unit stone face and small perimeter bevels, and limit the
depth to preserve the adjoining window reveals in oblique views. A simple
rectangular head and foot replace the former sculpted/fluted profile.
No windows, ornaments, or façade centres move. These are modeled-fit
dimensions, not measured site dimensions. The finish change is confined to
the Building asset and can be reverted independently; native Maps is not
changed.

### Photo-registered central bay mouldings

The flattened central strips were replaced with the paired window reveals visible in
[Manchester History's facade close-up](https://manchesterhistory.net/manchester/tours/tour7/barclayhouse3.jpg).
The dark tooling lines and light shoulders are geometry, not painted bars. The two
returns follow the roughly one-quarter-opening width seen in the photograph, within
the existing model's .3268-wide stone gaps. The straight blocks above the carved
head remain plain, except for visible horizontal joints.

The tracing aligns the photo to the model at the ledge and at the two window heads
and sill rather than scaling the photograph uniformly. Individually placed course
joints, paired binding bands, stepped head moulding under the fan, and a restrained
course-to-course tint were fitted in the model's front plane. Relief depth and tiny
weathering details are visually fitted, not surveyed. No source photograph pixels
are included in the distributable model: reproduction permission was not verified.
Inspect the same Front/noon view and turn slightly to see the depth against the glass.
The shared Maps model and the remaining façade, lighting, controls, interiors and
basement are untouched. Revert this commit to restore the previous flat profile.

For the traced inserts only, a satin-glazed variant keeps the existing colour
map and geometry but lessens the inherited coarse normal detail. The slight
cooling and smoother specular response preserve the adjacent old masonry
tone without repainting it. Both authored seams and relief still shadow as
geometry. No new texture requests or changes to Maps or the bake layout.

### Remove broad intermediate overlays

The red marks in the supplied close-up select two inherited shaft-and-cap
forms moulded into the source **HERO_RB_cartouche** primitive, not the two
narrow moulded jambs beside the centre opening. Both were confirmed by the
matched render camera, on different offsets from the centre axis. Following
the April 2025 close-ups bay by bay identified five total exposed intermediate
boxes of that same profile. Each projects 0.22 model units beyond its wall.
The Building output omits exactly 24 shaft/cap triangles per intermediate
overlay, revealing the existing jointed masonry and window surrounds. The two
broad end corner bays and both projecting oriels are kept intact. The new
centre mouldings, glass and mullions, carvings, interiors and Maps are not
edited. Existing courses are indicative rather than a brick-for-brick survey.
Revert this commit to restore the broad overlays.
