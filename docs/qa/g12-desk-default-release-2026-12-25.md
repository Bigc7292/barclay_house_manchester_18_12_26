# G12 Bedroom2 scoped desk collision default release

Exact public baseline ea3f5c50f7deaca4a38831667e6faae5116c6491;
verified remote backup review/rollback-main-ea3f5c5-2026-12-25.
Exact proven opt-in source 03aa930fa0cbd6163795e9b32b40eb73fecffb9f,
docs-head dd91e08e5d72314da41862be497662cbc69414ef on
review/g12-bed2-desk-obb-2026-12-25. Clean source candidate
23603d47392e486319ba798bac98b72cc266bd7b.
Only three source/test files plus this document changed from public
baseline; all G13 bedding/renderer, prior G12 dining/wardrobe fixes,
exterior/maps, other room layouts, global/local collision radii and
actual triangle rays unchanged. No QA observer, avatar, planner or
alternate build in production tree. Source desk guard exact tested
function; only new raw initial search default policy. Independent
g12DeskTopObbReview=0 disables this fix while retaining prior two.
Malformed/encoded/duplicate flags fail closed, existing shared and
G12 passage policy required. Unknown geometry/scale/shear fallback
original conservative world AABB. No visual geometry movement.

Exact source GLB SHA d67cdb8f405852ccc35993860b054c387cd72489b74c077032c65cd2ce3f353c,
Top primitive 239 vertices/1089 indexes, exact slot
AssetSlot_g12_bed2_desk anchor[-1.124,-.7,.022], yaw1.7295, exact_box.
Old AABB center[-1.124,.022] hx.3495770/hz.5610727; new OBB same center
hx.525/hz.27/yaw1.7295; exact height bounds [-.42,.05]. Remaining
primitives, real rays and actual walking clearance unchanged.
Prior source fixture demonstrated old AABB planner no route whereas
top-only OBB yields28-node route; source-only evidence, prior robot
sampled trace no actual old-AABB penetration and no actual measured
old single-step collision claim. Clean release CPU tests exact source
vertices/fit, source-only deterministic corner scan at .30/.34/.36
with original world box blocks while OBB allows clear moves, other
desk boxes unchanged, unknown transforms reject; no QA dependency.
15 focused CPU tests, TypeScript with existing Google ambient type,
full ordinary production build pass. Approved native and side-rear
geometry hashes unchanged; production bundle exact desk/G12/G13 and
fast renderer markers, no observer markers.

## Actual ordinary-default and independent rollback

Private observer-only Vite build pinned exact clean source hash
12cafae7eab0dc6799fef9ae0f705369e2a9530c3b2fd448b4a1ca138ee102c8.
Production dist built separately, never deploy QA dist. Actual genuine
Chrome Iris Xe normal Dollhouse All Units→trusted G12 overview→Walk
with no G12 fix flags, only private observer query. Continuous trusted
keyboard/pointer input, no teleport. All five room circuits return
PASS, all source actual scope markers correct:
- Bath arrival16.836s, return18.063s; storage arrival24.114 and return
  26.942s; Bedroom2 organic arrival33.149s actual camera
  [-.59404022,.85,-.80723114], floor-.7, radius.30, continuous Walk;
  actual return38.883s camera [1.32543287,1.55,3.31890995], floor0.
  Previously no planner candidate; now actual access and return PASS.
- Bedroom1 arrival46.085s, full return63.730s, both native E-operated
  wardrobe leaves opened65deg each separately and closed.
  Broader prior opt-in both-simultaneous interior visible proof
  retained at dd91e08; new default run did not repeat simultaneous
  interior certification. Bedroom2 wardrobe approach remains HOLD.
- Living arrival67.759s, return77.861s. Kitchen no actual path
  candidate, Sit→Stand timed out6s—separate existing HOLD.
- Entire run77.973s, 326 input observations, 405 native poses,
  15 observed real collision blocks, 164 local requests, zero
  recorded page/asset HTTP errors. No global clearance reduction.
- Live exact G12 desk OBB confirmed center[-1.124,.022], hx.525,
  hz.27, yaw1.7295; G13 desk Top untouched. Prior G12 wardrobe OBB
  unchanged and dining center2.98/1.22 active.
- Separate explicit desk-only rollback representative actual
  ordinary route, same trusted overview and Walk,11.721s errors0.
  Exact old Top AABB restored center[-1.124,.022],
  hx.3495770147776165/hz.5610726577568896, scoped OBB absent.
  G13 desk same, prior wardrobe OBB and dining2.98/1.22 retained.
  No attempt to force old known no-candidate route. 
- Closed both browsers/server, GPU released. Archived private
  observer overlay outside tracked tree.

Private actual evidence SHA256:
default ledger F5561A04BB14615D30E286EE0B21A2B0089D3DB4993F3CF885D80DCE38B268AB,
trace B77F58A4AF96BCF33C021F4F0E573AD198603DBD790255B5092A1C178827D49F,
Bedroom2 arrival CD55B17B8987D161F1ADB6561B834EB0B853C7BABEFBA133EBB67111E536A3F8,
Bedroom2 reverse entry CAC066AFCECAE4B9E257D3460B7291C2A7D214762E86ABCEA9676DCED1A1487E.
Rollback ledger 7A9BE21DD577B8F8C9D312D0575FD41D8C094B913CE65883AC4B2F629AAF474E,
trace 2100BB314714EEB203AAA65010DAC704E71CF5959294DEC1A6540EE6194B2C71.

Decision: exact desk-only default correction, ordinary verified
Bedroom2 access/return and independent actual rollback PASS.
No full apartment functional completion claim. Root owns release,
no main/deployment.
