import json,struct,tempfile,unittest,pathlib
import prepare_private_glb as p
def glb(doc,bin=b"\0"*12):
    j=json.dumps(doc,separators=(",",":")).encode();j+=b" "*((-len(j))%4)
    return struct.pack("<5I",0x46546c67,2,28+len(j)+len(bin),len(j),0x4e4f534a)+j+struct.pack("<2I",len(bin),0x004e4942)+bin
def model():
    return {"asset":{"version":"2.0"},"scene":0,"scenes":[{"nodes":[2]}],"nodes":[{"name":"inactive","mesh":0},{"name":"leaf","mesh":0},{"name":"approved","children":[1]}],"buffers":[{"byteLength":12}],"meshes":[{"primitives":[{"attributes":{"POSITION":0}}]}],"accessors":[{"count":3}]}
class Tests(unittest.TestCase):
    def test_prune_preserve_binary_and_mesh(self):
        raw=glb(model());new,r=p.prune(raw);doc,b=p.split_glb(new);origin,bin=p.split_glb(raw)
        self.assertEqual(doc["meshes"],origin["meshes"]);self.assertEqual(bin,b);self.assertEqual(r["inactiveNodesPruned"],1);self.assertEqual(r["activeTriangles"],1);self.assertEqual(r["activeRootNames"],["approved"]);self.assertEqual(doc["nodes"][1]["children"],[0])
    def test_external_image_fails(self):
        m=model();m["images"]=[{"uri":"https://example.invalid/a.png"}]
        with self.assertRaises(ValueError):p.prune(glb(m))
    def test_cycle_fails(self):
        m=model();m["nodes"][1]["children"]=[2]
        with self.assertRaises(ValueError):p.prune(glb(m))
    def test_invalid_hash_fails(self):
        with tempfile.TemporaryDirectory() as tmp:
            q=pathlib.Path(tmp);(q/"x.glb").write_bytes(glb(model()))
            q.joinpath("canonical.json").write_bytes(b"{}");config={"schemaVersion":"private-cloud-render-v1","sourceValidation":"generated-geometry-validated-private","canonicalReceiptPath":str(q/"canonical.json"),"canonicalReceiptSha256":p.sha(b"{}"),"inputs":[{"path":str(q/"x.glb"),"role":"shell","sha256":"b"*64,"expectedActiveRootNames":["approved"]}]}
            with self.assertRaises(ValueError):p.prepare(config,q/"out")
if __name__=="__main__":unittest.main()
