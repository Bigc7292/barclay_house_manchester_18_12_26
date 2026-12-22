"""Rights-clean room NeRF (not Zip-NeRF/SMERF). No geometry priors or gsplat."""
import argparse, hashlib, json, math, os, time
from pathlib import Path
for k in ("OMP_NUM_THREADS","OPENBLAS_NUM_THREADS","MKL_NUM_THREADS"): os.environ[k]="1"
import numpy as np
from PIL import Image
W,H=480,360
EW,EH=160,120
N=48
BATCH=512
STEPS=3000
NEAR,FAR=.05,9.
SEED=12345
TRAIN_CAP=140.
WORKER_CAP=200.
MIN_STEPS=100
MANIFEST="36a3119ece452095b4adc57df9754b98a235ee8d2c19a94126aec18fdd712139"
TRANSFORMS="081316543ce0a6b8007f193d2a3fb4c42829ce169a5c5523e9b128c4e0d45516"

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def load(root):
    assert sha(root/"manifest.json")==MANIFEST and sha(root/"transforms.json")==TRANSFORMS
    m=json.loads((root/"manifest.json").read_text()); t=json.loads((root/"transforms.json").read_text())
    groups={s:[] for s in ("train","val","test")}; assert len(m["frames"])==len(t["frames"])==30
    for r,f in zip(m["frames"],t["frames"]):
        assert r["lighting"]=="day-neutral" and r["file"]==f["file_path"] and r["c2wOpenGL"]==f["transform_matrix"]
        assert r["file"] in {f"images/c{i:02d}-day-neutral.png" for i in range(30)}
        assert sha(root/r["file"])==r["sha256"] and (root/r["file"]).stat().st_size==r["bytes"]
        cv=np.array(r["c2wOpenCV"]); gl=np.array(r["c2wOpenGL"]); k=np.array(r["K"])
        assert np.max(abs(cv@np.array(r["w2cOpenCV"])-np.eye(4)))<1e-12
        assert np.array_equal(cv@np.diag([1,-1,-1,1]),gl)
        assert np.array_equal(k,np.array([[270.,0.,240.],[0.,270.,180.],[0.,0.,1.]]))
        groups[r["split"]].append(r)
    assert [len(v) for v in groups.values()]==[20,5,5]
    assert len({r["center_id"] for g in groups.values() for r in g})==30
    assert all(t[s+"_filenames"]==[r["file"] for r in g] for s,g in groups.items())
    return groups

def rays(r,w,h):
    # New pixel centre expressed in original raster coordinates. Positive OpenCV z.
    y,x=np.mgrid[:h,:w]; k=np.array(r["K"]); cv=np.array(r["c2wOpenCV"])
    u=(x.ravel()+.5)*W/w; v=(y.ravel()+.5)*H/h
    d=np.stack([(u-k[0,2])/k[0,0],(v-k[1,2])/k[1,1],np.ones_like(u)],axis=-1)@cv[:3,:3].T
    d/=np.linalg.norm(d,axis=-1,keepdims=True)
    return np.broadcast_to(cv[:3,3],d.shape).copy(),d
def image(root,r,w,h):
    with Image.open(root/r["file"]) as im:
        assert im.size==(W,H) and im.mode=="RGB"
        return np.asarray(im.resize((w,h),Image.Resampling.BOX),dtype=np.float32)/255.
def metric(a,b):
    mse=float(np.mean((a-b)**2))
    def avg(z):
        q=np.pad(z.astype(np.float64),((1,0),(1,0),(0,0))).cumsum(0).cumsum(1)
        return (q[7:,7:]-q[:-7,7:]-q[7:,:-7]+q[:-7,:-7])/49.
    mx,my=avg(a),avg(b);vx=avg(a*a)-mx*mx;vy=avg(b*b)-my*my;cov=avg(a*b)-mx*my
    ssim=float(np.mean((2*mx*my+.01**2)*(2*cov+.03**2)/((mx*mx+my*my+.01**2)*(vx+vy+.03**2))))
    assert math.isfinite(ssim) and math.isfinite(mse)
    return {"mse":mse,"psnr_db":-10*math.log10(max(mse,1e-15)),"ssim_7x7_uniform_valid_rgb":ssim}
def png(p,a): Image.fromarray(np.rint(np.clip(a,0,1)*255).astype(np.uint8)).save(p)

