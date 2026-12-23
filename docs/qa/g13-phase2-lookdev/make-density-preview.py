from pathlib import Path
import json,hashlib
home=Path.home();old=home/'bh-g13-gaussian-phase2-preview';new=home/'bh-g13-gaussian-density3cm-preview'
new.mkdir(exist_ok=False)
p=home/'bh-g13-depth-proof'/'density3cm'/'export-proportional20-25'/'g13-geometry-initializer.ply'
hash='91946f29644ca5a8aa06a3c0276e481165b91fd8627e4633cdc746918b9a5a7f';assert hashlib.sha256(p.read_bytes()).hexdigest()==hash and p.stat().st_size==9092628
meta=json.loads((old/'cameras.json').read_text());meta['scope']='local user-directed 3cm density seed proportional, untrained';meta['ply_sha256']=hash;meta['count']=133709
(new/'cameras.json').write_text(json.dumps(meta,separators=(',',':')),encoding='utf8')
h=(old/'index.html').read_text().replace('G.13 expanded depth coverage preview','G.13 denser 3cm Gaussian detail preview').replace('Expanded depth seed (not trained)','3cm dense seed (untrained, proportional width)').replace('74,958 provisional 3D splats sampled from 40 exact train-only depth and RGB captures (24 original plus 16 targeted).','133,709 depth-derived splats from the same 56 training-only capture views, using a 3cm voxel grid and proportional tangential width. Geometry/color untrained; comparison candidate for observed edge detail, not a fix for missing surfaces.').replace('74,958 depth-seeded splats','133,709 untrained 3cm splats').replace('74958','133709').replace('<option value="768">768 px wide</option>','<option value="640">640 px wide</option><option value="768">768 px wide</option>')
h=h.replace("returnMs:ms,elapsed:performance.now()-started,cameraPosition:camera.position.toArray()","returnMs:ms,elapsed:performance.now()-started,cameraPosition:camera.position.toArray(),raster:[renderer.domElement.width,renderer.domElement.height],geometryCount:renderer.info?.memory?.geometries??null,textureCount:renderer.info?.memory?.textures??null,jsHeapUsedBytes:performance.memory?.usedJSHeapSize??null")
assert '74958' not in h and '74,958' not in h
(new/'index.html').write_text(h,encoding='utf8')
s=(old/'serve.mjs').read_text().replace("C:/Users/Alfa/bh-g13-depth-proof/export-phase2-union/g13-geometry-initializer.ply",p.as_posix()).replace('5374','5376')
(new/'serve.mjs').write_text(s)
s=(old/'verify-parser.mjs').read_text().replace("C:/Users/Alfa/bh-g13-depth-proof/export-phase2-union/g13-geometry-initializer.ply",p.as_posix()).replace('48a959c04e650464580dad7a39944263bbc266a558cdcd581e38ff0742b69955',hash).replace('74958','133709')
(new/'verify-parser.mjs').write_text(s)
