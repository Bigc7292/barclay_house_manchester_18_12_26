# Bronze3 partial diffuse reference — actual LW-only sensitivity HOLD

26 December 2026 GST. Review-only. Preregistered dry predecessor `1a34ceefa8bb418e131ffeece8182334f12f4280` preserved at `backup/bronze3-weight-dry-1a34cee-2026-12-26`. No app, geometry, lighting, exposure, aesthetic or production modification.

## Actual run

One bounded one-thread free rtrace invocation after exact restore and ten dry checks. All 39+3 prior manifest entries and nested manifests rechecked. Exact pinned Radiance binary, source, octree, eight ordered probe rows, optical/closure assumptions and same exterior normalization unchanged. Prior implicit -lr default verified by exact binary as -10 Russian roulette; explicit -lr -10 default output byte-identical. Candidate only changes ray-weight limit .0001→.000030517578125 (displayed 3.05e-05) at fixed AB5, ad16384, as4096, aa0, -u-, -lr -10. Return 0; no stderr; elapsed 3.716034 s; input digests unchanged.

| Probe | Archived baseline DF | Actual candidate DF | Weighted difference relative to candidate | Maximum normalized RGB difference |
|---|---:|---:|---:|---:|
| Kitchen | 7.087453% | 7.471349% | 5.138248% | 5.369520% |
| Living | 9.480798% | 9.882598% | 4.065732% | 4.320698% |

Exterior RGB exactly unchanged. Ordered eight finite positive rows valid. **FAIL:** both target weighted and channel gates exceed preregistered 2% threshold-stability criterion. No sample, bounce, cabinet/deep, daylight reference or Cycles qualification. Stop after this sole run. This is actual sensitivity to the chosen minweight at fixed AB/AD/AS, not a measurement of effective ambient division counts, or proof that the current upstream source's cap is identical in the older pinned binary.

## Recovery

Exact pretest package SHA-256 8dd42f511574400adf79038b154a54e203c06785d96cd11575fae2ab6f246fa7. Exact actual ZIP SHA-256 `a65209b95d2a64e9dd144506218fb4ba630acb1397ea8361f670e5d5226d2ec4`, 2,599 B, raw/stderr/receipt and manifest; recovered bytes identical and every member verified. Receipt SHA bbd9a0e46a292f5532d750ae1ca3184e39a0cb4edeaaf99f84ea9c03524cea6c; raw SHA c44fb3b7c63ec254357f0b9dc12c484594b7f73ac62b7978d5303affc6b7d661. No private source coordinates or assets published. No paid processing.

## Next distinct conditional diagnostic (not executed)

A separate fixed AB5/ad16384/as4096/-lr -10 lower-weight half step .000030517578125→.0000152587890625 could establish actual threshold stability with all other flags, binary, source/order and normalization fixed, using independently archived current raw as comparator. Require <=2% weighted **and every RGB** per probe and exterior <=1%, preserving pre-run and per-stage recovery; stop if neither target qualifies; no relaxation. If a probe meets this threshold, separately isolate fixed-adequately-low-LW sample convergence, then same-AD bounce convergence <=3%, independently and with new actual receipts; no Cycles reference until these gates pass. No arbitrary increase in lighting or exposure. This is a proposed bounded next step, not a solved case.