def model_class(torch):
    nn=torch.nn
    class Field(nn.Module):
        def __init__(self):
            super().__init__()
            self.trunk=nn.Sequential(nn.Linear(39,64),nn.ReLU(),nn.Linear(64,64),nn.ReLU(),nn.Linear(64,64),nn.ReLU(),nn.Linear(64,64),nn.ReLU())
            self.density=nn.Linear(64,1); self.feature=nn.Linear(64,64)
            self.color=nn.Sequential(nn.Linear(64+21,64),nn.ReLU(),nn.Linear(64,3))
            nn.init.constant_(self.density.bias,-1.)
        @staticmethod
        def encode(x,L):
            f=(2.**torch.arange(L,device=x.device,dtype=x.dtype))*math.pi
            q=x[...,None,:]*f[:,None]
            return torch.cat((x,q.sin().flatten(-2),q.cos().flatten(-2)),dim=-1)
        def forward(self,x,d):
            h=self.trunk(self.encode(x/4.,6))
            sigma=torch.nn.functional.softplus(self.density(h)[...,0])
            rgb=self.color(torch.cat((self.feature(h),self.encode(d,3)),dim=-1)).sigmoid()
            return sigma,rgb
    return Field

def integrate(torch,sigma,rgb,delta):
    optical=sigma*delta
    trans=torch.exp(-torch.cat((torch.zeros_like(optical[:,:1]),torch.cumsum(optical[:,:-1],dim=-1)),dim=-1))
    weights=trans*(-torch.expm1(-optical))
    return (weights[...,None]*rgb).sum(dim=1)+.5*torch.exp(-optical.sum(dim=-1,keepdim=True))

def render(torch,field,o,d,jitter=False,generator=None):
    # Uniform stratified ray integration; no surface positions, depths or boxes from manifest.
    edges=torch.linspace(NEAR,FAR,N+1,device=o.device,dtype=o.dtype); delta=edges[1:]-edges[:-1]
    frac=torch.rand((len(o),N),device=o.device,generator=generator) if jitter else .5
    t=edges[:-1]+frac*delta; t=t.expand(len(o),N)
    x=o[:,None,:]+t[...,None]*d[:,None,:]
    sigma,rgb=field(x,d[:,None,:].expand_as(x))
    return integrate(torch,sigma,rgb,delta)

def torch_smoke(torch,device):
    torch.manual_seed(SEED)
    f=model_class(torch)().to(device); o=torch.zeros((4,3),device=device)
    d=torch.nn.functional.normalize(torch.tensor([[1.,0,0],[0,1,0],[0,0,1],[-1.,0,0]],device=device),dim=-1)
    p=render(torch,f,o,d); loss=(p-.2).square().mean();loss.backward()
    assert p.shape==(4,3) and torch.isfinite(p).all()
    assert all(x.grad is not None and torch.isfinite(x.grad).all() for x in f.parameters())
    assert f.density.weight.grad.abs().sum()>0 and f.color[-1].weight.grad.abs().sum()>0
    sig=torch.full((1,N),.7,device=device);rgb=torch.full((1,N,3),.3,device=device)
    expected=.3*(1-math.exp(-.7*(FAR-NEAR)))+.5*math.exp(-.7*(FAR-NEAR))
    measured=integrate(torch,sig,rgb,(FAR-NEAR)/N)
    assert torch.max(torch.abs(measured-expected))<1e-6
    if device=="cuda": torch.cuda.synchronize()
    print(json.dumps({"gradient_smoke":"PASS","device":device,"analytic_volume_error":float(torch.max(torch.abs(measured-expected)))}),flush=True)

