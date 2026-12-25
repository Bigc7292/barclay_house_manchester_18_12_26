# Preview-only Lower GF combined renderer candidate

Manual PREVIEW build branch based exact main 3ba01e3 and previously
verified combined renderer source cb99f9a87de0143c068568ca23b4f571d50b3a43.
No application renderer source changes in this preview commit. Existing
normal build remains stock; preview-only script runs original prepare-map
then Vite with child-process BH_LGF_UNIFIED_OUTPUT_REVIEW=1, never saves
a persistent Vercel project/environment setting. Script rejects Vercel
production and unknown environment. Branch vercel.json buildCommand
is explicit preview script; existing review/** automatic deployment
disabled policy and immutable cache headers unchanged. Root must deploy
manual preview, never promote it to production.

User review route on resulting preview host:
`/?space=lowergf&preset=lgf_all&tod=noon&model=project&unit=all&walk=0&lgfRuntimePoints=1&lgfUnifiedOutput=1`
or Building with same explicit two flags, then Interiors→Lower GF.
No localhost restriction in actual tracked query/guard; preview host
can use exact strict flags. No-flag or either explicit 0 path remains
stock for that feature. Hardware supported desktop initial all-floor
only. Typical/Building/native Maps unregistered and not changed by
runtime scope. Private QA capture overrides, phase synchronization,
point-dispose and program trace hooks never shipped.

Full local repository review build (prepare-map + Vite) passed.
Approved side/rear cache asset exact original SHA256
de38ef62b3d23a52389722be90d3f02f4a9fd341e74a8d01a5f3fd56906c4f26;
canonical native SHA dd6e5eea3ccf3f5acaa354ce59d86c0e1b2254e7833e2be340797011ec7caea1.
All14 production JS chunks EXACT SHA same as prior reviewed cb99f9a
build, transformed vendor marker present in review, absent ordinary
default build, private QA marker count0. 15/15 focused tests and
ambient TS passed. No tracked generated asset modifications.

Actual output-only same-loaded-scene exact screen/HDR parity PASS,
first real full Dollhouse mirror 4480ms→41.8ms with duplicate variant
compilation eliminated, all source assets/handles present. But actual
true-stock POINT-light frame blocked >20s, so full production-stock vs
combined visual proof remains HOLD; initiating runtime point loop has
only tiny physical A/B equivalence proof. Existing Sit from Walk
lounge entry failed to reach Stand in BOTH arms, not proven regression.
No default/global app release claim, typical HOLD. Preview for owner's
review, reversible and no source/main deployment change.
