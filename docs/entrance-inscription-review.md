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

## Evidence held for a separate detail pass

The supplied ornamental reference sheet is a composite guide, not an independent
survey. Its entrance lion-mask is a tall, roughly four-fifths-as-wide-as-high
block front, with a visibly recessed mouth, rounded muzzle, and waved mane
against a squared corbel; use it as a front-appearance lookup, not a measurement
or a depth estimate. It also differentiates crossed torches with a wreath,
the larger winged eagle/griffin-like centerpiece, and the little fan/rosette.
These historic upper motifs are not RB monograms. No new upper sculptural
reconstruction or lion likeness is claimed from this branch.
