# Private shell trusted-walk acceptance follow-up

This note extends the generic Stage 1 native-plan robot contract. It does not publish the owner's geometry, exact plan coordinates, evidence screenshots, source or private fitted layout. Actual screenshot and full observer ledger are held separately in the private workspace.

## Distinguish physical arrival and automated precision

The private shell's first live walk verified native entrance movement, an entrance leaf opened and closed from a safe stance, and physical access across interior functional areas. Its test was bounded at 150 seconds. At a narrow destination the trusted keyboard test repeatedly overshot by a fraction of a metre because a short key hold produced several RAF movement increments; the destination was physically approached in the native samples, but a separate intended screenshot and subsequent reverse path/other door were not completed. The route/door ledger must remain partial/HOLD, not a completion claim.

Use an adaptive test goal, not a modified collider:
- All real actions are trusted Playwright pointer drags and keyboard down/up events. Observer poses and boxes are read-only.
- Candidate navigation points come from analytic box planning only; the production/shell native runtime still enforces swept wall, furniture, door and mesh ray tests.
- Keep body radius, eye height and solver unchanged. Use goal tolerance only to classify a legitimate human standing region, explicitly checking actual room polygon membership; no teleport.
- A short waypoint tolerance is not required if the next safe analytic segment is reachable. Stop and replan from the actual pose if the next native movement blocks; never retry forever.
- Reduce time spent aiming at tiny positional residuals and log bounded trusted pulses, net/actual sampled movement and blocker IDs. Record screenshots on each completed intended stance; no screenshots count as proof of opening absent geometry.
- Doors are real native leaf actions with clearance and sweep checks. Test sequential entry close, bathroom open, bathroom traversal, return, bathroom close. An actual blocker or missing view remains HOLD.
- Distinctly record near fixture, observed actual fixture geometry, interaction open/close, and round trip. Shell proxies cannot certify sofa sitting, wardrobe contents, fridge/freezer operation or finished shower use.
- Repeat on final detailed fitted assets. Source-only footprint adjustments may pass reachability and still fail real collision, visible object fit or a hinge sweep. Require actual unchanged native collider behavior.
