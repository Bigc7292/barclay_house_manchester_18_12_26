"""Original fixed-geometry Gaussian RGB optimization; CPU NumPy/Pillow only.
Not gsplat/Nerfstudio or full 3DGS: means/scales/opacity are fixed; only RGB learns.
"""
import os
for key in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS'): os.environ[key]='1'
import argparse, json, hashlib, math, time
from pathlib import Path
import numpy as np
from PIL import Image
W,H=80,60; PIX=W*H; NITER=25; SCALE=.125; STEP=.30; ALPHA=.78
DEADLINE_SEC=55

def surfaces(boxes):
    xyz=[]; normals=[]
    for lo,hi,*_ignored in boxes: # deliberately exclude authored colors/patterns
        lo=np.array(lo); hi=np.array(hi)
        for axis in range(3):
            t=[j for j in range(3) if j!=axis]
            if any(hi[j]-lo[j]<.05 for j in t): continue
            n=[max(1,int(np.ceil((hi[j]-lo[j])/STEP))) for j in t]
            grid=[lo[j]+(np.arange(k)+.5)*(hi[j]-lo[j])/k for j,k in zip(t,n)]
            u,v=np.meshgrid(*grid); p=np.zeros((u.size,3)); p[:,t[0]]=u.ravel(); p[:,t[1]]=v.ravel()
            for side in (-1,1):
                q=p.copy(); q[:,axis]=lo[axis] if side<0 else hi[axis]; norm=np.zeros_like(q); norm[:,axis]=side
                xyz.append(q); normals.append(norm)
    return np.concatenate(xyz),np.concatenate(normals)

class SparseRaster:
    """Perspective projected isotropic world Gaussians, front-to-back alpha compositing.
    View-specific back-face culling, truncation at 3 sigma/20 pixels. Fixed linear RGB model.
    """
    def __init__(self,xyz,norm,frame):
        camera=np.array(frame['c2wOpenCV']); w2c=np.array(frame['w2cOpenCV']); K=np.array(frame['K'])*.25; K[2,2]=1
        cam=xyz@w2c[:3,:3].T+w2c[:3,3]; z=cam[:,2]; x,y=cam[:,0],cam[:,1]
        keep=(z>.18)&(np.sum((camera[:3,3]-xyz)*norm,axis=1)>0)
        ids=np.flatnonzero(keep); entries=[]; pointids=[]; depths=[]; alphas=[]
        # For isotropic covariance, J J^T gives full 2D covariance incl xy coupling.
        for i in ids:
            zz=z[i]; fx,fy=K[0,0],K[1,1]; u=fx*x[i]/zz+K[0,2]; v=fy*y[i]/zz+K[1,2]
            J=np.array([[fx/zz,0,-fx*x[i]/zz**2],[0,fy/zz,-fy*y[i]/zz**2]])
            cov=(SCALE**2)*(J@J.T)+np.eye(2)*.18
            radius=min(20,3*math.sqrt(float(np.max(np.linalg.eigvalsh(cov)))))
            lx=max(0,int(math.floor(u-radius))); hx=min(W,int(math.ceil(u+radius))); ly=max(0,int(math.floor(v-radius))); hy=min(H,int(math.ceil(v+radius)))
            if lx>=hx or ly>=hy: continue
            xx,yy=np.meshgrid(np.arange(lx,hx),np.arange(ly,hy)); d=np.column_stack([xx.ravel()+.5-u,yy.ravel()+.5-v]); exponent=np.sum((d@np.linalg.inv(cov))*d,axis=1); good=exponent<=9
            if not good.any(): continue
            p=(yy.ravel()*W+xx.ravel())[good]; a=ALPHA*np.exp(-.5*exponent[good]); count=len(p)
            entries.append(p); pointids.append(np.full(count,i,dtype=np.int32)); depths.append(np.full(count,zz)); alphas.append(a)
        px=np.concatenate(entries); pid=np.concatenate(pointids); d=np.concatenate(depths); a=np.concatenate(alphas)
        order=np.lexsort((d,px)); px=px[order]; pid=pid[order]; a=a[order]
        first=np.r_[0,1+np.flatnonzero(px[1:]!=px[:-1])]; counts=np.diff(np.r_[first,len(px)])
        logs=np.log1p(-a); prior=np.cumsum(logs)-logs; before=np.repeat(prior[first],counts); weights=a*np.exp(prior-before)
        self.px=px; self.pid=pid; self.w=weights; self.n=len(xyz); self.bg=np.clip(1-np.bincount(px,weights=weights,minlength=PIX),0,1)
        self.denom=np.bincount(pid,weights=weights**2,minlength=self.n)
    def render(self,colors):
        return np.column_stack([np.bincount(self.px,weights=self.w*colors[self.pid,j],minlength=PIX)+.50*self.bg for j in range(3)])
    def grad(self,res):
        return np.column_stack([np.bincount(self.pid,weights=self.w*res[self.px,j],minlength=self.n) for j in range(3)])

