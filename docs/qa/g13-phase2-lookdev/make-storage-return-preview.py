from pathlib import Path
import json,hashlib
home=Path.home();old=home/'bh-g13-gaussian-adjacent-face-preview';new=home/'bh-g13-gaussian-storage-return-preview'
new.mkdir(exist_ok=False)
p=home/'bh-g13-depth-proof'/'adjacent-storage-west'/'export-proportional20-25'/'g13-geometry-initializer.ply'
hsha='41b20cf60305be60c073b8f0bba3094aa7104230640a51014899aa69156954e3'
assert p.stat().st_size==9745700 and hashlib.sha256(p.read_bytes()).hexdigest()==hsha
meta=json.loads((old/'cameras.json').read_text());meta.update(scope='local observed adjacent opaque bath wall and bounded storage-west pre-door return seed, untrained; no new capture',ply_sha256=hsha,count=143313)
(new/'cameras.json').write_text(json.dumps(meta,separators=(',',':')),encoding='utf8')
h=(old/'index.html').read_text().replace('G.13 observed adjacent-wall detail preview','G.13 observed storage-return detail preview').replace('Observed adjacent wall + 3cm seed (untrained)','Observed bath wall and storage return + 3cm seed (untrained)').replace('140,339 depth-derived splats from the same 56 training-only views, including 6,630 disjoint observed keys on the bounded adjacent opaque bath-facing wall. Geometry/color untrained; no invented surfaces or new capture. Other context gaps remain.','143,313 depth-derived splats from the same 56 training-only views, including previously accepted bath-facing wall and 2,974 additional observed keys on the bounded storage-west pre-door return. Geometry/color untrained; no invented surfaces or new capture. Other context gaps remain.').replace('140,339 observed-face untrained splats','143,313 observed-return untrained splats').replace('140339','143313')
assert '140339' not in h and '140,339' not in h
(new/'index.html').write_text(h,encoding='utf8')
previous='C:/Users/Alfa/bh-g13-depth-proof/adjacent-bath-north/export-proportional20-25/g13-geometry-initializer.ply'
s=(old/'serve.mjs').read_text().replace(previous,p.as_posix()).replace('5377','5378');assert previous not in s
(new/'serve.mjs').write_text(s)
s=(old/'verify-parser.mjs').read_text().replace(previous,p.as_posix()).replace('30ad6ab5a049bb162e5b9886182452fc8770d1645b532fa64ba774752d44dd8e',hsha).replace('140339','143313')
(new/'verify-parser.mjs').write_text(s)
