"""Local launch controller. The only property payload is the independently approved 57-file folder."""
import hashlib,json,math,re,shutil,struct,sys,time,threading
from pathlib import Path
import modal
from PIL import Image
import io

DATA=Path(r"C:\Users\Alfa\bh-g13-rgb-only-transfer-payload56")
OUT=Path(r"C:\Users\Alfa\bh-g13-nerfacto-cloud-pilot-001-proof")
HERE=Path(__file__).resolve().parent
MANIFEST_SHA="6477072e91ed10ff9a00a12d71e3bc461b4343adc46ea9b83691c9551036ba6b"
WORKER_SHA="24a6bc31c67290658f6bb6f3553df9f6dfa0c1f9d6374a36bfc7fcc60f48136e"
IMAGE="im-7jR7R5ICYjYIcjkDJRATJP"
REMOTE="/tmp/room-pilot"
def sha(data): return hashlib.sha256(data).hexdigest()
def validate():
    assert set(p.name for p in HERE.iterdir())=={"launch.py","worker.py"}
    raw=(DATA/"manifest.json").read_bytes()
    assert sha(raw)==MANIFEST_SHA
    m=json.loads(raw)
    assert set(m)=={"schema","coordinate_convention","frames"} and m["schema"]=="local-rgb-perspective-v1"
    assert m["coordinate_convention"]=="OpenCV camera c2w: +Z forward +Y camera down, right-handed relative world meters, pixel centers from image edges; origin first camera"
    assert len(m["frames"])==56
    names=["manifest.json"]+[f"rgb/{i:04d}.png" for i in range(56)]
    assert {p.relative_to(DATA).as_posix() for p in DATA.rglob("*") if p.is_file()}==set(names)
    assert not any(p.is_symlink() for p in DATA.rglob("*"))
    total=len(raw); max_orth=0.
    for i,f in enumerate(m["frames"]):
        expect=names[i+1]
        assert set(f)=={"image","sha256","width","height","intrinsics","c2w"}
        assert f["image"]==expect and f["width"]==1024 and f["height"]==683
        b=(DATA/expect).read_bytes();total+=len(b)
        assert sha(b)==f["sha256"] and b.startswith(b"\x89PNG\r\n\x1a\n")
        assert struct.unpack(">IIBB",b[16:26])==(1024,683,8,6)
        with Image.open(io.BytesIO(b)) as im:
            assert im.mode=="RGBA" and im.getchannel("A").getextrema()==(255,255)
        a=f["c2w"]
        assert len(a)==4 and all(len(row)==4 for row in a)
        assert all(math.isfinite(x) for row in a for x in row) and a[-1]==[0,0,0,1]
        k=f["intrinsics"]; assert set(k)=={"fx","fy","cx","cy"}
        assert all(math.isfinite(x) for x in k.values()) and k["fx"]>0 and k["fy"]>0
        for j in range(3):
            for l in range(3):
                max_orth=max(max_orth,abs(sum(a[q][j]*a[q][l] for q in range(3))-(j==l)))
        r=a
        det=(r[0][0]*(r[1][1]*r[2][2]-r[1][2]*r[2][1])-r[0][1]*(r[1][0]*r[2][2]-r[1][2]*r[2][0])+r[0][2]*(r[1][0]*r[2][1]-r[1][1]*r[2][0]))
        assert abs(det-1)<1e-5
    assert total==31037159 and max_orth<1e-5
    worker=(HERE/"worker.py").read_bytes(); assert sha(worker)==WORKER_SHA
    assert shutil.disk_usage(OUT.parent).free>900*1024**2 and not OUT.exists()
    print("LOCAL_PAYLOAD_GATE_PASS",MANIFEST_SHA,"files",len(names),"bytes",total,"max_orth",max_orth,flush=True)
    return names,m,worker
def copy_result(sb,rec):
    name=rec["file"]
    assert re.fullmatch(r"weights-\d{6}\.pt|train-\d{2}-\d{3,4}\.png|novel-midpoint-\d{2}-\d{2}\.png|config\.json|dataparser\.json|train-metrics\.json|renders\.json",name)
    assert type(rec["bytes"]) is int and 0<rec["bytes"]<=120*1024**2
    p=OUT/name
    if p.exists():
        assert p.stat().st_size==rec["bytes"] and sha(p.read_bytes())==rec["sha256"]
        return
    assert sum(p.stat().st_size for p in OUT.iterdir() if p.is_file())+rec["bytes"]<650*1024**2
    data=sb.filesystem.read_bytes(REMOTE+"/output/"+name)
    assert len(data)==rec["bytes"] and sha(data)==rec["sha256"]
    with p.open('xb') as h:h.write(data)
    print("LOCAL_RESULT_HASH_PASS",name,rec["bytes"],rec["sha256"],flush=True)
