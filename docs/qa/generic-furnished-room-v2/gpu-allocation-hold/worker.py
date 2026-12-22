"""Original bounded generic gsplat worker. No real building, no source imports.
Actual learned means/scale/rotation/opacity/RGB, known procedural init; no densification.
"""
import os
for k in ('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS','MKL_NUM_THREADS'):os.environ[k]='1'
import argparse, hashlib, json, math, time
from pathlib import Path
import numpy as np
from PIL import Image
import torch
import gsplat
from gsplat import rasterization
W,H=480,360
ITER=1200

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def load(root):
    assert sha(root/'manifest.json')=='36a3119ece452095b4adc57df9754b98a235ee8d2c19a94126aec18fdd712139'
    assert sha(root/'transforms.json')=='081316543ce0a6b8007f193d2a3fb4c42829ce169a5c5523e9b128c4e0d45516'
    data=json.loads((root/'manifest.json').read_text()); t=json.loads((root/'transforms.json').read_text())
    groups={s:[] for s in ('train','val','test')}
    for f,r in zip(t['frames'],data['frames']):
        assert r['lighting']=='day-neutral';assert f['file_path']==r['file'] and f['transform_matrix']==r['c2wOpenGL']; assert sha(root/r['file'])==r['sha256']
        assert np.max(abs(np.array(r['c2wOpenCV'])@np.array(r['w2cOpenCV'])-np.eye(4)))<1e-12
        assert np.array_equal(np.array(r['c2wOpenCV'])@np.diag([1,-1,-1,1]),np.array(r['c2wOpenGL']))
        groups[r['split']].append(r)
    assert len(data['frames'])==30 and [len(groups[s]) for s in groups]==[20,5,5]
    centers=[{r['center_id'] for r in g} for g in groups.values()]; assert sum(map(len,centers))==len(set.union(*centers))==30
    assert all(t[s+'_filenames']==[r['file'] for r in groups[s]] for s in groups)
    return data,groups

def sample(boxes,step=.16):
    xyz=[]
    for _label,lo,hi,*_ignore in boxes: # only generic procedural geometry, never authored color
        lo=np.array(lo);hi=np.array(hi)
        for axis in range(3):
            tang=[j for j in range(3) if j!=axis]
            if any(hi[j]-lo[j]<.05 for j in tang):continue
            n=[max(1,int(np.ceil((hi[j]-lo[j])/step))) for j in tang]
            grids=[lo[j]+(np.arange(k)+.5)*(hi[j]-lo[j])/k for j,k in zip(tang,n)]
            u,v=np.meshgrid(*grids);p=np.zeros((u.size,3));p[:,tang[0]]=u.ravel();p[:,tang[1]]=v.ravel()
            for side in (-1,1):
                q=p.copy(); q[:,axis]=lo[axis] if side<0 else hi[axis]; xyz.append(q)
    return np.concatenate(xyz)

def ssim(a,b):
    def avg(z):
        q=np.pad(z.astype(np.float64),((1,0),(1,0),(0,0))).cumsum(0).cumsum(1)
        return (q[7:,7:]-q[:-7,7:]-q[7:,:-7]+q[:-7,:-7])/49.
    c1=.01**2;c2=.03**2;mx,my=avg(a),avg(b); vx=avg(a*a)-mx*mx;vy=avg(b*b)-my*my;cov=avg(a*b)-mx*my
    return float(np.mean((2*mx*my+c1)*(2*cov+c2)/((mx*mx+my*my+c1)*(vx+vy+c2))))

def metric(a,b):
    m=float(np.mean((a-b)**2));return {'mse':m,'psnr_db':-10*math.log10(max(m,1e-15)),'ssim_7x7_uniform_valid_rgb':ssim(a,b)}
