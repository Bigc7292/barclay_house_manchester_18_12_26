# Bronze3 partial diffuse reference — fixed-weight half-step PASS (threshold only)

26 December 2026 GST. Review only; no geometry, lighting, optics, exposure, application or production changes. Parent `3cee923ed0f1ba4b031a3d2aa04512967deaf207` preserved at `backup/bronze3-weight-sensitivity-3cee923-2026-12-26`.

Exact previous package and actual raw restored, with 8+3+39 nested manifest entries verified. Dry checks 10 passed. Exact pinned rtrace binary, octree, eight probe rows/order, normalization and existing closure/optical conditions fixed. Native binary -defaults differs only at limit weight, 3.05e-05 to 1.53e-05. Candidate command retains AB5, AD16384, AS4096, AA0, -lr -10, -u-, -n 1 and changes only .000030517578125 to .0000152587890625. One bounded actual free CPU solver invocation finished in 4.325037 seconds, exit 0, no stderr, inputs unchanged after, no active solver remains.

| Probe | Prior weighted DF | Actual weighted DF | Relative weighted difference | Maximum normalized RGB difference |
|---|---:|---:|---:|---:|
| Kitchen | 7.471349% | 7.502368% | 0.413457% | 0.512887% |
| Living | 9.882598% | 9.922382% | 0.400952% | 0.497708% |

Exterior RGB unchanged exactly (0% relative). Both target probes PASS required <=2% weighted and each normalized RGB relative to later candidate, exterior <=1%. This is threshold stability only, not a sample, bounce, deep room, reference daylight, or visual/photorealism qualification. Bedroom, bath, entry and oak surfaces were recorded but were not target qualification probes. Stop after this one run.

Next distinct conditional step: keep the independently tested lower LW fixed, AB5 fixed and original same scene/sky/probe row order, -lr -10, AA0; compare a separately prereviewed AD32768/AS8192 sample against the exact new AD16384/AS4096 raw. Check whether sampling is effectively limited using upstream source as hypothesis (not a proved count for this binary); require <=2% weighted and every channel per target, exterior <=1%. Follow only on a qualified sample result with a separate same-AD bounce sensitivity <=3%, exterior <=1%. No Cycles/brightness/site estimate until reference independently qualified; no scaling of the source or further paid processing.

Exact private preflight archive SHA-256 `acbad234a91972ee3358eb0e0eab2ee5353e837d87deaa95775d9c3b00d7e69f`, 10,047,904 bytes, six members plus manifest; actual archive SHA-256 `335677febe25a574991676cb0a1b102c2eaa5867a85330d77d2ed007d0519c96`, 2,519 bytes, three members plus manifest. Both independently recovered exact byte for byte, SHA-256 and CRC/member manifest checked. Runner SHA `1119de3f91cc2be9aa16b16c698aa4459c46cb7be4ea6cc0e7eb1fe1dba5dbf2`, actual receipt SHA `1b2bf386c5ae5f15d78b2edac7435f1b2cda43768b0b4d095de2d548395c7b14`, raw SHA `d774a804ab81f1a06524e181f5e7fc7ae3f1ef0a1c4cfa26ec67161a55c6528f`. No private source coordinates, private asset contents or library identifiers published. Release not authorized.