def main():
    names,manifest,worker=validate()
    if "--preflight-only" in sys.argv: return
    assert sys.argv[1:]==["--run-authorized"]
    OUT.mkdir(exist_ok=False)
    app=modal.App("private-room-rgb-nerfacto-pilot-001")
    sb=None; train=None
    with modal.enable_output(),app.run():
        print("APP",app.app_id,flush=True)
        try:
            sb=modal.Sandbox.create("sleep","8400",app=app,image=modal.Image.from_id(IMAGE),
                gpu=["A10","L4"],runtime="gvisor",cpu=(2,2),memory=(16384,16384),
                timeout=8400,block_network=True,include_oidc_identity_token=False,verbose=True)
            print("SANDBOX",sb.object_id,flush=True)
            # Small on-worker zero-data runtime gate; no training/proprietary input yet.
            pre=sb.exec("python3.10","-u","-c",
              "import torch,tinycudann; from importlib.metadata import version; from nerfstudio.models.nerfacto import NerfactoModelConfig; assert torch.cuda.is_available() and torch.cuda.device_count()==1 and torch.cuda.get_device_capability() in [(8,6),(8,9)]; assert version('nerfstudio')=='1.1.5'; assert torch.cuda.mem_get_info()[0]>=18*1024**3; print('RUNTIME_PREFLIGHT_PASS',torch.cuda.get_device_name(),torch.__version__,version('nerfstudio'),flush=True)",timeout=120)
            for chunk in pre.stdout: print(chunk,end="",flush=True)
            for chunk in pre.stderr: print(chunk,end="",flush=True)
            pre.wait(); assert pre.returncode==0
            probe=b"sterile private filesystem transfer preflight"
            sb.filesystem.write_bytes(probe,REMOTE+"/probe.txt")
            assert sb.filesystem.read_bytes(REMOTE+"/probe.txt")==probe
            print("PRIVATE_FILESYSTEM_PASS",flush=True)
            # Read/hash again immediately before each exact allowlisted transfer, no recursive upload.
            for i,name in enumerate(names):
                data=(DATA/name).read_bytes()
                expected=MANIFEST_SHA if i==0 else manifest["frames"][i-1]["sha256"]
                assert sha(data)==expected
                sb.filesystem.write_bytes(data,REMOTE+"/input/"+name)
                if i%10==0 or i==56: print("UPLOAD_PROGRESS",i+1,"of",len(names),flush=True)
            sb.filesystem.write_bytes(worker,REMOTE+"/worker.py")
            assert sha(sb.filesystem.read_bytes(REMOTE+"/worker.py"))==WORKER_SHA
            print("UPLOAD_EXACT_ALLOWLIST_COMPLETE",MANIFEST_SHA,flush=True)
            train=sb.exec("python3.10","-u",REMOTE+"/worker.py",timeout=7200,
                env={"WANDB_MODE":"disabled","HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1",
                     "OMP_NUM_THREADS":"2","MKL_NUM_THREADS":"2"})
            def err():
                for line in train.stderr: print(line,end="",flush=True)
            th=threading.Thread(target=err,daemon=True); th.start()
            for line in train.stdout:
                print(line,end="",flush=True)
                try: event=json.loads(line)
                except (ValueError,TypeError): continue
                if event.get("phase")=="CHECKPOINT": copy_result(sb,event)
            train.wait()
            th.join(timeout=5)
            if train.returncode!=0: raise RuntimeError(f"Training exited {train.returncode}; preserve verified local checkpoints, do not retry")
            raw=sb.filesystem.read_bytes(REMOTE+"/output/output-index.json")
            index=json.loads(raw); assert isinstance(index,list) and len(index)<24
            for rec in index: copy_result(sb,rec)
            with (OUT/"output-index.json").open("xb") as h:h.write(raw)
            print("OUTPUT_INDEX_SHA",sha(raw),flush=True)
            print("PRIVATE_OUTPUT_COMPLETE",len(index),flush=True)
        finally:
            if sb is not None:
                sb.terminate(wait=True)
                print("SANDBOX_TEARDOWN",sb.object_id,flush=True)
if __name__=="__main__": main()

