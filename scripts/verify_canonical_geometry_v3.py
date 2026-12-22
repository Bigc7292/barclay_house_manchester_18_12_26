"""Independent packed v3 pair decoder; no renderer/network."""
import argparse,json
from pathlib import Path
import canonical_scene_parity as p
A=argparse.ArgumentParser()
A.add_argument('--canonical',type=Path,required=True)
a=A.parse_args()
root=p.ROOT
manifest=json.loads((root/'docs/canonical-geometry-v3-pack-manifest.json').read_text())
snap=(root/'docs/canonical-geometry-v3-snapshot.json').read_bytes().replace(b'\r\n',b'\n')
assert p.sha(snap)==manifest['fullParitySha256']
r=json.loads(snap)
c=p.read(a.canonical,manifest['canonical']['sha256'])
n=p.read(root/'public/hybrid/canonical-review/native-scene-v3-packed.glb',manifest['native']['sha256'])
cd,cb=p.asdoc(c);nd,nb=p.asdoc(n)
attrs=dict(p.BASE_ATTR);attrs.pop((25,2));attrs[(55,0)]=['TEXCOORD_1']
g=p.geometry_equal(cd,cb,nd,nb,p.BASE_UV,attrs)
assert g==r['geometryParity']
assert (g['triangles'],g['visibleMeshNodes'],g['primitives'])==(155053,141,157)
assert not g['degenerateLocalFaces']
v2=json.loads((root/'docs/canonical-geometry-v2-snapshot.json').read_text())
previous={x['name']:x for x in v2['geometryParity']['primitiveSnapshot'] if x['name'].startswith(('Rear E9 glass bay','Rear E10 glass bay','North wing short return W-F3','East reentrant W-F2-39 glass','East reentrant W-F3-37 glass'))}
current={x['name']:x for x in g['primitiveSnapshot']}
assert len(previous)==34
for k,o in previous.items():
 for field in ('triangleCount','worldTriangleSha256','indices','position','normal','allCanonicalAttributes','allNativeAttributes','canonicalMaterialSha256','nativeMaterialSha256'):
  assert current[k][field]==o[field], (k,field)

for path,h in r['inputLocks'].items():p.read(root/'public'/path,h)
print('PASS full exact v3 geometry/material/accessor snapshot, five source locks')
