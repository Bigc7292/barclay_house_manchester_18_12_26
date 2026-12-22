"""Offline regression against exact v2 paired inputs and generated candidate."""
import pathlib,sys,unittest
from native_day_glass_v2_proof import generate,unpack,sha,CANONICAL,NATIVE,TARGETS
cpath=pathlib.Path(sys.argv.pop(1));npath=pathlib.Path(sys.argv.pop(1));apath=pathlib.Path(sys.argv.pop(1))
C=cpath.read_bytes();N=npath.read_bytes();A=apath.read_bytes()
class Test(unittest.TestCase):
    def test_repeat(self):
        candidate,report=generate(C,N)
        self.assertEqual(candidate,A)
        self.assertEqual(report['candidateSHA256'],'14ed5011e3c10f78c8d7786584be79ea195f4bc4e6ed774d3c066e2fe464dc5f')
    def test_five_refs_only(self):
        _,b,bb=unpack(N);_,a,ab=unpack(A)
        self.assertEqual(bb,ab)
        for i,old in TARGETS.items():
            p=b['meshes'][b['nodes'][i]['mesh']]['primitives'][0]
            self.assertEqual(p['material'],old)
            self.assertEqual(a['meshes'][a['nodes'][i]['mesh']]['primitives'][0]['material'],9)
            p['material']=9
        self.assertEqual(b,a)
    def test_wrong_pins(self):
        for c,n in [(C+b'!',N),(C,N+b'!')]:
            with self.assertRaises(ValueError):generate(c,n)
    def test_sources(self):
        self.assertEqual(sha(cpath.read_bytes()),CANONICAL)
        self.assertEqual(sha(npath.read_bytes()),NATIVE)
if __name__=='__main__':unittest.main()
