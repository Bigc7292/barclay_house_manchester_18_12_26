# Typical two-bed soft-furnishing recovery (24 Dec 2026)

Review only. Base `e727dfc0e8ca35cb963ab3d84c31d543e690a9c1`. Enable with exactly one `twoBedSoftRecovery=1` query parameter in the typical two-bedroom viewer. Off/absent/duplicate leaves the live placement and rigid throw unchanged, including its existing fallback. This candidate has not been deployed.

## Scope

Port the previously measured upholstery from `ed81ce14980bc5bd9891e318e74677bb57ee8720` (not a cherry-pick). The actual Sofa_01 asset and normalizing loader are identical to the prior measured version; current manifest retains its live [2.98, 0, -0.08] position, facing -X. Only the three scatter cushion placements and the two procedural throw cubes are replaced in the opt-in path. The continuous folded throw follows the actual seat and apron, not the oversized target box, and uses the existing instance-local navy textile. The geometric reference is the existing licensed Sofa_01 donor, not an invented furniture specification.

Fitted decorations are hidden pending load and are shown only when the actual normalized Sofa_01 donor loads with expected fitted dimensions and exactly one matching mesh. No unrelated legacy geometry or fallback sofa is hidden by this gate; alternate or failed model loads receive no unmeasured add-on decor. No asset, external geometry, lower-ground scene, input controller or collision code changed.

## Evidence

- 9/9 focused tests, including the original plant/explicit replacement tests, canary strict parsing, donor identity/envelope, folded sheet bounds, normals, texture UV and 1,152-triangle indexed connectivity.
- New test uses actual tracked Sofa_01 glTF positions and indices, reproducing loader uniform fit and bottom-center normalization. The donor fits ~1.65726 x 0.84 x 0.69394 m, not nominal target width/depth. All 3,075 cushion vertices within donor top projection; deepest seat contact is 7.59 mm, under the 8 mm contact gate. 304 throw top rays minimum positive clearance 4.72 mm; 304 front rays minimum positive clearance 18.45 mm; exactly 19 unsupported vertices within last 2 rows of the hanging hem. No throw ray-confirmed intersections with the donor.
- Full source typecheck passed with installed ambient Google Maps types explicitly included (`tsc --noEmit --types vite/client,google.maps`); default repository lint already fails missing the Google ambient namespace and is not altered here.
- Still required before visual sign-off: matched settled desktop/mobile living-room crops, check real donor loading/alternate and section behavior, check sofa/cushion/throw relationship and plant/coffee table, and compare G.13 unchanged. Do not claim photo realism or release from these source/geometry tests.
- Rollback: remove review query flag or revert this isolated commit; live deployment and original assets remain untouched.
