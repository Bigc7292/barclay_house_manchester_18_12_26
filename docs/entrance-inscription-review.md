# Entrance review from the colour markup

- Closed reference: `?space=building&preset=entrance&tod=noon&lintelReview=1`.
- Historic photo reference: add `&entranceReference=1`. The Entrance dock
  states that stair depth is illustrative. Switching these states does not enter
  a room or alter a live navigation/egress path.
- Without the review flag, Building, the normal Maps asset, Google Original,
  apartment views and basement stay as before. Share carries both active flags
  in Building only. Revert this commit to return to the earlier lettering-only
  review; omit the flag to return to the untouched ordinary model.

## Markup inventory

| Marked region | What the 3D review does |
| --- | --- |
| Cyan at top | Separates the upper transom frame, groove strips and horizontal casing from the lettering lintel. The closed interpretation retains the existing divided glazing; historic adds the visually reconstructed diamond cames shown in the archival detail. |
| Cyan jambs and crosspiece | Models layered inner reveals, narrow molding and a leaf-motif strap border. The exact original project BARCLAY HOUSE glyph mesh is placed below the glazing; no replacement font, backlight or spelling change. |
| Pink pillar axis | Models two pilaster shafts, stepped faces, small upper capitals and pendant carving in relief. Sculptural wear and iconography are not reproduced as scanned originals. Pink dots are instructions about location, not a decorative pattern. |
| Cyan at bottom and dark-blue/orange interior marks | Models a weathered threshold. Historic view alone opens a bounded doorway and shows a recessed stair-and-landing interpretation of the old photo. A local cut through the inherited solid face and crossing slab is necessary to see the modeled void. No colored handrail or blue bar is inferred. |
| Foreground obstruction | No traffic light, post, signs, coloured strokes or reconstructed crowds added. |

[ManchesterHistory photo 4](https://manchesterhistory.net/manchester/tours/tour7/barclayhouse4.jpg)
is the archival detail behind the owner markup. The [existing front elevation E05B](https://docs.planning.org.uk/20210803/27/QKTOMYBCKT600/goza3b6sv2a2q83u.pdf)
confirms surround proportions and lintel/transom order. [Gerald England's July 2025
photo](https://www.geograph.org.uk/photo/8144686) shows closed doors, but not
their exact modern finish, transom cames or stair depth. The models are
reconstructions from visual evidence fitted to the project opening, not measured
versions of today's entrance. No reference photo is used as a baked or projected texture.

Two separate generated GLBs use the ordinary core format; existing data remain
in each variant's BIN prefix. Two shallow mold lines break the inherited upper cap visually, without cutting its
original stone. Only the historical option edits the aperture and inherited slab,
with new cheek walls, treads and a rear landing. The review assets have separate
128-view, exterior-only AO slices with exact traversal/count verification. The
ordinary visibility index, shared binary, ordinary Building model and Maps GLBs
are not overwritten by the review generator.

Run `npm test`, `npm run lint`, and `npm run build`. Inspect matched Entrance
and slight oblique views for the closed and historic versions. Confirm that
letters are legible, the open stair shows no former wall or pale floor slab
across the opening, and both versions leave adjacent windows and arches alone.
