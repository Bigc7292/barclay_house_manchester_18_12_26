"""Private ephemeral RGB-only pilot. No network, original source data or external weights."""
import hashlib,json,math,os,time,sys
from pathlib import Path
from collections import deque
import numpy as np
from PIL import Image
import torch
import tinycudann
from importlib.metadata import version
from nerfstudio.data.dataparsers.nerfstudio_dataparser import NerfstudioDataParserConfig
from nerfstudio.models.nerfacto import NerfactoModelConfig
from nerfstudio.cameras.camera_optimizers import CameraOptimizerConfig
from nerfstudio.cameras.cameras import Cameras,CameraType
import torchmetrics.image.lpip as lpip_module
from torchmetrics.functional import structural_similarity_index_measure

MANIFEST_SHA="6477072e91ed10ff9a00a12d71e3bc461b4343adc46ea9b83691c9551036ba6b"
ROOT=Path("/tmp/room-pilot/input")
OUT=Path("/tmp/room-pilot/output")
MAX_STEPS=30000
TRAIN_SECONDS=6600
RAYS=4096
W,H=1024,683
SEED=1743
def emit(**info): print(json.dumps(info,allow_nan=False),flush=True)
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def dump(p,obj): p.write_text(json.dumps(obj,indent=2,allow_nan=False),encoding="utf-8")
def record(p):
    return {"file":p.name,"bytes":p.stat().st_size,"sha256":sha(p)}
class LPIPSUnavailable(torch.nn.Module):
    """Deliberately absent, not an estimated/fake score; raises if ever called."""
    def __init__(self,*args,**kwargs): super().__init__()
    def forward(self,*args,**kwargs): raise RuntimeError("LPIPS disabled: offline pretrained network not loaded")
