# Bronze3 V5 — partial-furnishing reference convergence, actual HOLD

26 December 2026 GST. Review-only; predecessor `11c27f9979a40c37c1e8667549e724b3fc7bf722` (actual shell-only kitchen detector PASS). Exact immutable Git rollback branch `backup/pre-bronze3-partial-reference-11c27f9-2026-12-26`. No production, render appearance, model, geometry, exposure or user-visible changes.

## Provenance and preregistration

- Five prior private source ZIP outer SHA-256 values, CRCs and all 86 listed members verified. Exact original V4 partial kit, 38 original active meshes / 5,148 opaque triangles, matched the prior calibrated diagnostic base's material-grouped geometry; 1,691 source shell polygons, closed entry and two idealized panes (assumed VLT .88) unchanged. This is the partial diffuse approximation of the media/kitchen/sink/hob/vanity geometry, not a fully furnished or measured building. The earlier 5 mm and 10 mm prospective horizontal receiver positions and five clear patch-ray receipts matched both exact source points without new geometry.
- Earlier Radiance partial-diffuse ab3/ad1024 → ab4/ad2048 simultaneously varied bounces and samples: kitchen weighted daylight factor (DF) 6.83324% → 7.27750% (6.10462% relative to later); living 9.52608% → 9.91507% (3.92322%). Cabinet front relative changes 21.84% / 18.56%, so neither cabinet nor deep spaces is accepted.
- Original octree includes absolute scratch paths. Rebuilt once from the byte-identical original ordered eight RAD source members and retained fixed eight-probe order; pinned pyradiance 1.3.1 official wheel matched archived SHA-256, bundled Radiance 6.0a rtrace binary matched prior original binary digest. Deterministic one-thread command `-I+ -h -n 1 -u- -ab {ab} -ad {ad} -as {ad/4} -aa 0 -lw .0001 -ov`. No geometry or optical adjustment. Each run normalized its RGB against exact same-run exterior reference, weighted .265/.670/.065.
- Dry-only private pretest included exact RADs/probes, prior receipts, executable source and pinned wheel, 26 members; no-solver validation confirmed exact manifest, eight positive finite rows, weighted prior calculation, invalid/nonfinite rejection and comparator. Planned steps: exact AB4/ad2048 replay, AB4/ad8192, AB5/ad8192, then AB5/ad16384 only if at least one target passed bounce gate. Independent per-target gate required both weighted and all normalized RGB changes ≤3% for fixed-ad bounce and ≤2% for fixed-ab sample; exterior per-pair ≤1%. Stop first substantive failure; no post-result relaxation. No partial Cycles run until solver reference independently converges.

## Actual bounded results

| Stage | Kitchen weighted DF | Living weighted DF | Actual solver seconds | Gate |
|---|---:|---:|---:|---|
| AB4/ad2048 replay | 7.27750164% | 9.91507052% | .496 | PASS; all eight original raw rows byte-for-byte identical |
| AB4/ad8192 | 6.93134462% | 9.47827879% | .693 | PASS prerequisite; old vs higher division settings varied 4.9941% / 4.6083% weighted, so old reference not independently sample-converged |
| AB5/ad8192 | 7.30310556% | 9.75900652% | .780 | FAIL strict fixed-ad bounce gate both targets |

AB4→AB5 at the same ad8192: kitchen weighted relative change 5.09045%, RGB 5.45449 / 5.01007 / 4.39877%; living weighted 2.87660%, RGB 3.13999 / 2.81210 / 2.44706%. Living weighted alone is under 3%, but its red channel is not. No target qualifies. Exterior relative change was 0.047607% at AB4/ad2048→8192 and zero at AB4→AB5; every source digest remained identical and zero stderr. Total actual rtrace elapsed 1.969 s, one CPU thread, no paid processing. Stop before AB5/ad16384. No claim of converged conditional furnished reference or full daylight parity. Previous shell-only PASS remains separate.

## Exact reversible recovery

Private pre-run packet 9,408,838 B, 26 source/runner/tool/receipt members: SHA-256 `a324b84997d5bb05e888866ce72ba95eea510960e71054cdbce6f23667fb8705`.

- Exact actual replay package including rebuilt octree, raw, stderr and receipt: `35dc1a662acb5660b74a58b69afee1cca8973bccfa1d027524d3a3fcd898c65b`.
- Exact AB4/ad8192 raw/receipt: `7e6c8c23a3d22fc43424029b1c920beca9658a5b9cc4ac8fd8280c97c0b0d03e`.
- Exact AB5/ad8192 failed bounce raw/receipt: `32b6af649fc9dab001232f36890201dcb1cbb5d89c7c6adbd545bb841bc49c5b`.
- All archives passed CRC and per-member hashes after separate private Library roundtrip; actual stage receipts checked before progressing. Private archive identifiers, source coordinates, source geometry and raw proprietary assets not published. Reverting exact predecessor restores documentation state; original apartment and production untouched.

## Next conditional diagnostic (not executed)

Do not rerun the stopped sequence blindly or loosen the gates. First isolate sample convergence of the existing higher-bounce AB5/ad8192 against a preregistered AB5/ad16384 with the same source, exterior, ordering, solver and flags except ad/as. Require ≤2% weighted and every RGB channel (independent target) before testing higher bounce. If at least one target qualifies, compare AB6/ad16384 to AB5/ad16384 at fixed divisions, require ≤3% weighted and every normalized RGB channel; then independently check AB6/ad32768 at fixed AB6 for ≤2% sample convergence and exterior ≤1%. Preserve stage-by-stage recovery and stop first failed gate. These are proposed distinct bounded cases, not proved convergence. Only once a target qualifies under separately checked sample and bounce convergence may the matched analytic-world Cycles detector use that target, with prior shell/optical calibration and detector-size check. Keep cabinet/deep spaces HOLD, no site lux/beauty/exposure claims, no public or aesthetic changes.
