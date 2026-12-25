import hashlib,json,os,pathlib,stat,subprocess,sys,tempfile,unittest,zipfile
import cloud_recovery as recovery
SHA=lambda b:hashlib.sha256(b).hexdigest()
REPO="fixture-owner/fixture-repo"
def record(data):return {"sha256":SHA(data),"bytes":len(data)}
class RecoveryTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.root=pathlib.Path(self.tmp.name).resolve()
        self.inputs=self.root/"inputs";self.inputs.mkdir()
        self.repo=self.root/"repo";self.repo.mkdir()
        def git(*a):return subprocess.run(["git","-C",str(self.repo),*a],check=True,capture_output=True,text=True).stdout.strip()
        git("init","-q");git("config","user.email","fixture@example.invalid");git("config","user.name","Fixture")
        git("remote","add","origin","https://github.com/"+REPO+".git")
        (self.repo/"hello.txt").write_text("original")
        git("add","hello.txt");git("commit","-qm","fixture");self.commit=git("rev-parse","HEAD")
        self.dest=self.root/"fresh";self.mpath=self.inputs/"top-manifest.json";self.git=git
        self.payload=b"safe exact fixture bytes\n";self.manifest={"model.txt":record(self.payload)}
        self.zpath=self.inputs/"checkpoint.zip"
        self.make_zip()
        self.source=self.inputs/"source.json";self.source.write_text('{"fixture":"source"}')
        self.donor=self.inputs/"donor.bin";self.donor.write_bytes(b"fixture donor")
        self.make_manifest()
    def tearDown(self):self.tmp.cleanup()
    def make_zip(self, additions=None, entries=None, inv=None, internal=True):
        with zipfile.ZipFile(self.zpath,"w",compression=zipfile.ZIP_DEFLATED)as z:
            for n,b in (entries if entries is not None else [("model.txt",self.payload)]):z.writestr(n,b)
            for n,b in additions or []:z.writestr(n,b)
            if internal:z.writestr("manifest.json",json.dumps(inv if inv is not None else self.manifest))
    def make_manifest(self,side=None):
        zip_spec={"maxUncompressedBytes":1024*1024}
        if side:zip_spec["manifestSidecar"]=side
        else:zip_spec["manifestMember"]="manifest.json"
        m={"schemaVersion":1,"repository":REPO,"commit":self.commit,"requiredKinds":["source","donor","checkpoint"],"artifacts":[
          {"name":"source","filename":self.source.name,"kind":"source",**record(self.source.read_bytes())},
          {"name":"donor","filename":self.donor.name,"kind":"donor",**record(self.donor.read_bytes())},
          {"name":"checkpoint","filename":self.zpath.name,"kind":"checkpoint",**record(self.zpath.read_bytes()),"zip":zip_spec}]}
        self.write_manifest(m)
    def write_manifest(self,m):
        self.m=m;self.mpath.write_text(json.dumps(m));self.msha=SHA(self.mpath.read_bytes())
    def call(self,*flags,expected=0,digest=None,repo=None,commit=None,dest=None):
        a=[sys.executable,str(pathlib.Path(recovery.__file__).resolve()),"--manifest",str(self.mpath),"--manifest-sha256",digest or self.msha,"--repository",repo or REPO,"--commit",commit or self.commit,"--git-dir",str(self.repo),"--input-dir",str(self.inputs),"--destination",str(dest or self.dest),*flags]
        r=subprocess.run(a,capture_output=True,text=True)
        self.assertEqual(r.returncode,expected,r.stdout+r.stderr)
        return r
    def test_dry_is_read_only(self):
        before={p.name:SHA(p.read_bytes())for p in self.inputs.iterdir()};s=json.loads(self.call().stdout)
        self.assertFalse(self.dest.exists());self.assertEqual(before,{p.name:SHA(p.read_bytes())for p in self.inputs.iterdir()});self.assertFalse(s["providerContact"]);self.assertEqual(s["mode"],"dry-verify/no-write/no-network")
        self.assertEqual(s["toolPins"]["npm"],recovery.JS_PINS)
    def test_restore_repeat_verify_no_overwrite(self):
        self.call("--apply");self.assertEqual((self.dest/"restored/checkpoint/model.txt").read_bytes(),self.payload)
        self.assertEqual((self.dest/"archives/checkpoint.zip").read_bytes(),self.zpath.read_bytes())
        for _ in range(2):self.assertEqual(json.loads(self.call("--verify-restored").stdout)["status"],"verified-restored")
        self.call("--apply",expected=2);self.assertEqual((self.dest/"restored/checkpoint/model.txt").read_bytes(),self.payload)
    def test_wrong_manifest_digest(self):self.call(expected=2,digest="0"*64)
    def test_wrong_commit(self):self.call(expected=2,commit="0"*40)
    def test_wrong_repo(self):self.call(expected=2,repo="other/repo")
    def test_dirty_git(self):
        (self.repo/"hello.txt").write_text("changed");self.call(expected=2)
    def test_wrong_origin_no_secret_printed(self):
        self.git("remote","set-url","origin","https://fake-secret@github.com/"+REPO+".git")
        self.assertNotIn("fake-secret",self.call(expected=2).stderr)
    def test_input_digest_mismatch(self):
        self.donor.write_bytes(b"changed");self.call(expected=2)
    def test_symlink_input(self):
        self.donor.unlink();self.donor.symlink_to(self.source);self.call(expected=2)
    def test_destination_inside_input(self):self.call("--apply",expected=2,dest=self.inputs/"danger")
    def test_existing_destination_not_overwritten(self):
        self.dest.mkdir();sentinel=self.dest/"keep";sentinel.write_text("untouched")
        self.call(expected=2);self.call("--apply",expected=2);self.assertEqual(sentinel.read_text(),"untouched")
    def test_traversal_rejected(self):
        self.make_zip(additions=[("../escape.txt",b"evil")]);self.make_manifest();self.call(expected=2);self.assertFalse((self.root/"escape.txt").exists())
    def test_unlisted_file_rejected(self):
        self.make_zip(additions=[("unlisted.bin",b"unknown")]);self.make_manifest();self.call(expected=2)
    def test_wrong_member_hash(self):
        self.make_zip(inv={"model.txt":record(b"different")});self.make_manifest();self.call(expected=2)
    def test_casefold_collision(self):
        self.make_zip(additions=[("MODEL.TXT",b"duplicate")]);self.make_manifest();self.call(expected=2)
    def test_symlink_member(self):
        zi=zipfile.ZipInfo("symlink");zi.create_system=3;zi.external_attr=(stat.S_IFLNK|0o777)<<16
        self.make_zip(additions=[(zi,b"elsewhere")]);self.make_manifest();self.call(expected=2)
    def test_secret_named_file_rejected(self):
        self.make_zip(additions=[(".env",b"not transmitted")]);self.make_manifest();self.call(expected=2)
    def test_secret_signature_rejected(self):
        data=b"fixture -----BEGIN PRIVATE KEY----- not a real key";self.make_zip(entries=[("model.txt",data)],inv={"model.txt":record(data)});self.make_manifest();self.call(expected=2)
    def test_external_manifest(self):
        self.make_zip(internal=False)
        side=self.inputs/"inventory.json";side.write_text(json.dumps(self.manifest));self.make_manifest({"filename":side.name,"sha256":SHA(side.read_bytes())})
        self.call("--apply");self.call("--verify-restored")
        self.assertEqual((self.dest/"inventories/checkpoint/inventory.json").read_bytes(),side.read_bytes())
    def test_restored_tamper_detected(self):
        self.call("--apply");(self.dest/"restored/checkpoint/model.txt").write_text("tampered");self.call("--verify-restored",expected=2)
    def test_restored_extra_detected(self):
        self.call("--apply");(self.dest/"restored/checkpoint/extra.txt").write_text("extra");self.call("--verify-restored",expected=2)
    def test_required_kind_missing(self):
        self.m["requiredKinds"].append("registry");self.write_manifest(self.m);self.call(expected=2)
    def test_zip_uncompressed_cap(self):
        self.m["artifacts"][-1]["zip"]["maxUncompressedBytes"]=2;self.write_manifest(self.m);self.call(expected=2)
    def test_credential_env_not_copied(self):
        # A placeholder credential variable, not a real key. No external provider is invoked.
        os.environ["PATCH_API_KEY"]="dummy-unit-test-sentinel"
        try:
            self.call("--apply")
            for p in self.dest.rglob("*"):
                if p.is_file():self.assertNotIn(b"dummy-unit-test-sentinel",p.read_bytes())
        finally:os.environ.pop("PATCH_API_KEY",None)
    def test_bound_sidecar_hash(self):
        self.make_zip(internal=False);side=self.inputs/"inventory.json";side.write_text(json.dumps(self.manifest));self.make_manifest({"filename":side.name,"sha256":SHA(side.read_bytes())});side.write_text("{}");self.call(expected=2)
if __name__=="__main__":unittest.main()

