# 30-layout tool and skill register (planning-only checkpoint)
25 Dec 2026, 15:56 GST. Colin explicitly approved all recommended skills/tools, then instructed "dont do anything accept plan n organise currently". Four agent skills were installed in Windows Codex before the pause, verified SKILL.md hashes. Three non-skill toolkit repositories were staged separately at exact source SHAs. No skills invoked to generate plans; no dependencies built or run, no new layout modelling, no application integration, no paid job. Existing live site unchanged during installation.

| Tool / skill | Source / pinned commit | Licence | Role / state |
|---|---|---|---|
| house-plan-designer | https://github.com/ZWD11/house-plan-designer/tree/dd5a61070ea0a251fb13a141cd9a282be36fd292 | MIT | installed Codex skill root; HouseSpec candidate generation; no China-specific MEP design |
| floorplan-to-3d | https://github.com/avinoamaj/floorplan-to-3d/tree/d3ab6c108e9b8c4c5860fae8af10bf02a2e4bf2c/codex/floorplan-to-3d | Apache-2.0 | installed Codex skill; approval/hash-locked source overlay and uncertainty |
| architectural-concept-design | https://github.com/Mhrnqaruni/ai-agent-skill-architectural-concept-design/tree/93c3d79e296c1674136edfdf85ca67751c08e797/skills/architectural-concept-design | MIT | installed skill; independent reachability/door swing/furniture collision/area checks; not generator for existing unit layout |
| planwalk | https://github.com/MrPawelCz/planwalk/tree/fa1a280a2c017a3a4c04ee47d8763ac493a594ef/skill/planwalk | MIT | installed skill; independent schema/GLB and structural check; own viewer does not collide with furniture; not final robot |
| PlanTo3D | https://github.com/23f2005639/planTo3D/tree/a837076f73a1eb86204932b5535452daeb1be67e | MIT | source staged only; vector PDF / Blender light baking research, not replace dynamic lighting |
| recast-navigation-js | https://github.com/isaac-mason/recast-navigation-js/tree/8a2ece9f8b4947fcb328e17c7ac76c41744021b3 | MIT; underlying Recast Zlib | source staged only; pre-build pathfinding from actual geometry with visitor radius |
| Khronos glTF Validator | https://github.com/KhronosGroup/glTF-Validator/tree/40a561dad1bfaee4f1adbcb3d0fb0718fdf6b200 | Apache-2.0 | source staged only; validate each GLB; visual fidelity still separate |

Skill checksums (SHA256 SKILL.md bytes):
- house-plan-designer f882351a38f58ecb1354a3b5e4b65bf9d08b54b631b64d128f1b938d25022582
- floorplan-to-3d 54e16edcfe223ce05510819b95bdde68bfd566baa61fa00183637fddce13bd54
- architectural-concept-design 6f0a4c3b975b2d06f8d6c11a0685e829c2563cd1415b62640311f3effee1ed5b
- planwalk b7cc1187ab11b4f2ec21435a1740b1811bb6fd0b2a3670acac3fc16b0888583f

Local toolkit manifest `TOOLKIT-MANIFEST.json` records installed and source-only states. Original licences remain with source; review dependencies/embedded asset licences separately before commercial use. Repo plans/photos copyright and permission remain a separate issue. Do not run third-party skills against private property data until code/dependency/security review and approved pilot. Skills available on next Codex session; this does not imply they were installed in every agent host.

Actual data access: handover Markdown present in user Downloads and Library; exact named photo/unit ZIP and coloured-plan ZIP not found in checked Downloads/Desktop/Documents/home/workspace, nor exact path on the Dot cloud computer. Muse's referenced workspace is not currently accessible. Request user provide ZIPs or authorized shared link. No new modelling. 
