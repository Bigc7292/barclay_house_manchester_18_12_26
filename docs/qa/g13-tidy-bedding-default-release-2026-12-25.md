# G13 accepted tidy V4 bedding default release gate

Baseline exact public main c543559825e4bea83464e51e55299376ec348edc,
remote backup review/rollback-main-c543559-2026-12-25 verified same SHA.
Accepted G13 preview docs head 5f5e23c9cce5b850d2e2a27e69e47aab8a3d1ebb.
Candidate cf3f2934656bc5f0f5597417846522f9d39d9109 on isolated
review/g13-tidy-bedding-default-2026-12-25. No production change.
 
Only exact g13_bed1/g13_bed2 IDs can receive the accepted padded
geometry, with exact 836,852B SHA-verified packed assets for each and
same five decoded, dimension-validated source maps. Compared with
accepted source, public asset tree and g13BedroomStyleReview.ts are
byte-identical. Previous frame, runner, mattress, colliders, transforms,
material settings preserved; no new geometry for other units.
Default active for LowerGF scene from ordinary all-unit entry onward
including direct G13. Strict raw initial flag g13PaddedBeddingReview=0
rolls back both beds; malformed/duplicate and superseded experimental
flags fail closed, no old rejected style activated. Both geometry
blobs and full texture set must arrive before adopting visible padded
geometry (rather than rendering partially loaded replacement). Network
or verification failure keeps old bedding. No external fetch or new
provider, other units/exterior/native maps unchanged. 
6/6 exact CPU tests passed (asset hashes, quilt and protected indexes,
closed welded topology, geometry/texture cache error handling, owner
allowlist, raw flags, source gate). TypeScript with existing
google.maps ambient declaration passed; plain lint has baseline missing
Google ambient types, unchanged. Full ordinary production build passed;
approved side-rear/native assets rebuilt exact original hashes.
Existing unified renderer and point-loop vendor source unchanged.

## Actual default and rollback proof

Exact candidate cf3f293 production dist on physical Intel Iris Xe
Chrome D3D11, 1280x720. Disposable browser, local only, no paid jobs.
Ordinary lowergf&unit=all&preset=lgf_all&walk=0, no bedding flag,
trusted Unit G.13 then Bedroom1/2 room navigation, clean HUD and four
real wheel events zoom FOV72 to51.580292; exact same eye/direction as
accepted preview. Both runtime points and unified output active
throughout, 164 HTTP200, pending0 and zero request/page/shader errors.
Exact owner/fabric markers g13_bed1,g13_bed2, 7 extra asset fetches.
Ready5.403s, settled12.908s. First independently completed no-flag
G13 capture ready7.754s, settled13.218s; later G12 selector timing
harness error fixed without changing source.

Against accepted preview same-camera full screenshots (921,600 pixels):
Bedroom1 room and close both zero changed pixels.
Bedroom2 room4,503/close9,999 changed pixels, max29/30 channel levels,
localized almost entirely to animated canal water through window,
isolated tiny raster edge differences elsewhere; visible bed/frame/
throw/pillows, walls and room furnishings unchanged (diff heatmap
visually inspected). No claim whole-frame exact across independent
water animation phases. Prior independent first run yielded bed1 zero
again and bed2 only4,497/9,950 water pixels.

Explicit rollback g13PaddedBeddingReview=0 same actual all-entry,
same camera and unit selections, stock bedding marker and no padded
fabric marker, zero extra padded asset requests, total157 HTTP200,
pending0, errors0. Ready2.990s settled6.610s; both faster renderer
paths remain active. Actual old blockier pillows/duvet visibly restored,
same frame/throw. G13 room comparison default versus rollback
changed64,237 Bed1 and28,520 Bed2 pixels including authorized bedding.
These independently loaded timings are observational, not causal
performance claims. Raw browser closed and local server terminated.

Representative other-unit protection: trusted Unit G.12 Bedroom1
and Unit G.11 Bedroom in both arms, same eye/direction/FOV.
G12 changed11,539 pixels principally moving canal water and minute edge
ties, G11 changed7,424 pixels only moving water (max channel6); inspected
heatmaps show original Gothic bed/linen unchanged. Source strictly
excludes every G11/G12 owner, including unvisited G12 second bed. No
claim other new beds approved or shipped. Full screenshot hashes:
- default Bed1 room 9ad85b85d56646ce79a99f00c1609346c0bd19ccdd34c523bfffa6e62c659b6a
- default Bed1 close d049fcfb814597b997258144587a4d3fda2c59eb033a0bdca566a3875c062174
- default Bed2 room 80e02515da0a9a299b330cd949c5ac6e6406e5e219ff872a125566aaa3d42c4e
- default Bed2 close 9a7b1ec84c9904a2a856649d823c635e5185747b457c86059ae421bca2187e6f
- G12 before/after b712b76262409abeaee976323a0b72e87db6b961142f0e976d402f18f82b7618 / 78819b49fd1b3711bb57adf556c64316e6a04809d9227424fd9acff504265ff5
- G11 before/after e10f4ae4ff5c2bd55f3fcb6d42e65e2acd1b06aae4f2da3c3b47f2bd103160ce / 8aecde6bc96aca70fd3b6c0cbf6154cffc57048ae849ed3e37ae29730ab5a480
- rollback Bed2 close f73ca6ecd2818ace0a44bc927a1140bdb00741f4eb6037403c5637f674c89f65

Decision: approved G13 bedding default and explicit rollback PASS,
matched actual acceptance and representative other-unit protection.
Root owns release, no main push/deployment. Existing seating bug
outside scope.
