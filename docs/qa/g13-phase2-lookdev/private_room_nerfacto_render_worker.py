"""Inference-only recovery of exactly trained 30K field. No RGB/reference, training, gradients or model writes."""
import hashlib,json,math,time
from pathlib import Path
import numpy as np
import torch
from PIL import Image
from importlib.metadata import version
from nerfstudio.cameras import camera_utils
from nerfstudio.cameras.cameras import Cameras,CameraType
from nerfstudio.cameras.camera_optimizers import CameraOptimizerConfig
from nerfstudio.data.scene_box import SceneBox
from nerfstudio.models.nerfacto import NerfactoModelConfig
import torchmetrics.image.lpip as lpip_module

BASE=Path("/tmp/room-render")
OUT=BASE/"output"
MSHA="6477072e91ed10ff9a00a12d71e3bc461b4343adc46ea9b83691c9551036ba6b"
WSHA="d81c920548498bc899356c18603626f7f28cb41206e3c80d169383020391e1c9"
W,H=1024,683
class LPIPSUnavailable(torch.nn.Module):
    def __init__(self,*args,**kwargs): super().__init__()
    def forward(self,*args,**kwargs): raise RuntimeError("LPIPS offline and explicitly unavailable")
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def emit(**obj): print(json.dumps(obj,allow_nan=False),flush=True)
def publish(p):
    digest=sha(p)
    emit(phase="FILE_READY",file=p.name,bytes=p.stat().st_size,sha256=digest)
    ack=BASE/"acks"/(p.name+".sha256")
    until=time.monotonic()+60
    while not ack.exists() and time.monotonic()<until:time.sleep(.1)
    assert ack.exists() and ack.read_text().strip()==digest, "local verified transfer acknowledgement required"
def dump(name,obj):
    p=OUT/name; p.write_text(json.dumps(obj,indent=2,allow_nan=False),encoding="utf8");publish(p)
