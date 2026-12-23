from pathlib import Path
import json,hashlib
home=Path.home();old=home/'bh-g13-gaussian-density3cm-preview';new=home/'bh-g13-gaussian-adjacent-face-preview'
new.mkdir(exist_ok=False)
p=home/'bh-g13-depth-proof'/'adjacent-bath-north'/'export-proportional20-25'/'g13-geometry-initializer.ply'
hsha='30ad6ab5a049bb162e5b9886182452fc8770d1645b532fa64ba774752d44dd8e'
assert p.stat().st_size==9543468 and hashlib.sha256(p.read_bytes()).hexdigest()==hsha
meta=json.loads((old/'cameras.json').read_text());meta.update(scope='local observed narrow adjacent opaque face seed, untrained; no new capture',ply_sha256=hsha,count=140339)
(new/'cameras.json').write_text(json.dumps(meta,separators=(',',':')),encoding='utf8')
h=(old/'index.html').read_text().replace('G.13 denser 3cm Gaussian detail preview','G.13 observed adjacent-wall detail preview').replace('3cm dense seed (untrained, proportional width)','Observed adjacent wall + 3cm seed (untrained)').replace('133,709 depth-derived splats from the same 56 training-only capture views, using a 3cm voxel grid and proportional tangential width. Geometry/color untrained; comparison candidate for observed edge detail, not a fix for missing surfaces.','140,339 depth-derived splats from the same 56 training-only views, including 6,630 disjoint observed keys on the bounded adjacent opaque bath-facing wall. Geometry/color untrained; no invented surfaces or new capture. Other context gaps remain.').replace('133,709 untrained 3cm splats','140,339 observed-face untrained splats').replace('133709','140339')
assert '133709' not in h and '133,709' not in h
(new/'index.html').write_text(h,encoding='utf8')
s=(old/'serve.mjs').read_text().replace("C:/Users/Alfa/bh-g13-depth-proof/density3cm/export-proportional20-25/g13-geometry-initializer.ply",p.as_posix()).replace('5376','5377')
(new/'serve.mjs').write_text(s)
s=(old/'verify-parser.mjs').read_text().replace("C:/Users/Alfa/bh-g13-depth-proof/density3cm/export-proportional20-25/g13-geometry-initializer.ply",p.as_posix()).replace('91946f29644ca5a8aa06a3c0276e481165b91fd8627e4633cdc746918b9a5a7f',hsha).replace('133709','140339')
(new/'verify-parser.mjs').write_text(s)
