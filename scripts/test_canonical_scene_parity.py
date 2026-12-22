"""No renderer/network. Immutable source, exact output and synthetic mutation gates."""
import json,os,unittest,copy,struct
from pathlib import Path
from canonical_scene_parity import asdoc,pack,build,verify_against_snapshot,sha

class TestParity(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  p=Path(os.environ['BH_CANONICAL_PROOF_DIR'])
  cls.c=(p/'canonical-scene.glb').read_bytes();cls.n=(p/'native-scene-proof.glb').read_bytes();cls.r=json.loads((p/'canonical-parity-report.json').read_text())
 def test_geometry_and_material_snapshot(self):
  g=verify_against_snapshot(self.c,self.n,self.r)
  self.assertEqual(sha(self.c),'1460d91b5250769564cd5c6b1fb995a1b302e1644b2b04182b21554adb0f4b79')
  self.assertEqual(sha(self.n),'091f9aa070727ecb2652617fb1ad2b83105e50ed8190a13b86967e907e2e4421')
  self.assertEqual((g['triangles'],g['visibleMeshNodes'],g['primitives']),(149335,105,122))
  self.assertEqual(len([x for x in g['primitiveSnapshot'] if x['name'].startswith(('Rear E9 glass bay','Rear E10 glass bay'))]),24)
  self.assertEqual(g['degenerateLocalFaces'],[{'node':6,'name':'Window_01_frame','primitive':0,'ordinals':list(range(10))}])
 def test_missing_rear_window_fails(self):
  d,b=asdoc(self.n);i=next(i for i,n in enumerate(d['nodes']) if n['name']=='Rear E10 glass bay F4 B06');d['scenes'][0]['nodes'].remove(i)
  with self.assertRaisesRegex(ValueError,'visible node set differs'):verify_against_snapshot(self.c,pack(d,b),self.r)
 def test_changed_native_mesh_vertex_fails(self):
  d,b=asdoc(self.n);p=d['meshes'][55]['primitives'][0];a=d['accessors'][p['attributes']['POSITION']];v=d['bufferViews'][a['bufferView']];bb=bytearray(b);o=v['byteOffset']+a.get('byteOffset',0);struct.pack_into('<f',bb,o,struct.unpack_from('<f',bb,o)[0]+.01)
  with self.assertRaisesRegex(ValueError,'unknown retained attribute drift'):verify_against_snapshot(self.c,pack(d,bb),self.r)
 def test_native_material_drift_fails(self):
  d,b=asdoc(self.n);d['materials'][17]['pbrMetallicRoughness']['baseColorFactor'][0]=.01
  with self.assertRaisesRegex(ValueError,'snapshot drift'):verify_against_snapshot(self.c,pack(d,b),self.r)
 def test_wrong_native_triangle_count_fails(self):
  d,b=asdoc(self.n);p=d['meshes'][55]['primitives'][0];d['accessors'][p['indices']]['count']-=3
  with self.assertRaisesRegex(ValueError,'index bytes drift'):verify_against_snapshot(self.c,pack(d,b),self.r)
 def test_matched_but_wrong_scene_still_fails(self):
  def remove(b):
   d,b=asdoc(b);i=next(i for i,n in enumerate(d['nodes']) if n['name']=='Rear E10 glass bay F4 B06');d['scenes'][0]['nodes'].remove(i);return pack(d,b)
  with self.assertRaisesRegex(ValueError,'snapshot drift'):verify_against_snapshot(remove(self.c),remove(self.n),self.r)
 def test_repeat_generation_from_frozen_inputs(self):
  c,n,r=build(Path(os.environ['BH_CANONICAL_PUBLIC_DIR']),Path(os.environ['BH_CANONICAL_EAST_NATIVE']))
  self.assertEqual(c,self.c);self.assertEqual(n,self.n);self.assertEqual(r['geometryParity'],self.r['geometryParity'])
if __name__=='__main__':unittest.main()