def main():
    t0=time.monotonic()
    assert version("nerfstudio")=="1.1.5" and torch.cuda.is_available() and torch.cuda.device_count()==1
    assert torch.cuda.get_device_capability() in [(8,9),(8,6)]
    free,total=torch.cuda.mem_get_info()
    assert total>=22*1024**3 and free>=18*1024**3
    emit(phase="GPU_GATE_PASS",gpu=torch.cuda.get_device_name(),cuda=torch.version.cuda,
         torch=torch.__version__,nerfstudio=version("nerfstudio"),gpu_free_bytes=free,gpu_total_bytes=total)
    torch.set_num_threads(4)
    torch.manual_seed(SEED); torch.cuda.manual_seed_all(SEED)
    manifest=ROOT/"manifest.json"
    assert sha(manifest)==MANIFEST_SHA
    meta=json.loads(manifest.read_text())
    assert meta["schema"]=="local-rgb-perspective-v1"
    assert set(meta)=={"schema","coordinate_convention","frames"}
    frames=meta["frames"]
    allowed={f"rgb/{i:04d}.png" for i in range(56)}|{"manifest.json"}
    actual={p.relative_to(ROOT).as_posix() for p in ROOT.rglob("*") if p.is_file()}
    assert actual==allowed and len(frames)==56
    assert sum((ROOT/p).stat().st_size for p in actual)==31037159
    images=[]; converted=[]; cv=[]
    flip=np.diag([1.,-1.,-1.,1.])
    for i,f in enumerate(frames):
        expect=f"rgb/{i:04d}.png"
        assert f["image"]==expect and f["width"]==W and f["height"]==H
        assert set(f)=={"image","sha256","width","height","intrinsics","c2w"}
        p=ROOT/expect
        assert sha(p)==f["sha256"]
        k=f["intrinsics"]; assert set(k)=={"fx","fy","cx","cy"}
        assert all(math.isfinite(v) for v in k.values()) and k["fx"]>0 and k["fy"]>0
        a=np.array(f["c2w"],dtype=np.float64)
        assert a.shape==(4,4) and np.isfinite(a).all()
        assert np.max(np.abs(a[3]-[0,0,0,1]))<1e-8
        r=a[:3,:3]
        assert np.max(np.abs(r.T@r-np.eye(3)))<1e-5 and abs(np.linalg.det(r)-1)<1e-5
        b=a@flip
        # independent camera-ray equivalence in original relative coordinates
        for x,y in [(W/2,H/2),(.5,.5),(W-.5,H-.5),(W*.25,H*.75)]:
            q=np.array([(x-k["cx"])/k["fx"],(y-k["cy"])/k["fy"],1.])
            assert np.max(np.abs(r@q-b[:3,:3]@(flip[:3,:3]@q)))<1e-8
        cv.append(a)
        converted.append({"file_path":expect,"transform_matrix":b.tolist(),
                          "fl_x":k["fx"],"fl_y":k["fy"],"cx":k["cx"],"cy":k["cy"],"w":W,"h":H})
        with Image.open(p) as im:
            assert im.mode=="RGBA" and im.size==(W,H) and im.getchannel("A").getextrema()==(255,255)
            images.append(np.asarray(im.convert("RGB"),dtype=np.uint8).copy())
    dump(ROOT/"transforms.json",{"camera_model":"OPENCV","frames":converted})
    OUT.mkdir(exist_ok=False)
    parser_config=NerfstudioDataParserConfig(data=ROOT,downscale_factor=1,
           orientation_method="none",center_method="poses",auto_scale_poses=True,
           scene_scale=1.,eval_mode="all",load_3D_points=False)
    parser=parser_config.setup()
    parsed=parser.get_dataparser_outputs(split="train")
    assert len(parsed.image_filenames)==56
    assert [p.relative_to(ROOT).as_posix() for p in parsed.image_filenames]==[f"rgb/{i:04d}.png" for i in range(56)]
    cameras=parsed.cameras.to("cuda")
    scale=float(parsed.dataparser_scale)
    transform=parsed.dataparser_transform.detach().cpu().numpy()
    assert np.isfinite(transform).all() and np.isfinite(scale) and scale>0
    # Explicitly confirm Nerfstudio normalized rays on every camera/corner.
    cv=np.stack(cv)
    xy=torch.tensor([[.5,.5],[H/2,W/2],[H-.5,W-.5]],device="cuda")
    max_dir_error=0.; max_origin_error=0.
    for i,f in enumerate(frames):
        rr=cameras.generate_rays(camera_indices=i,coords=xy,disable_distortion=True)
        k=f["intrinsics"]
        v=np.array([[(x-k["cx"])/k["fx"],(y-k["cy"])/k["fy"],1.] for y,x in xy.cpu().numpy()])
        d=v@cv[i,:3,:3].T@transform[:3,:3].T
        d=d/np.linalg.norm(d,axis=-1,keepdims=True)
        o=(transform[:3,:3]@cv[i,:3,3]+transform[:3,3])*scale
        max_dir_error=max(max_dir_error,float(np.max(np.abs(rr.directions.cpu().numpy()-d))))
        max_origin_error=max(max_origin_error,float(np.max(np.abs(rr.origins.cpu().numpy()-o))))
    assert max_dir_error<2e-5 and max_origin_error<2e-5
    dump(OUT/"dataparser.json",{"manifest_sha256":MANIFEST_SHA,"original_camera_axes":"OpenCV",
        "conversion":"c2w@diag(1,-1,-1,1)","orientation_method":"none","center_method":"poses",
        "scale":scale,"transform":transform.tolist(),"max_direction_error":max_dir_error,
        "max_origin_error":max_origin_error,"train_views":56,"eval_mode":"all (internal train-only)",
        "heldout_views":0,"downscale":1,"image_width":W,"image_height":H})
    rgb=torch.from_numpy(np.stack(images)).to("cuda"); del images
    emit(phase="REMOTE_PAYLOAD_AND_CAMERA_GATE_PASS",manifest_sha256=MANIFEST_SHA,frames=56,
        bytes=31037159,dir_error=max_dir_error,origin_error=max_origin_error,scale=scale)
    # Actual official NerfactoModel and its proposal samplers/losses; offline metric explicitly disabled.
    config=NerfactoModelConfig(implementation="tcnn", camera_optimizer=CameraOptimizerConfig(mode="off"),
       num_proposal_samples_per_ray=(128,64),num_nerf_samples_per_ray=48,
       proposal_initial_sampler="uniform",near_plane=.02,far_plane=8.,
       use_appearance_embedding=False,background_color="black",eval_num_rays_per_chunk=4096)
    old=lpip_module.LearnedPerceptualImagePatchSimilarity
    lpip_module.LearnedPerceptualImagePatchSimilarity=LPIPSUnavailable
    try: model=config.setup(scene_box=parsed.scene_box,num_train_data=56,metadata=parsed.metadata).to("cuda")
    finally: lpip_module.LearnedPerceptualImagePatchSimilarity=old
    assert any(type(m).__module__.startswith("tinycudann") for m in model.field.modules())
    assert len(model.proposal_networks)==2
    assert all(any(type(m).__module__.startswith("tinycudann") for m in p.modules()) for p in model.proposal_networks)
    assert isinstance(model.lpips,LPIPSUnavailable)
    model.train()
    group=model.get_param_groups()
    assert group["fields"] and group["proposal_networks"]
    params=[p for p in model.parameters() if p.requires_grad]
    opt=torch.optim.Adam(params,lr=.01,eps=1e-8)
    info={"algorithm":"Nerfstudio 1.1.5 NerfactoModel with official field, proposal sampler, RGB/interlevel/distortion loss",
          "steps_cap":MAX_STEPS,"train_seconds_cap":TRAIN_SECONDS,"rays_per_step":RAYS,
          "proposal_samples":[128,64],"field_samples":48,"near":.02,"far":8.,"scene_contraction":True,
          "hash_grid_default_levels":config.num_levels,"hash_grid_max_res":config.max_res,
          "hash_grid_log2_size":config.log2_hashmap_size,"camera_optimizer":"off","appearance_embedding":False,
          "lr_schedule":"exponential .01 to .0001","seed":SEED,"train_width":W,"train_height":H,
          "lpips":"unavailable; explicitly disabled and not used","heldout_metrics":False}
    dump(OUT/"config.json",info)
    emit(phase="MODEL_READY",**info)
    losses=deque(maxlen=100); metrics=[]; early=[]; checkpoints=[]
    seen=torch.zeros(56,dtype=torch.int64,device="cuda")
    start=time.monotonic(); step=0
    def checkpoint(step):
        name=f"weights-{step:06d}.pt"
        p=OUT/name
        assert not p.exists()
        torch.save({"model":{k:v.detach().cpu() for k,v in model.state_dict().items()},
                    "step":step,"config":info,"manifest_sha256":MANIFEST_SHA},p)
        rec=record(p)
        checkpoints.append(rec)
        emit(phase="CHECKPOINT",**rec,step=step)
    while step<MAX_STEPS and time.monotonic()-start<TRAIN_SECONDS:
        j=step
        cam=torch.randint(56,(RAYS,),device="cuda")
        y=torch.randint(H,(RAYS,),device="cuda"); x=torch.randint(W,(RAYS,),device="cuda")
        coordinates=torch.stack((y,x),dim=-1).float()+.5
        rays=cameras.generate_rays(camera_indices=cam[:,None],coords=coordinates,disable_distortion=True)
        batch={"image":rgb[cam,y,x].float()/255.}
        a=min(j/1000.,1.)
        model.proposal_sampler.set_anneal(10*a/(9*a+1))
        model.step=j
        opt.param_groups[0]["lr"]=.01*math.exp(math.log(.01)*j/MAX_STEPS)
        opt.zero_grad(set_to_none=True)
        pred=model(rays)
        met=model.get_metrics_dict(pred,batch)
        loss_dict=model.get_loss_dict(pred,batch,met)
        loss=sum(loss_dict.values())
        assert bool(torch.isfinite(loss))
        loss.backward()
        grad=torch.nn.utils.clip_grad_norm_(params,10.,error_if_nonfinite=True)
        opt.step()
        model.proposal_sampler.step_cb(j)
        seen.scatter_add_(0,cam,torch.ones_like(cam))
        step+=1
        l=float(loss.detach()); rgb_loss=float(loss_dict["rgb_loss"].detach())
        assert math.isfinite(l) and math.isfinite(rgb_loss)
        losses.append(rgb_loss)
        if step<=100: early.append(rgb_loss)
        if step==1 or step%250==0:
            row={"step":step,"train_rgb_mse_mean_last100":sum(losses)/len(losses),
                 "total_loss_last":l,"grad_norm_last":float(grad),"seconds":time.monotonic()-start,
                 "peak_gpu_bytes":torch.cuda.max_memory_allocated()}
            metrics.append(row); emit(phase="TRAIN_PROGRESS",**row)
            assert torch.cuda.max_memory_allocated() < total*.9
        if step in (1000,5000,10000,20000,30000): checkpoint(step)
    assert step>0
    if not checkpoints or checkpoints[-1]["file"]!=f"weights-{step:06d}.pt": checkpoint(step)
    stop="STEP_CAP" if step==MAX_STEPS else "WALL_CAP"
    stats={"steps":step,"stop_reason":stop,"seconds":time.monotonic()-start,
           "views_sampled":int((seen>0).sum()),"train_rays":int(seen.sum()),
           "early100_rgb_mse":sum(early)/len(early),"late100_rgb_mse":sum(losses)/len(losses),
           "peak_gpu_bytes":torch.cuda.max_memory_allocated(),"checkpoints":checkpoints,"progress":metrics}
    dump(OUT/"train-metrics.json",stats); emit(phase="TRAIN_COMPLETE",**{k:v for k,v in stats.items() if k not in ("progress","checkpoints")})
    model.eval()
    def render(cam_obj,i,width,height):
        # Direct original-resolution calibrated pixel centres for chosen output raster.
        yy,xx=torch.meshgrid((torch.arange(height,device="cuda")+.5)*H/height,
              (torch.arange(width,device="cuda")+.5)*W/width,indexing="ij")
        coords=torch.stack((yy,xx),-1).reshape(-1,2)
        out=[]
        with torch.no_grad():
            for t in range(0,len(coords),4096):
                rb=cam_obj.generate_rays(camera_indices=i,coords=coords[t:t+4096],disable_distortion=True)
                out.append(model(rb)["rgb"].detach().float().cpu())
        im=torch.cat(out).reshape(height,width,3)
        assert bool(torch.isfinite(im).all())
        return im.clamp(0,1)
    results=[]
    for i,ww,hh in [(0,640,427),(18,640,427),(40,1024,683)]:
        if time.monotonic()-t0>7050: break
        pred=render(cameras,i,ww,hh)
        ref=Image.fromarray(rgb[i].cpu().numpy()).resize((ww,hh),Image.Resampling.LANCZOS)
        target=torch.from_numpy(np.array(ref)).float()/255.
        mse=float((pred-target).square().mean())
        ssim=float(structural_similarity_index_measure(pred.permute(2,0,1)[None],target.permute(2,0,1)[None],data_range=1.))
        p=OUT/f"train-{i:02d}-{ww}.png";Image.fromarray((pred.numpy()*255+.5).astype(np.uint8)).save(p)
        results.append({"kind":"train-only internal","index":i,"W":ww,"H":hh,
                        "psnr":-10*math.log10(max(mse,1e-12)),"ssim":ssim,**record(p)})
        emit(phase="RENDER_COMPLETE",**results[-1])
    # Distinct train-only midpoint cameras, no reference or holdout metrics.
    pairs=[]
    for i in range(56):
        for j in range(i+1,56):
            dist=float(np.linalg.norm(cv[i,:3,3]-cv[j,:3,3]))
            dot=float(cv[i,:3,2]@cv[j,:3,2])
            if .20<dist<1.1 and dot>.85: pairs.append((dist,i,j))
    poses=cameras.camera_to_worlds.detach().cpu().numpy()
    used=set()
    for _,i,j in sorted(pairs):
        if len(used)>=4 or time.monotonic()-t0>7050: break
        if i in used or j in used: continue
        used.update([i,j])
        rsum=(poses[i,:3,:3]+poses[j,:3,:3])*.5
        u,_,v=np.linalg.svd(rsum); r=u@v
        if np.linalg.det(r)<0: u[:,-1]*=-1;r=u@v
        p=(poses[i,:3,3]+poses[j,:3,3])*.5
        mat=np.column_stack((r,p)).astype(np.float32)
        # Require not already observed at any known camera centre.
        if np.min(np.linalg.norm(poses[:,:3,3]-p,axis=-1))<1e-4: continue
        k=frames[i]["intrinsics"]
        nc=Cameras(camera_to_worlds=torch.tensor(mat[None]),fx=k["fx"],fy=k["fy"],
            cx=k["cx"],cy=k["cy"],width=W,height=H,camera_type=CameraType.PERSPECTIVE).to("cuda")
        pred=render(nc,0,640,427)
        path=OUT/f"novel-midpoint-{i:02d}-{j:02d}.png"
        Image.fromarray((pred.numpy()*255+.5).astype(np.uint8)).save(path)
        results.append({"kind":"train-pair interpolation; no reference","pair":[i,j],"W":640,"H":427,
                        "normalized_c2w":mat.tolist(),**record(path)})
        emit(phase="RENDER_COMPLETE",**{k:v for k,v in results[-1].items() if k!="normalized_c2w"})
    dump(OUT/"renders.json",results)
    all_files=[record(p) for p in sorted(OUT.iterdir()) if p.is_file()]
    dump(OUT/"output-index.json",all_files)
    emit(phase="RESULT_READY",files=len(all_files),steps=step,train_only_metrics=True,
          novel_renders=sum(r["kind"].startswith("train-pair") for r in results),
          total_seconds=time.monotonic()-t0)

if __name__=="__main__": main()

