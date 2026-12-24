# G13 combined walkthrough actual review — 2026-12-25

**Review evidence only; no production release or full photorealism/interaction sign-off.** Exact combined source and protected preview commit `7969ff1bb8d75d60ad97caf82e36a1812dde9bb2`, direct rollback `a15303e0e5876cbb33396b6bc8e7b200a3401098`. Exact protected preview deployment was READY; preview is pinned to the source commit, not this docs-only record.

## Source and build
44/44 focused source tests, ambient Google/Vite TypeScript noEmit passed. Full suite after preserving both original seat and new wardrobe revision callbacks: 259/260; sole existing external package westCornerReviewRoute hash mismatch remains unchanged, no exterior changes. Successful prepare-map and exact Vite build, 1,773 modules, 10.99s Vite step. Viewer chunk SHA-256 `73058a367faad1cf4ebf6f85c769fca2f308033da2e7f1513b89145dc7708534`, index `9c0097c425aa07f71c971c7fc5584477b83c4f3032101dc9700c5efd190455db`. All original five source refs and switches documented in integration report; independent source review completed.

Local actual checks used same exact distribution, real Intel Iris Xe ANGLE/D3D11, Chrome independent processes, 1280x720 DPR1, Noon, Walk and selected G13 only. Exact relevant asset bytes/SHA verified from distribution and each required HTTP200 response completed with expected length before action; this is not proof all other assets finished decoding or settled. No media, Maps or outside requests. No other units or production changed. Bounded individual tests; no blind retries. Screenshot and state read timeouts recorded as HOLD, never inferred control-handler failure.

## Actual controls

### G13 Kitchen
Initial wider room/adjacent 23-asset gate yielded 22 complete, only dining chair absent; stopped before input after93.804s, nine pending, no runtime or local network errors. Report SHA-256 `9dc493040f28521f85c26a27028711cf11d592825775b17964f85a28d73f24aa`.

Approved stationary semantic-only follow-up verified 22/22 exact required kitchen/adjacent resource identities excluding only dining chair, one unrelated picture frame pending at readiness. Matched actual camera at x/z (-6.41,-0.40), heading64.8°. Both controls were visible, enabled, initially false. Trusted opens observed:
| Input | Before | After | Measured browser event dispatch queue | Harness host click return |
| --- | --- | --- | ---: | ---: |
| Open fridge | Fridge closed, freezer closed | Fridge open, freezer closed | 52.1 ms | 406 ms |
| Open freezer | Fridge open, freezer closed | Fridge open, freezer open | 1.1 ms | 1,228 ms |

Both labels and independent aria-pressed states verified; camera unchanged. Observer samples showed first label transition at315.1ms and second136.7ms from observer setup, not click→paint. One actual image of open fridge, closed freezer/cavity, clipped at right by fixed camera and existing HUD. PNG SHA-256 `569184e7c32d620adb1efe518121ccec3aeac92627cb929d1be7df40239b3879`. The both-open capture and closing/restore cycles were not reached before bounded174.663s, despite both semantic opening states observed. No full combined open visual, trajectory/duration, actual leaf collision, accessibility keyboard, or restoration PASS. Report SHA-256 `e5af08cf8bb41bfde7640f8a03d760a76353f76df66b03b16d089d0260ec567e`.

### G13 Bedroom1
Initial 37-room asset gate only13 complete and12 pending, report SHA-256 `f79b8b3f0252394304841ec9fd9154515514389b1045321c334cfd4014cde5c4`. Narrow stationary 11 exact required nightstand and oak/teddy maps complete, exact prior camera and both controls enabled, but optional pre-action screenshot timed out; no click. Report SHA-256 `e6a5104c789cbc316f27ac891f76f070b2b8f65ac92a5fa470cb461d0f3b54d2`. Approved corrected action-first attempt to avoid losing controls to capture delay; same exact11 assets and camera. All four trusted independent operations observed:
| Input | Result left / right | Browser event dispatch queue | Host click return |
| --- | --- | ---: | ---: |
| Open left | open / closed | 2.7 ms | 262 ms |
| Open right | open / open | 19.2 ms | 16,135 ms |
| Close left | closed / open | 1.7 ms | 376 ms |
| Close right | closed / closed | 3.9 ms | 23,675 ms |

