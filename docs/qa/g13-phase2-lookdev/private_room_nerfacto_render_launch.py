"""One private inference-only recovery; no RGB or training payload."""
import hashlib,json,math,re,shutil,sys,threading
from pathlib import Path
import modal

HERE=Path(__file__).resolve().parent
MANIFEST=Path(r"C:\Users\Alfa\bh-g13-rgb-only-transfer-payload56\manifest.json")
WEIGHTS=Path(r"C:\Users\Alfa\bh-g13-nerfacto-cloud-pilot-001-proof\weights-030000.pt")
OUT=Path(r"C:\Users\Alfa\bh-g13-nerfacto-render-recovery-001-proof")
MSHA="6477072e91ed10ff9a00a12d71e3bc461b4343adc46ea9b83691c9551036ba6b"
WSHA="d81c920548498bc899356c18603626f7f28cb41206e3c80d169383020391e1c9"
WORKER_SHA="3b2534a0e9202ad5a6d1152725251e4bf6a66cd58263b22de4b94abff7ced3c0"
IMAGE="im-7jR7R5ICYjYIcjkDJRATJP"
REMOTE="/tmp/room-render"
def sha(x):return hashlib.sha256(x).hexdigest()
def validate():
    assert set(p.name for p in HERE.iterdir())=={"launch.py","worker.py"}
    m=MANIFEST.read_bytes();w=WEIGHTS.read_bytes();code=(HERE/"worker.py").read_bytes()
    assert sha(m)==MSHA and sha(w)==WSHA and sha(code)==WORKER_SHA
    assert len(m)==23457 and len(w)==61851662
    obj=json.loads(m)
    assert set(obj)=={"schema","coordinate_convention","frames"} and obj["schema"]=="local-rgb-perspective-v1"
    assert obj["coordinate_convention"]=="OpenCV camera c2w: +Z forward +Y camera down, right-handed relative world meters, pixel centers from image edges; origin first camera"
    assert len(obj["frames"])==56
    for i,f in enumerate(obj["frames"]):
        assert set(f)=={"image","sha256","width","height","intrinsics","c2w"}
        assert f["image"]==f"rgb/{i:04d}.png" and (f["width"],f["height"])==(1024,683)
        assert all(math.isfinite(float(v)) for v in f["intrinsics"].values())
        assert len(f["c2w"])==4 and all(len(r)==4 for r in f["c2w"])
    assert not OUT.exists() and shutil.disk_usage(OUT.parent).free>200*1024**2
    print("LOCAL_EXACT_RESTORE_GATE_PASS",MSHA,WSHA,"payload bytes",len(m)+len(w),flush=True)
    return m,w,code
def retrieve(sb,rec):
    name=rec["file"]
    assert re.fullmatch(r"train-\d{2}-\d{3,4}\.png|novel-midpoint-\d{2}-\d{2}\.png|reconstruction\.json|renders\.json",name)
    p=OUT/name; assert not p.exists() and 0<rec["bytes"]<10*1024**2
    data=sb.filesystem.read_bytes(REMOTE+"/output/"+name)
    assert len(data)==rec["bytes"] and sha(data)==rec["sha256"]
    with p.open("xb") as f:f.write(data)
    print("LOCAL_RESULT_HASH_PASS",name,len(data),rec["sha256"],flush=True)
    sb.filesystem.write_text(rec["sha256"],REMOTE+"/acks/"+name+".sha256")
def main():
    m,w,code=validate()
    if "--preflight-only" in sys.argv:return
    assert sys.argv[1:]==["--run-authorized"]
    OUT.mkdir(exist_ok=False)
    app=modal.App("private-room-nerfacto-render-recovery-001")
    sb=None
    with modal.enable_output(),app.run():
        print("APP",app.app_id,flush=True)
        try:
            sb=modal.Sandbox.create("sleep","600",app=app,image=modal.Image.from_id(IMAGE),
                gpu=["A10","L4"],runtime="gvisor",cpu=(2,2),memory=(8192,8192),timeout=600,
                block_network=True,include_oidc_identity_token=False,verbose=True)
            print("SANDBOX",sb.object_id,flush=True)
            pre=sb.exec("python3.10","-u","-c","import torch,tinycudann; from importlib.metadata import version; from nerfstudio.models.nerfacto import NerfactoModelConfig; assert torch.cuda.is_available() and torch.cuda.device_count()==1 and torch.cuda.get_device_capability() in [(8,6),(8,9)]; assert version('nerfstudio')=='1.1.5'; print('GPU_PREFLIGHT_PASS',torch.cuda.get_device_name(),torch.__version__,version('nerfstudio'),flush=True)",timeout=90)
            for line in pre.stdout:print(line,end="",flush=True)
            for line in pre.stderr:print(line,end="",flush=True)
            pre.wait();assert pre.returncode==0
            sb.filesystem.write_bytes(b"file-api-gate","/tmp/sterile-file-check")
            assert sb.filesystem.read_bytes("/tmp/sterile-file-check")==b"file-api-gate"
            print("PRIVATE_FILE_API_PASS",flush=True)
            # Exact 2 authorized inference payload files only; no image or held-out data.
            sb.filesystem.write_bytes(m,REMOTE+"/manifest.json")
            sb.filesystem.write_bytes(w,REMOTE+"/weights.pt")
            sb.filesystem.write_bytes(code,REMOTE+"/worker.py")
            assert sha(sb.filesystem.read_bytes(REMOTE+"/worker.py"))==WORKER_SHA
            print("UPLOAD_MANIFEST_AND_FINAL_WEIGHT_ONLY",MSHA,WSHA,flush=True)
            del w
            proc=sb.exec("python3.10","-u",REMOTE+"/worker.py",timeout=480,
                  env={"WANDB_MODE":"disabled","HF_HUB_OFFLINE":"1","TRANSFORMERS_OFFLINE":"1",
                       "OMP_NUM_THREADS":"2","MKL_NUM_THREADS":"2"})
            def log_errors():
                for line in proc.stderr:print(line,end="",flush=True)
            th=threading.Thread(target=log_errors,daemon=True);th.start()
            for line in proc.stdout:
                print(line,end="",flush=True)
                try:event=json.loads(line)
                except (ValueError,TypeError):continue
                if event.get("phase")=="FILE_READY":retrieve(sb,event)
            proc.wait();th.join(timeout=5)
            if proc.returncode!=0:raise RuntimeError(f"Render-only failed {proc.returncode}; verified outputs retained")
            print("INFERENCE_LOCAL_CAPTURE_COMPLETE",len(list(OUT.iterdir())),flush=True)
        finally:
            if sb is not None:
                sb.terminate(wait=True);print("SANDBOX_TEARDOWN",sb.object_id,flush=True)
if __name__=="__main__":main()
