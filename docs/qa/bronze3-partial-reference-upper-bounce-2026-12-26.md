# Bronze3 conditional furnished daylight: higher-sample reference gate

Date: 26 December 2026. Isolated QA documentation only; preceding exact reference convergence checkpoint `216fd50e98f20331d1d47df8c86b229dcda7720c` retained as the immutable base and backup branch. No production or model changes.

## Method and recovery

The archived exact prior pretest, passing replay and failed higher-bounce reference were restored with all 26 + 4 + 3 source members independently verified. The matched replay octree, eight ordered probe locations, exact source RAD inputs, conditional diffuse material approximation, assumed VLT .88 and exterior normalization were unchanged. Pinned pyRadiance 1.3.1 wheel and rtrace/oconv binary hashes verified. New independent pretest 39 manifest members verified and archived, fresh download byte-identical; seven dry gate tests passed.

Only a single-thread, bounded approved first case ran. The registered sequence was AB5/AD16384 (AS4096), then if eligible AB6/AD16384, then if eligible AB6/AD32768. The denominator is the later normalized daylight factor; evaluate each target's weighted and all three normalized channels, with fixed-AB sample change <=2%, same-AD bounce change <=3%, exterior change <=1%, independently qualify targets through all stages. Stop at any failed prerequisite or if no targets remain. All actual stage evidence including exit, raw numeric output, empty stderr and receipt archived, independently restored byte-identically and manifest verified.

## Actual results

| Probe | Prior AB5/AD8192 DF | Actual AB5/AD16384 DF | Weighted relative change | RGB relative changes | Result |
| --- | ---: | ---: | ---: | --- | --- |
| Kitchen | 7.303106% | 7.087453% | 3.042738% | 3.321011 / 2.978990 / 2.544379% | HOLD |
| Living | 9.759007% | 9.480798% | 2.934442% | 3.184241 / 2.869347 / 2.572446% | HOLD |

Actual single-thread elapsed 0.750s; no stderr; all pretest source hashes unchanged; exterior relative change 0.021541%, within 1%. Neither target passes the strict fixed-AB sample gate; no independently qualified target. Stop before AB6 or any Cycles detector render. This is an illustrative conditional reference, not evidence of site lux or visual quality. Shell-only earlier probe results remain separate.

## Next possible evidence

Hold the current furnished reference. If further testing is justified, pre-register a separate bounded AB5/AD32768 vs actual AB5/AD16384 fixed-bounce sample comparison (all RGB and weighted <=2%, exterior <=1%). Only independently qualifying targets can advance to a same-AD AB6 bounce comparison (<=3%) and final AB6 sample check, each requiring new exact recovery and stop-on-failure. Do not relax thresholds, repeat earlier failed gates blindly, brighten the scene, alter source geometry/optics, or run partial Cycles with a non-converged reference. No cabinet/deep-zone claim, paid processing or release authorization.