def png(p,a):Image.fromarray(np.rint(np.clip(a,0,1)*255).astype(np.uint8)).save(p)
def run(root,out):
    assert torch.cuda.is_available(); torch.manual_seed(12345);torch.cuda.manual_seed_all(12345);torch.set_num_threads(1)
    out.mkdir(exist_ok=False); start=time.monotonic(); data,g=load(root); device='cuda'
    xyz=sample(data['geometry']); n=len(xyz); assert n==17224
    tensor=lambda x:torch.as_tensor(x,dtype=torch.float32,device=device)
    means=torch.nn.Parameter(tensor(xyz)+torch.randn((n,3),device=device)*.005)
    logscale=torch.nn.Parameter(tensor(np.tile(np.log([.055,.064,.075]),(n,1))))
    rotation=torch.nn.Parameter(tensor(np.tile([1.,0,0,0],(n,1)))+torch.randn((n,4),device=device)*.015)
    opacity=torch.nn.Parameter(torch.full((n,),.30,device=device))
    colors=torch.nn.Parameter(torch.zeros((n,3),device=device))
    params=[means,logscale,rotation,opacity,colors]; init=[p.detach().clone() for p in params]
    opt=torch.optim.Adam([{'params':[p],'lr':lr} for p,lr in zip(params,[.003,.007,.005,.012,.04])])
    frames={}
    for split,group in g.items():
        for r in group:
            with Image.open(root/r['file']) as im:
                assert im.size==(W,H) and im.mode=="RGB";gt=np.array(im,dtype=np.float32)/255.
            k=np.array(r['K']);assert np.array_equal(k,np.array([[270.,0.,240.],[0.,270.,180.],[0.,0.,1.]]))
            frames[r['file']]=(tensor(r['w2cOpenCV'])[None],tensor(k)[None],tensor(gt))
    bg=torch.full((1,3),.5,device=device)
    def render(ps,frame):
        m,s,q,o,c=ps;v,k,_=frame
        rgb,alpha,meta=rasterization(m,torch.nn.functional.normalize(q,dim=-1),s.clamp(-5,0).exp(),o.sigmoid(),c.sigmoid(),v,k,W,H,near_plane=.05,far_plane=30.,packed=False,backgrounds=bg,render_mode='RGB')
        return rgb[0]
    order=[r['file'] for r in g['train']]; rng=np.random.default_rng(1481); history=[]; limit=start+140
    for it in range(ITER):
        if time.monotonic()>limit:break
        k=order[it%len(order)] if it<len(order) else str(rng.choice(order));f=frames[k]
        opt.zero_grad(set_to_none=True); pred=render(params,f); l=(pred-f[2]).abs().mean()+.4*(pred-f[2]).square().mean()
        if not torch.isfinite(l):raise RuntimeError('non-finite loss')
        l.backward(); opt.step(); history.append(float(l.detach()))
    torch.cuda.synchronize(); train_seconds=time.monotonic()-start
    if len(history)<400:raise RuntimeError('insufficient completed training steps; no retry')
    summary={}; rows=[]
    with torch.no_grad():
        for group in g.values():
            for r in group:
                k=r['file']; f=frames[k];gt=f[2].cpu().numpy(); pre=render(init,f).cpu().numpy(); fitted=render(params,f).cpu().numpy()
                rows.append({'file':k,'split':r['split'],'initial':metric(pre,gt),'trained':metric(fitted,gt)})
                if r['split']=='test':
                    name=Path(k).stem;png(out/(name+'-truth.png'),gt);png(out/(name+'-pred.png'),fitted)
        for label in g:
            sel=[r for r in rows if r['split']==label];summary[label]={phase:{key:float(np.mean([r[phase][key] for r in sel])) for key in sel[0][phase]} for phase in ('initial','trained')}
        np.savez_compressed(out/'learned-gaussians.npz',means=means.cpu().numpy(),scales=logscale.clamp(-5,0).exp().cpu().numpy(),quats=torch.nn.functional.normalize(rotation,dim=-1).cpu().numpy(),opacities=opacity.sigmoid().cpu().numpy(),colors=colors.sigmoid().cpu().numpy())
        delta={name:float((p-old).abs().mean()) for name,p,old in zip(('means','logscale','quaternion','opacity_logit','rgb_logit'),params,init)}
    assert all(math.isfinite(x) for x in delta.values())
    result={'status':'PASS' if len(history)==ITER else 'PARTIAL_TIME_BOUND','method':'gsplat CUDA actual learned means, anisotropic scale, rotations, opacity, RGB; known generic geometry init, no densification','scope':'generic synthetic only, not G13 or NeRF comparative result','resolution':[W,H],'gaussians':n,'steps':len(history),'loss':history,'summary':summary,'views':rows,'mean_abs_parameter_change':delta,'elapsed_training_and_prep_seconds':train_seconds,'elapsed_worker_seconds':time.monotonic()-start,'gpu':torch.cuda.get_device_name(),'peak_allocated_gpu_bytes':torch.cuda.max_memory_allocated(),'torch':torch.__version__,'gsplat':gsplat.__version__,'lpips':'not measured; no weights transfer','split':'20/5/5 complete train/val/test centres; training only 20; heldout metrics after final update', 'planned_steps':ITER,'complete_planned_steps':len(history)==ITER}
    (out/'metrics.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:result[k] for k in ['status','steps','gpu','summary','elapsed_worker_seconds','peak_allocated_gpu_bytes']}),flush=True)
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('dataset',type=Path);a.add_argument('output',type=Path);args=a.parse_args();run(args.dataset,args.output)
