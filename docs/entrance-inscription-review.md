# Entrance inscription review

Open the isolated Building review with
`?space=building&preset=entrance&tod=noon&lintelReview=1`.
Normal links, Google Original, the Maps project layer, roof and apartments stay
unchanged. Sharing retains the flag only in Building. Remove the flag to compare
the production entrance with the same camera and lighting.

[ManchesterHistory photo 4](https://manchesterhistory.net/manchester/tours/tour7/barclayhouse4.jpg)
clearly shows BARCLAY HOUSE on the stone just below the glazed transom.
The [existing front elevation E05B](https://docs.planning.org.uk/20210803/27/QKTOMYBCKT600/goza3b6sv2a2q83u.pdf)
establishes the same transom/lintel/door order; [Gerald England's July 2025
street photograph](https://www.geograph.org.uk/photo/8144686) corroborates the
broad order but not current fine leadwork or the steps. No reference photos are
embedded in the model. No architectural measurements, reconstruction of the
old steps or changes to transom, carved surrounds, joinery or door opening are implied.

The generator uses the identical original BARCLAY HOUSE glyph mesh and material.
Nine placement rays verify the flat existing lintel between the door and transom.
The old plaque is retained in the same mesh slot, reduced and parked inside the
existing stone. All model buffer bytes and material records are unchanged; only
the lettering and plaque transforms differ. The type is naturally small at a
wide phone view; zoom rather than lighting the inscription artificially.

The generator rebakes only the Building review's own exterior AO row using the
ordinary 128-view method. It requires identical mesh counts/order and writes
`heritage-lintel-visibility.bin` alongside the optional GLB. The ordinary
visibility index and shared binary, including every apartment entry and byte,
are not written. The original model and Maps assets are not modified by the review.

Run `npm test`, `npm run lint`, and `npm run build`. At matched Front,
Entrance and slight oblique angles, check text legibility, no upper duplicate,
and no adjacent opening/glazing change. Compare a 390px phone view where practical.
Do not judge old stair or actual glazing condition from the review. Rollback:
remove the query flag, or revert the isolated feature commits.