Exact selected button labels and aria-pressed states; same camera for all actions. Both-open screenshot timed20s and did not invalidate already measured semantic observations. Closed-state clean image captured after operations, visible closed wardrobe and soft bedding, prior matched camera x/z(-9.72,2.31), heading137.8°, FOV72, 1280x720 HUD retracted. PNG SHA-256 `9c43c2dce70d6334426368ba8dee3d3eb07c56f259f5ac833b83b950f0a561c8`; exact bounded114.115s report SHA-256 `0da8edd8205d874e794756bc23fbd4aad244ff8a7928350de504ec73f2165aad`.

**Stationary independent wardrobe semantic PASS only.** Open-state picture/visible content, actual intermediate mesh trajectory, full room settled collision, pedestrian safety challenge, keyboard cycle and physical mobile remain HOLD. Bed accessories outside the targeted gate may still have been pending. The earlier source geometry and collider tests cannot replace these actual gates.

## Visual evidence
| G13 view | Actual targeted asset gate | Observation | Report / image SHA-256 |
| --- | --- | --- | --- |
| Lounge | 6 exact shared oak/linen maps complete; other props pending at readiness | 38.504s bounded clean HUD-retracted picture, same prior a153 actual eye/direction/FOV70, x/z(-6.30,.60), heading-59°, 1280x720. Clearly rounded seat/back/arms/base, not the previous solid block silhouette; full room and realism still owner review. | Report `4c8c34cae9c7fc63393c3f023e6f9d9507567cee6a1a5002be92f9ddb69c985e`; PNG `fc862c2f9634b1e768002fb06b68f44755a27d4f35e878604521f481c51c1f31` |
| Bedroom1 | 11 exact selected nightstand + materials | See action-first closed image: extra loft pillows, textured blue foot throw, closed oak wardrobe; same a153 pose. | Above |
| Bedroom2 | 8 exact nightstand/teddy texture paths | 40.927s bounded clean candidate-only picture, source x/z(-3.20,-.10), heading12.8°, FOV72, 1280x720. Extra pillows and throw visible; prior exact a153 bedroom2 image unavailable. Bedroom2 original wardrobe unchanged. | Report `de2b070f7ad303513ebd05e248ff9960c57442eb3d146ba1ae74185ce733469c`; PNG `eae3850d89d46f423d617f6b4efb7caa4e2e0f97e4533d8f426f78aa1d62f028` |

### Bathroom
Direct G13 bathroom preset route genuinely entered and rendered; exact3 adjacent toilet, vanity and towel-rail asset responses complete. Actual walk-adjusted rendered eye (-4.261,1.55,2.864), FOV76, marker(-4.26,2.86) heading-124.8 degrees, no runtime/local fetch errors. Four unrelated exterior context requests were pending at gate, no other-unit navigation. Screenshot timed20s after106.653s bounded despite actual camera observation. Report SHA-256 `011f39763c9ca8d59c15375db3458f20477a64522e5ed302d5aecabc561d0adc`. Actual shower appearance/egress, route button traversal and bath rollback arm remain HOLD; direct route access only, not an actual shower photo.

Prior a153 actual successful seat Sit/Stand, locked translation, silent TV channel and original camera restoration were separate baseline evidence. New sculpted sofa preserved exact source colliders and source tests, but this focused actual visual pass did not repeat seating/TV, navigation between rooms or walking movement. New source review does not imply actual integrated seat/TV regression PASS.

## Responsiveness
Observed main-thread/automation delays are still significant, including trusted wardrobe host click waits of 16.135 and23.675s and aborted screenshot/evaluation gates. Native event dispatch queue once an event arrives can be much smaller, so click-return delay alone is not a UI handler attribution or full input-to-paint metric. Earlier separate worker-canvas proof established architecture feasibility, not a deployed speed solution. Keep exact backed-up source as review; next work must qualify performance and complete actual visible transitions/restoration, clean open/closed captures, movement/collision, keyboard and touch, then owner visual review. No speed improvement, physically surveyed furniture, photorealism score or release asserted.