def main():
    t0=time.monotonic()
    assert version("nerfstudio")=="1.1.5" and torch.cuda.is_available() and torch.cuda.device_count()==1
    assert torch.cuda.get_device_capability() in [(8,6),(8,9)]
    assert sha(BASE/"manifest.json")==MSHA and sha(BASE/"weights.pt")==WSHA
    assert {p.name for p in BASE.iterdir()}=={"manifest.json","weights.pt","worker.py"}
    m=json.loads((BASE/"manifest.json").read_text());frames=m["frames"]
    assert m["schema"]=="local-rgb-perspective-v1" and len(frames)==56 and set(m)=={"schema","coordinate_convention","frames"}
    assert m["coordinate_convention"]=="OpenCV camera c2w: +Z forward +Y camera down, right-handed relative world meters, pixel centers from image edges; origin first camera"
    cv=np.stack([np.array(f["c2w"],dtype=np.float64) for f in frames])
    assert cv.shape==(56,4,4) and np.isfinite(cv).all()
    assert np.max(np.abs(cv[:,3,:]-np.array([0,0,0,1])))<1e-8
    assert np.max(np.abs(cv[:,:3,:3].transpose(0,2,1)@cv[:,:3,:3]-np.eye(3)))<1e-5
    assert np.max(np.abs(np.linalg.det(cv[:,:3,:3])-1))<1e-5
    converted=torch.from_numpy((cv@np.diag([1.,-1.,-1.,1.])).astype(np.float32))
    poses,transform=camera_utils.auto_orient_and_center_poses(converted,method="none",center_method="poses")
    scale=1./float(torch.max(torch.abs(poses[:,:3,3])))
    poses[:,:3,3]*=scale
    assert abs(scale-.4022988263202147)<1e-9
    # Explicit float32 for every K (including integer cx), no pose optimization.
    k=[f["intrinsics"] for f in frames]
    for i,f in enumerate(frames):
        assert f["image"]==f"rgb/{i:04d}.png" and f["width"]==W and f["height"]==H
    def vec(name): return torch.tensor([float(a[name]) for a in k],dtype=torch.float32)
    cameras=Cameras(camera_to_worlds=poses[:,:3,:4],fx=vec("fx"),fy=vec("fy"),
                 cx=vec("cx"),cy=vec("cy"),width=W,height=H,camera_type=CameraType.PERSPECTIVE).to("cuda")
    tr=transform.cpu().numpy()
    xy=torch.tensor([[.5,.5],[H/2,W/2],[H-.5,W-.5]],device="cuda")
    d_err=0.;o_err=0.
    for i in range(56):
        rr=cameras.generate_rays(camera_indices=i,coords=xy,disable_distortion=True)
        q=np.array([[(x-k[i]["cx"])/k[i]["fx"],(y-k[i]["cy"])/k[i]["fy"],1.] for y,x in xy.cpu().numpy()])
        d=q@cv[i,:3,:3].T@tr[:3,:3].T;d/=np.linalg.norm(d,axis=-1,keepdims=True)
        o=(tr[:3,:3]@cv[i,:3,3]+tr[:3,3])*scale
        d_err=max(d_err,float(np.max(np.abs(rr.directions.cpu().numpy()-d))))
        o_err=max(o_err,float(np.max(np.abs(rr.origins.cpu().numpy()-o))))
    assert d_err<2e-5 and o_err<2e-5
    checkpoint=torch.load(BASE/"weights.pt",map_location="cpu",weights_only=True)
    assert checkpoint["step"]==30000 and checkpoint["manifest_sha256"]==MSHA
    info=checkpoint["config"]
    assert info["algorithm"]=="Nerfstudio 1.1.5 NerfactoModel with official field, proposal sampler, RGB/interlevel/distortion loss"
    assert (info["proposal_samples"],info["field_samples"],info["near"],info["far"])==([128,64],48,.02,8.)
    assert (info["hash_grid_default_levels"],info["hash_grid_max_res"],info["hash_grid_log2_size"])==(16,2048,19)
    assert info["camera_optimizer"]=="off" and not info["appearance_embedding"]
    # Same exact trained architecture, no optimization or parameter updates.
    config=NerfactoModelConfig(implementation="tcnn",camera_optimizer=CameraOptimizerConfig(mode="off"),
      num_proposal_samples_per_ray=(128,64),num_nerf_samples_per_ray=48,
      proposal_initial_sampler="uniform",near_plane=.02,far_plane=8.,
      use_appearance_embedding=False,background_color="black",eval_num_rays_per_chunk=4096)
    old=lpip_module.LearnedPerceptualImagePatchSimilarity
    lpip_module.LearnedPerceptualImagePatchSimilarity=LPIPSUnavailable
    try:model=config.setup(scene_box=SceneBox(aabb=torch.tensor([[-1.,-1.,-1.],[1.,1.,1.]])),
                  num_train_data=56,metadata={}).to("cuda")
    finally:lpip_module.LearnedPerceptualImagePatchSimilarity=old
    model.load_state_dict(checkpoint["model"],strict=True)
    assert any(type(p).__module__.startswith("tinycudann") for p in model.field.modules())
    assert len(model.proposal_networks)==2
    model.eval();model.step=30000;model.proposal_sampler.set_anneal(1.)
    del checkpoint
    OUT.mkdir(exist_ok=False)
    dump("reconstruction.json",{"weights_sha256":WSHA,"manifest_sha256":MSHA,"steps":30000,
          "config":info,"dataparser_scale":scale,"dataparser_transform":tr.tolist(),"orientation":"none",
          "center":"poses","max_direction_error":d_err,"max_origin_error":o_err,
          "gpu":torch.cuda.get_device_name(),"torch":torch.__version__,"nerfstudio":version("nerfstudio"),
          "inference_only":True,"uploaded_reference_images":0,"heldout_pose_count":0})
    emit(phase="STRICT_RESTORE_PASS",step=30000,scale=scale,dir_error=d_err,origin_error=o_err,gpu=torch.cuda.get_device_name())
    def render(cam,i,w,h):
        yy,xx=torch.meshgrid((torch.arange(h,device="cuda")+.5)*H/h,
              (torch.arange(w,device="cuda")+.5)*W/w,indexing="ij")
        coords=torch.stack((yy,xx),-1).reshape(-1,2)
        buf=[]
        with torch.no_grad():
            for j in range(0,len(coords),4096):
                if time.monotonic()-t0>420: raise TimeoutError("inference cap")
                rb=cam.generate_rays(camera_indices=i,coords=coords[j:j+4096],disable_distortion=True)
                buf.append(model(rb)["rgb"].detach().float().cpu())
        im=torch.cat(buf).reshape(h,w,3)
        assert bool(torch.isfinite(im).all())
        return Image.fromarray((im.clamp(0,1).numpy()*255+.5).astype(np.uint8))
    results=[]
    for i,w,h in [(0,640,427),(18,640,427),(40,1024,683)]:
        name=f"train-{i:02d}-{w}.png";p=OUT/name
        render(cameras,i,w,h).save(p)
        publish(p)
        results.append({"kind":"train-pose reconstruction", "image":name,"index":i,"width":w,"height":h})
    pairs=[]
    for i in range(56):
        for j in range(i+1,56):
            dist=float(np.linalg.norm(cv[i,:3,3]-cv[j,:3,3]))
            dot=float(cv[i,:3,2]@cv[j,:3,2])
            if .20<dist<1.1 and dot>.85:pairs.append((dist,i,j))
    ps=poses.cpu().numpy(); used=set()
    for _,i,j in sorted(pairs):
        if len(used)>=6: break
        if i in used or j in used:continue
        u,_,v=np.linalg.svd((ps[i,:3,:3]+ps[j,:3,:3])*.5); r=u@v
        if np.linalg.det(r)<0:u[:,-1]*=-1;r=u@v
        p=(ps[i,:3,3]+ps[j,:3,3])*.5
        if np.min(np.linalg.norm(ps[:,:3,3]-p,axis=-1))<1e-4:continue
        used.update([i,j])
        mat=np.column_stack((r,p)).astype(np.float32)
        nc=Cameras(camera_to_worlds=torch.tensor(mat[None]),fx=float(k[i]["fx"]),fy=float(k[i]["fy"]),
           cx=float(k[i]["cx"]),cy=float(k[i]["cy"]),width=W,height=H,camera_type=CameraType.PERSPECTIVE).to("cuda")
        name=f"novel-midpoint-{i:02d}-{j:02d}.png"; path=OUT/name
        render(nc,0,640,427).save(path);publish(path)
        results.append({"kind":"unreferenced train-pair interpolation","image":name,"pair":[i,j],
                        "normalized_c2w":mat.tolist(),"width":640,"height":427})
    assert len(results)>=5
    dump("renders.json",results)
    emit(phase="INFERENCE_COMPLETE",train_renders=3,novel_renders=len(results)-3,
          seconds=time.monotonic()-t0,peak_gpu_bytes=torch.cuda.max_memory_allocated(),steps=0)
if __name__=="__main__":main()

