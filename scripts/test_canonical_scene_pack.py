import os,json,unittest
from pathlib import Path
from canonical_scene_pack import repack,verify_pair,SNAPSHOT,INPUTS
from canonical_scene_parity import asdoc,pack,sha,body
class TestPack(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  p=Path(os.environ['BH_CANONICAL_PROOF_DIR']);q=Path(os.environ['BH_PACKED_PROOF_DIR'])
  cls.src={k:(p/f).read_bytes() for k,f in [('canonical','canonical-scene.glb'),('native','native-scene-proof.glb')]}
  cls.out={k:(q/f).read_bytes() for k,f in [('canonical','canonical-scene-packed.glb'),('native','native-scene-packed.glb')]}
  cls.snapshot=json.loads(SNAPSHOT.read_text())
 def test_deterministic_canonical_and_native(self):
  for kind,want in [('canonical','56aee66a7e8bf4ced035b88e3e6e819a24117f760ce941f8b72a1e85768a0da7'),('native','ee7dd4eac0f87da8281a371f3a41f087b022b646e499971b9e3d14960dec393f')]:
   got,r=repack(self.src[kind],kind);self.assertEqual(got,self.out[kind]);self.assertEqual(sha(got),want)
   self.assertEqual(r['dedupImagePayloadBytes'],6384933)
   a,ab=asdoc(self.src[kind]);b,bb=asdoc(got)
   self.assertEqual(a['materials'],b['materials']);self.assertEqual(a['textures'],b['textures']);self.assertEqual(a['samplers'],b['samplers'])
   for i,x in enumerate(a['images']):
    self.assertEqual({k:v for k,v in x.items() if k!='bufferView'},{k:v for k,v in b['images'][i].items() if k!='bufferView'})
    self.assertEqual(body(a,ab,x['bufferView']),body(b,bb,b['images'][i]['bufferView']))
 def test_full_frozen_world_geometry_and_material_snapshot(self):
  r=verify_pair(self.out['canonical'],self.out['native'],self.snapshot);self.assertEqual((r['triangles'],r['visibleMeshNodes'],r['primitives']),(149335,105,122))
 def test_tampered_or_wrong_input_fails(self):
  b=bytearray(self.src['native']);b[-1]^=1
  with self.assertRaisesRegex(ValueError,'wrong frozen'):repack(b,'native')
  with self.assertRaisesRegex(ValueError,'wrong frozen'):repack(self.src['native'],'canonical')
 def test_packed_material_drift_rejected(self):
  d,b=asdoc(self.out['native']);d['materials'][17]['pbrMetallicRoughness']['baseColorFactor'][0]=.2
  with self.assertRaisesRegex(ValueError,'snapshot drift'):verify_pair(self.out['canonical'],pack(d,b),self.snapshot)
if __name__=='__main__':unittest.main()
