"""Synthetic fixtures only. No actual layout, user data, or network."""
from pathlib import Path
import json,struct,tempfile,unittest
import numpy as np
from triangle_camera_gate import audit,file_sha

def quad(x0,x1,y0,y1,z):
    return [[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y0,z],[x1,y1,z],[x0,y1,z]]

def scene(path,nodes):
    b=bytearray();g={"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[]}],"nodes":[],"meshes":[],"accessors":[],"bufferViews":[],"buffers":[{"byteLength":0}]}
    for name,tri in nodes:
        a=np.array(tri,dtype="<f4");off=len(b);data=a.tobytes();b.extend(data);k=len(g["accessors"])
        g["bufferViews"].append({"buffer":0,"byteOffset":off,"byteLength":len(data)});g["accessors"].append({"bufferView":k,"componentType":5126,"count":len(a),"type":"VEC3"})
        g["meshes"].append({"primitives":[{"attributes":{"POSITION":k}}]});g["nodes"].append({"name":name,"mesh":k});g["scenes"][0]["nodes"].append(k)
    g["buffers"][0]["byteLength"]=len(b);j=json.dumps(g,separators=(",",":")).encode();j+=b" "*((-len(j))%4)
    path.write_bytes(struct.pack("<5I",0x46546c67,2,28+len(j)+len(b),len(j),0x4e4f534a)+j+struct.pack("<2I",len(b),0x004e4942)+b)

class Gate(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.p=Path(self.tmp.name)
    def tearDown(self):self.tmp.cleanup()
    def config(self,nodes,cameras=None,target_indices=(0,)):
        asset=self.p/"synthetic.glb";scene(asset,nodes);digest=file_sha(asset)
        cfg={"schemaVersion":"triangle-camera-gate-v1","assets":[{"id":"synthetic","role":"scene","path":asset.name,"sha256":digest}],"renderCeilingExcludedReason":"synthetic upright plane geometry only","views":[]}
        cams=cameras or [{"locationXYZ":[0,0,0],"targetXYZ":[0,0,3],"lensMm":18}]
        for i,c in enumerate(cams):
            p=self.p/f"stance{i}.json";p.write_text(json.dumps({"schemaVersion":"source-safe-camera-stance-v1","status":"PASS","assetHashes":{"synthetic":digest},"cameraLocationXYZ":c["locationXYZ"],"method":"synthetic safe eye check"}))
            cfg["views"].append({"id":f"view-{i}","camera":c,"rays":[80,45],"stanceEvidence":{"path":p.name,"sha256":file_sha(p)},"targets":[{"id":f"target-{j}","selectors":[{"assetId":"synthetic","nodeIndex":j,"expectedName":nodes[j][0]}]} for j in target_indices]})
        return cfg
    def test_clear_full_frame(self):
        c=self.config([("object",quad(-.4,.4,-.3,.3,3))]);r=audit(c,self.p);self.assertEqual(r["status"],"PASS_SAMPLE_GEOMETRY");t=r["views"][0]["targets"]["target-0"];self.assertEqual(t["visibleFraction"],1);self.assertEqual(t["inFrameUniqueVertexFraction"],1)
    def test_occluding_wall_proves_blocker(self):
        c=self.config([("object",quad(-.4,.4,-.3,.3,3)),("foreground partition",quad(-.5,.5,-1,1,2))]);r=audit(c,self.p);self.assertEqual(r["status"],"HOLD");t=r["views"][0]["targets"]["target-0"];self.assertEqual(t["visibleRayHits"],0);self.assertTrue(any("foreground partition" in k for k in t["foregroundBlockers"]))
    def test_partial_occluder(self):
        c=self.config([("object",quad(-.7,.7,-.4,.4,3)),("foreground partition",quad(-.8,0,-1,1,2))]);r=audit(c,self.p);t=r["views"][0]["targets"]["target-0"];self.assertEqual(r["status"],"HOLD");self.assertGreater(t["visibleFraction"],0);self.assertLess(t["visibleFraction"],1)
    def test_offscreen_visible_fraction_not_pass(self):
        c=self.config([("object",quad(2,4,-.4,.4,3))]);r=audit(c,self.p);t=r["views"][0]["targets"]["target-0"];self.assertEqual(r["status"],"HOLD");self.assertLess(t["inFrameUniqueVertexFraction"],1);self.assertGreater(t["clippedUniqueVertexCount"],0)
    def test_wrong_hash(self):
        c=self.config([("object",quad(-.4,.4,-.3,.3,3))]);c["assets"][0]["sha256"]="0"*64
        with self.assertRaisesRegex(ValueError,"SHA mismatch"):audit(c,self.p)
    def test_missing_selector(self):
        c=self.config([("object",quad(-.4,.4,-.3,.3,3))]);c["views"][0]["targets"][0]["selectors"][0]["nodeIndex"]=99
        with self.assertRaisesRegex(ValueError,"missing/inactive"):audit(c,self.p)
    def test_empty_target(self):
        c=self.config([("object",quad(-.4,.4,-.3,.3,3))]);c["views"][0]["targets"]=[]
        with self.assertRaisesRegex(ValueError,"zero targets"):audit(c,self.p)
    def test_empty_target_selectors(self):
        c=self.config([("object",quad(-.4,.4,-.3,.3,3))]);c["views"][0]["targets"][0]["selectors"]=[]
        with self.assertRaisesRegex(ValueError,"empty target"):audit(c,self.p)
    def test_distinct_view_coverage(self):
        cams=[{"locationXYZ":[0,0,0],"targetXYZ":[0,0,3],"lensMm":18},{"locationXYZ":[.25,0,0],"targetXYZ":[0,0,3],"lensMm":18}]
        c=self.config([("object",quad(-.4,.4,-.3,.3,3)),("other",quad(.8,1.2,-.3,.3,3))],cams,target_indices=(0,1));r=audit(c,self.p);self.assertEqual(r["status"],"PASS_SAMPLE_GEOMETRY");self.assertEqual(r["distinctPassedViewCoverage"]["target-0"],["view-0","view-1"])
        # Same normalized pose, different target distance cannot count as distinct.
        c["views"][1]["camera"]={"locationXYZ":[0,0,0],"targetXYZ":[0,0,6],"lensMm":18}
        with self.assertRaisesRegex(ValueError,"duplicate camera pose"):audit(c,self.p)
    def test_stance_wrong_pose(self):
        c=self.config([("object",quad(-.4,.4,-.3,.3,3))]);c["views"][0]["camera"]["locationXYZ"]=[.1,0,0]
        with self.assertRaisesRegex(ValueError,"stance bound"):audit(c,self.p)
    def test_ceiling_assumption(self):
        c=self.config([("object",quad(-.4,.4,-.3,.3,3))]);del c["renderCeilingExcludedReason"]
        with self.assertRaisesRegex(ValueError,"ceiling assumption"):audit(c,self.p)
    def test_zero_hit_target(self):
        c=self.config([("object",quad(-.4,.4,-.3,.3,-3))]);r=audit(c,self.p);t=r["views"][0]["targets"]["target-0"];self.assertEqual(t["targetOnlyRayHits"],0);self.assertEqual(r["status"],"HOLD")
if __name__=="__main__":unittest.main()