def run(root,out):
    import torch
    assert torch.cuda.is_available() and torch.__version__.startswith("2.4.0") and torch.version.cuda=="12.4"
    torch.set_num_threads(1)
    torch_smoke(torch,"cuda")
    start=time.monotonic(); torch.manual_seed(SEED); torch.cuda.manual_seed_all(SEED)
    generator=torch.Generator(device="cuda");generator.manual_seed(SEED+1)
    out.mkdir(exist_ok=False); groups=load(root)
    device="cuda"; tensor=lambda x:torch.as_tensor(x,dtype=torch.float32,device=device)
    field=model_class(torch)().to(device);opt=torch.optim.Adam(field.parameters(),lr=.001)
    initial={k:v.detach().clone() for k,v in field.state_dict().items()}
    # Train on 480x360 RGB rays. Only train image pixels loaded before fitting.
    origins,dirs,rgbs=[],[],[]
    for r in groups["train"]:
        a,b=rays(r,W,H);origins.append(a.astype(np.float32));dirs.append(b.astype(np.float32));rgbs.append(image(root,r,W,H).reshape(-1,3))
    origins=tensor(np.concatenate(origins));dirs=tensor(np.concatenate(dirs));rgbs=tensor(np.concatenate(rgbs))
    history=[]; train_start=time.monotonic()
    for it in range(STEPS):
        if time.monotonic()-start>TRAIN_CAP:break
        j=torch.randint(len(rgbs),(BATCH,),device=device,generator=generator)
        opt.zero_grad(set_to_none=True); pred=render(torch,field,origins[j],dirs[j],True,generator)
        loss=(pred-rgbs[j]).square().mean()
        if not torch.isfinite(loss):raise RuntimeError("non-finite loss")
        loss.backward(); opt.step();history.append(float(loss.detach()))
    torch.cuda.synchronize(); train_seconds=time.monotonic()-train_start
    assert len(history)>=MIN_STEPS, "insufficient completed steps; fail closed"
    model={"method":"plain positional-encoded MLP NeRF","architecture":"4x64 density trunk; position L6, direction L3","state_dict":{k:v.detach().cpu() for k,v in field.state_dict().items()},"seed":SEED,"samples":N,"near":NEAR,"far":FAR,"steps":len(history),"source_manifest":MANIFEST}
    cp=out/"nerf-checkpoint.pt";torch.save(model,cp)
    # Self-load checkpoint and prove exact state, then render untouched holdout after final update.
    loaded=torch.load(cp,map_location="cpu",weights_only=True);check=model_class(torch)()
    check.load_state_dict(loaded["state_dict"],strict=True)
    assert all(torch.equal(v,model["state_dict"][k]) for k,v in check.state_dict().items())
    pre=model_class(torch)().to(device);pre.load_state_dict(initial)
    rows=[]
    def predict(f,o,d):
        return torch.cat([render(torch,f,o[i:i+1024],d[i:i+1024]) for i in range(0,len(o),1024)]).reshape(EH,EW,3).cpu().numpy()
    with torch.no_grad():
        for split in ("val","test"):
            for r in groups[split]:
                assert time.monotonic()-start<WORKER_CAP-5, "heldout evaluation deadline"
                o,d=rays(r,EW,EH); o,d=tensor(o),tensor(d);gt=image(root,r,EW,EH)
                a,b=predict(pre,o,d),predict(field,o,d)
                rows.append({"file":r["file"],"split":split,"initial":metric(a,gt),"trained":metric(b,gt)})
                name=Path(r["file"]).stem
                png(out/(name+"-truth.png"),gt);png(out/(name+"-pred.png"),b)
    summary={s:{phase:{k:float(np.mean([r[phase][k] for r in rows if r["split"]==s])) for k in rows[0][phase]} for phase in ("initial","trained")} for s in ("val","test")}
    delta={k:float((v-initial[k]).abs().mean()) for k,v in field.state_dict().items()}
    assert all(math.isfinite(x) for x in delta.values()) and delta["density.weight"]>0 and delta["color.2.weight"]>0
    assert len(rows)==10 and time.monotonic()-start<WORKER_CAP
    outmeta={"status":"COMPLETE_PLANNED_STEPS" if len(history)==STEPS else "PARTIAL_TIME_BOUND","scope":"original synthetic furnished room only; not G13, not Zip-NeRF/SMERF; no production acceptance","method":model["method"],"architecture":model["architecture"],"train_resolution":[W,H],"eval_resolution":[EW,EH],"steps":len(history),"planned_steps":STEPS,"rays_per_step":BATCH,"samples_per_ray":N,"near_far_m":[NEAR,FAR],"geometry_prior":"none; RGB, calibrated cameras only; fixed ray bounds","seed":SEED,"loss_mse":history,"summary":summary,"views":rows,"split_counts":[20,5,5],"test_used_for_tuning":False,"checkpoint_sha256":sha(cp),"checkpoint_reload":"PASS","mean_abs_parameter_change":delta,"total_worker_seconds":time.monotonic()-start,"train_seconds":train_seconds,"gpu":torch.cuda.get_device_name(),"peak_allocated_gpu_bytes":torch.cuda.max_memory_allocated(),"torch":torch.__version__,"manifest_sha256":MANIFEST,"transforms_sha256":TRANSFORMS,"lpips":"not measured"}
    (out/"metrics.json").write_text(json.dumps(outmeta,indent=2)+"\n")
    assert sum(x.stat().st_size for x in out.iterdir())<5_000_000
    print(json.dumps({k:outmeta[k] for k in ("status","summary","steps","total_worker_seconds","gpu","peak_allocated_gpu_bytes")}),flush=True)
if __name__=="__main__":
    a=argparse.ArgumentParser();a.add_argument("dataset",type=Path,nargs="?");a.add_argument("output",type=Path,nargs="?");a.add_argument("--gradient-smoke",choices=["cpu","cuda"]);args=a.parse_args()
    if args.gradient_smoke:
        import torch
        torch_smoke(torch,args.gradient_smoke)
    else:
        assert args.dataset and args.output;run(args.dataset,args.output)