def read(root):
    def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
    manifest=root/'manifest.json'; transforms=root/'transforms.json'
    assert sha(manifest)=='15bfb6725a0e4640fb80faf8b02a1233ff3e3778a08ae16cfef7eeb1333f6530'
    assert sha(transforms)=='670c2fee3fd252c5625ff95e98122ac8dfcd1ea352a70cad0eec88abc14687ee'
    m=json.loads(manifest.read_text()); t=json.loads(transforms.read_text()); groups={s:[] for s in ('train','val','test')}
    for r,f in zip(m['frames'],t['frames']):
        assert f['file_path']==r['file']; assert f['transform_matrix']==r['c2wOpenGL']; assert sha(root/r['file'])==r['sha256']; assert np.max(abs(np.array(r['c2wOpenCV'])@np.array(r['w2cOpenCV'])-np.eye(4)))<1e-12
        groups[r['split']].append(r)
    assert [len(groups[s]) for s in groups]==[16,4,4]; centers=[{r['center_id'] for r in g} for g in groups.values()]; assert sum(map(len,centers))==len(set.union(*centers))==12
    assert all(t[s+'_filenames']==[r['file'] for r in groups[s]] for s in groups)
    return m,groups

def target(root,r):
    with Image.open(root/r['file']) as im:return np.array(im.resize((W,H),Image.Resampling.BOX)).reshape(PIX,3)/255.
def ssim(a,b):
    # Standard local SSIM formula, uniform 7x7 valid windows, RGB mean, no external deps.
    x=a.reshape(H,W,3); y=b.reshape(H,W,3); c1=.01**2; c2=.03**2
    def avg(z): return np.lib.stride_tricks.sliding_window_view(z,(7,7),axis=(0,1)).mean(axis=(-1,-2))
    mx,my=avg(x),avg(y); vx=avg(x*x)-mx*mx; vy=avg(y*y)-my*my; cov=avg(x*y)-mx*my
    return float(np.mean((2*mx*my+c1)*(2*cov+c2)/((mx*mx+my*my+c1)*(vx+vy+c2))))
def metrics(a,b):
    mse=float(np.mean((a-b)**2));return {'mse':mse,'psnr_db':-10*math.log10(max(mse,1e-15)),'ssim_7x7_uniform_valid_rgb':ssim(a,b)}
def png(p,a):Image.fromarray(np.rint(np.clip(a.reshape(H,W,3),0,1)*255).astype(np.uint8)).save(p)
def run(root,out):
    start=time.perf_counter(); cpu=time.process_time(); out.mkdir(exist_ok=False)
    def bound():
        if time.process_time()-cpu>DEADLINE_SEC or time.perf_counter()-start>60:raise TimeoutError('local bounded proof stopped')
    m,g=read(root); xyz,norm=surfaces(m['geometry']); raster={}; truth={}
    for split in g:
        for r in g[split]:
            bound(); raster[r['file']]=SparseRaster(xyz,norm,r); truth[r['file']]=target(root,r)
    train=[r['file'] for r in g['train']]; co=np.full((len(xyz),3),.5); before=co.copy(); denom=sum(raster[k].denom for k in train)[:,None]; history=[]
    for it in range(NITER):
        bound(); grad=np.zeros_like(co); loss=0.
        for k in train:
            p=raster[k].render(co); res=p-truth[k]; grad+=raster[k].grad(res); loss+=float(np.mean(res*res))
        # Jacobi preconditioned gradient with small relaxation; no test/val feedback.
        co=np.clip(co-.35*grad/(denom+.1),0,1); history.append(loss/len(train))
    summary={}; rows=[]
    for split in g:
        for r in g[split]:
            bound(); k=r['file']; pred=raster[k].render(co); gt=truth[k]; a=metrics(raster[k].render(before),gt); b=metrics(pred,gt)
            rows.append({'file':k,'split':split,'initial':a,'trained':b})
            if split=='test':
                n=Path(k).stem; png(out/(n+'-truth.png'),gt); png(out/(n+'-pred.png'),pred)
        q=[r for r in rows if r['split']==split]; summary[split]={which:{metric:float(np.mean([r[which][metric] for r in q])) for metric in q[0][which]} for which in ('initial','trained')}
    np.savez_compressed(out/'fitted-gaussians.npz',means=xyz,normal=norm,rgb=co,sigma=np.array(SCALE),alpha=np.array(ALPHA))
    report={'status':'PASS','scope':'fixed geometry isotropic 3D Gaussian RGB fit, not full gsplat/Nerfstudio','resolution':[W,H],'num_gaussians':len(xyz),'iterations':NITER,'train_history_mse':history,'summary':summary,'views':rows,'cpu_seconds':time.process_time()-cpu,'elapsed_seconds':time.perf_counter()-start,'LPIPS':'not measured: package/weights unavailable, no download','geometry_initialization':'procedurally known generic box geometry only, no color/pattern values used','test_policy':'entire held-out centres; no training or hyperparameter tuning on validation/test'}
    (out/'metrics.json').write_text(json.dumps(report,indent=2)+'\n'); print(json.dumps({k:report[k] for k in ['status','num_gaussians','cpu_seconds','elapsed_seconds','summary']},indent=2))
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('dataset',type=Path);a.add_argument('output',type=Path);opts=a.parse_args();run(opts.dataset,opts.output)
