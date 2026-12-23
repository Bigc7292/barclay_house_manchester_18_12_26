"""Sterile GPU smoke: original analytic spheres and official NerfactoField only.
No files, private assets, external requests, volumes, secrets, or viewer.
The function exercises neural density/radiance and differentiable ray integration,
not the full Nerfstudio trainer/proposal sampler and not a property dataset.
"""
import json
import modal

IMAGE = "ghcr.io/nerfstudio-project/nerfstudio@sha256:b59b8e1012d7a43679d3234b3de9c8416a4b8435fcbf21b9d8c4494b8563f19e"
app = modal.App("sterile-nerfacto-cuda-compatibility-001")
image = modal.Image.from_registry(IMAGE).entrypoint([])

@app.function(image=image, gpu=["L4","A10","T4"], cpu=(2,2), memory=(8192,8192),
              min_containers=0, max_containers=1, retries=0,
              timeout=180, startup_timeout=1200, scaledown_window=2,
              block_network=True, restrict_modal_access=True,
              single_use_containers=True, include_source=True)
def smoke():
    import hashlib
    import importlib.metadata as metadata
    import math
    import time
    import torch
    import tinycudann
    from nerfstudio.fields.nerfacto_field import NerfactoField
    from nerfstudio.cameras.rays import Frustums, RaySamples
    from nerfstudio.field_components.field_heads import FieldHeadNames

    t0=time.monotonic()
    assert metadata.version("nerfstudio")=="1.1.5"
    assert torch.cuda.is_available() and torch.cuda.device_count()==1
    assert torch.cuda.get_device_capability() in [(8,9),(8,6),(7,5)]
    print(json.dumps({"phase":"CUDA_IMPORT_PASS","torch":torch.__version__,
        "cuda":torch.version.cuda,"gpu":torch.cuda.get_device_name(),
        "capability":torch.cuda.get_device_capability(),
        "nerfstudio":metadata.version("nerfstudio")}),flush=True)
    torch.set_num_threads(2)
    torch.manual_seed(17893)
    torch.cuda.manual_seed_all(17893)
    # Original geometry/colour numbers are invented generic primitives.
    # No real property, external assets, user paths or supplied image input.
    H = W = 32
    y,x=torch.meshgrid(torch.linspace(1,-1,H),torch.linspace(-1,1,W),indexing="ij")
    up=torch.tensor([0.,1.,0.])
    palette=torch.tensor([[.83,.22,.12],[.14,.6,.86]])
    centers=torch.tensor([[-.28,0.,0.],[.36,.05,.06]])
    radii=torch.tensor([.42,.25])
    dirs=[]; origins=[]; targets=[]
    for i in range(10):
        # Index 8,9 are strictly distinct interleaved novel camera angles.
        angle=(i*math.pi/4) if i<8 else ((i-8)*math.pi+.5*math.pi/4)
        o=torch.tensor([2.6*math.cos(angle),.3,2.6*math.sin(angle)])
        f=torch.nn.functional.normalize(-o,dim=0)
        r=torch.nn.functional.normalize(torch.cross(f,up,dim=0),dim=0)
        u=torch.cross(r,f,dim=0)
        d=torch.nn.functional.normalize(f+x[...,None]*r*.36+y[...,None]*u*.36,dim=-1).reshape(-1,3)
        oc=o[None,:]-centers
        b=(d[:,None,:]*oc[None,:,:]).sum(-1)
        c=(oc**2).sum(-1)-radii**2
        disc=b*b-c
        hit=-b-torch.sqrt(disc.clamp_min(0))
        hit=torch.where((disc>0)&(hit>0),hit,float("inf"))
        dist,j=hit.min(-1)
        inside=dist.isfinite()
        p=o+torch.where(inside,dist,0.)[:,None]*d
        n=torch.nn.functional.normalize(p-centers[j],dim=-1)
        light=torch.nn.functional.normalize(torch.tensor([-.4,.8,.5]),dim=0)
        diffuse=.30+.70*(n*light).sum(-1).clamp_min(0.)
        rgb=torch.where(inside[:,None],palette[j]*diffuse[:,None],torch.full_like(p,.09))
        dirs.append(d);origins.append(o.repeat(H*W,1));targets.append(rgb)
    cpu_arrays=[torch.stack(i).contiguous().float() for i in (origins,dirs,targets)]
    data_hash=hashlib.sha256(b"".join(a.numpy().tobytes() for a in cpu_arrays)).hexdigest()
    orig,dr,target=(a.cuda() for a in cpu_arrays)
    print(json.dumps({"phase":"ORIGINAL_SYNTHETIC_GENERATED","train_views":8,"novel_views":2,
       "resolution":[W,H],"arrays_sha256":data_hash}),flush=True)
    field=NerfactoField(aabb=torch.tensor([[-1.3]*3,[1.3]*3]), num_images=8,
       num_levels=8,max_res=128,log2_hashmap_size=15,appearance_embedding_dim=0,
       implementation="tcnn").cuda()
    # Explicitly fail instead of silently accepting CPU/torch fallback.
    mods=[type(m).__module__ for m in field.modules()]
    assert any(m.startswith("tinycudann") for m in mods), mods
    base=[p for p in field.mlp_base.parameters()]
    head=[p for p in field.mlp_head.parameters()]
    assert base and head and all(p.is_cuda for p in field.parameters())
    before_base=[p.detach().clone() for p in base]
    before_head=[p.detach().clone() for p in head]
    opt=torch.optim.Adam(field.parameters(),lr=.005,eps=1e-8)
    edges=torch.linspace(.8,4.1,49,device="cuda")
    def render(o,d,cam):
        n=len(o); s=len(edges)-1
        starts=edges[:-1][None,:,None].expand(n,s,1).contiguous()
        ends=edges[1:][None,:,None].expand(n,s,1).contiguous()
        rays=RaySamples(frustums=Frustums(origins=o[:,None,:].expand(n,s,3).contiguous(),
               directions=d[:,None,:].expand(n,s,3).contiguous(),starts=starts,ends=ends,
               pixel_area=torch.ones_like(starts)*.001),
               camera_indices=cam[:,None,None].expand(n,s,1).contiguous(),deltas=ends-starts)
        value=field(rays)
        density=value[FieldHeadNames.DENSITY].float()
        rgb=value[FieldHeadNames.RGB].float()
        w=rays.get_weights(density)
        return (w*rgb).sum(-2)+(1-w.sum(-2))*.09
    def score():
        field.eval()
        vals=[]
        with torch.no_grad():
            for i in (8,9):
                pred=torch.cat([render(orig[i,j:j+256],dr[i,j:j+256],
                            torch.zeros(min(256,H*W-j),device="cuda",dtype=torch.long))
                            for j in range(0,H*W,256)])
                mse=(pred-target[i]).square().mean()
                assert torch.isfinite(mse)
                vals.append(float(mse))
        field.train()
        return vals
    start_novel=score()
    losses=[]
    for step in range(96):
        if time.monotonic()-t0>140: raise TimeoutError("bounded runtime cap")
        cam=torch.randint(8,(256,),device="cuda")
        px=torch.randint(H*W,(256,),device="cuda")
        opt.zero_grad(set_to_none=True)
        pred=render(orig[cam,px],dr[cam,px],cam)
        loss=(pred-target[cam,px]).square().mean()
        assert torch.isfinite(loss)
        loss.backward()
        for p in base+head:
            assert p.grad is not None and bool(torch.isfinite(p.grad).all())
        opt.step()
        losses.append(float(loss.detach()))
        if step in (0,31,63,95):
            print(json.dumps({"phase":"LEARNED_STEP","step":step+1,"loss":losses[-1]}),flush=True)
    end_novel=score()
    base_delta=sum(float((p.detach()-q).abs().sum()) for p,q in zip(base,before_base))
    head_delta=sum(float((p.detach()-q).abs().sum()) for p,q in zip(head,before_head))
    assert math.isfinite(base_delta) and math.isfinite(head_delta) and base_delta>0 and head_delta>0
    torch.cuda.synchronize()
    return {"status":"STERILE_TRUE_NERF_CUDA_COMPATIBILITY_PASS",
        "not_full_nerfacto_pipeline":True,"not_real_property":True,"steps":len(losses),
        "early8_loss":sum(losses[:8])/8,"late8_loss":sum(losses[-8:])/8,
        "novel_mse_before":start_novel,"novel_mse_after":end_novel,
        "hash_density_base_parameter_abs_delta":base_delta,"view_rgb_head_parameter_abs_delta":head_delta,
        "gpu":torch.cuda.get_device_name(),"cuda":torch.version.cuda,
        "torch":torch.__version__,"nerfstudio":metadata.version("nerfstudio"),
        "original_synthetic_arrays_sha256":data_hash,
        "peak_gpu_bytes":torch.cuda.max_memory_allocated(),
        "runtime_seconds":time.monotonic()-t0}

@app.local_entrypoint()
def main():
    print(json.dumps(smoke.remote(),sort_keys=True),flush=True)

