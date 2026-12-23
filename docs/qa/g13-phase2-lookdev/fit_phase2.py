"""Local G13 phase2 fixed-geometry color/opacity fit; no external data transfer."""
import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','BLIS_NUM_THREADS'): os.environ[k]='1'
import sys, ctypes, json, time
from pathlib import Path
import numpy as np
from PIL import Image
HOME=Path.home()
sys.path.insert(0,str(HOME/'bh-g13-local-nerf-proof'))
from adapter import load,sha
from fit_full60k_color_opacity import Raster as LegacyRaster,covariances,finite_check
from train_local import metric
# Same projection and alpha compositor as the archived 60K fit; only radius cap scales for high-res evaluation.
import inspect
source=inspect.getsource(LegacyRaster).replace('class Raster:', 'class Raster:').replace('10.,3*np.sqrt','(10.*W/160),3*np.sqrt').replace('range(1,11)','range(1,int(np.ceil(10.*W/160))+1)')
import math
exec(source)
ROOT=Path(__file__).resolve().parent
OLD=HOME/'bh-g13-local-nerf-proof'
CAP=HOME/'bh-g13-capture-proof'/'medium'
PHASE2=HOME/'bh-g13-depth-proof'/'phase2'
SEED70=HOME/'bh-g13-depth-proof'/'export-union'/'gaussians-initial.npz'
SEED75=HOME/'bh-g13-depth-proof'/'export-phase2-union'/'gaussians-initial.npz'
SHA70='2bd1567ce7fd3356dfc1797abfdfE5085c25177e5184faa34502ee9670b62b88'.lower()
SHA75='04d664c99e897438a0cae12e175c3767ea93c5ba55ed910bc26b07e31612f45e'
SHA_PHASE2='c9ca7f12b7d12592a91085f1ba967e8846b751cab3f046cec1f35334da2949b0'
RESERVED={'c03','c16','c20','c35'}; NEW_IDS={'c04','c07','c10','c14','c17','c21','c24','c34'}
def frames():
    ledger=OLD/'LOCAL-PROOF-SCOPE.json'
    g,m=load(CAP,CAP/'capture-metadata.json',ledger,sha(ledger))
    assert len(g['train'])==24 and len(g['val'])==len(g['test'])==4
    A=np.array(m['normalization_world_to_training']); raw=PHASE2/'capture-metadata.json'
    assert sha(raw)==SHA_PHASE2
    j=json.loads(raw.read_text(encoding='utf8'))
    assert j['uniqueFrames']==16 and not j['errors'] and not j['assets']
    split_by_center={f['center_id']:f['split'] for f in m['frames']}
    assert not (NEW_IDS & (RESERVED|{c for c,s in split_by_center.items() if s!='train'}))
    out=[]; ids=set()
    for x in j['frames']:
        if x['file'].startswith('repeat-'): continue
        assert x['pose']['split']=='train' and x['pose']['centerId'] in NEW_IDS
        assert x['file'] not in ids and sha(PHASE2/x['file'])==x['sha256'];ids.add(x['file'])
        assert x['rightsAudit']['rejected']==[] and x['backdropAudit']['remainingStreetPhotoMaterialReferences']==0
        assert set(t['source'] for t in x['rightsAudit']['textures'])<={'original solid texel, no source image','existing procedural renderer; rights pending'}
        assert set(t['source'] for t in x['rightsAudit']['slots'])<={'existing procedural/fallback slot; rights pending','original procedural proxy'}
        cv=np.array(x['c2wOpenCV']); inv=np.array(x['w2cOpenCV'])
        assert np.max(abs(cv@inv-np.eye(4)))<1e-6 and np.max(abs(cv@np.diag([1,-1,-1,1])-np.array(x['c2wOpenGL'])))<1e-6
        cv[:3,3]=A[:3,:3]@cv[:3,3]+A[:3,3]; k=x['K'];K=[[k['fx'],0,k['cx']],[0,k['fy'],k['cy']],[0,0,1]]
        out.append(dict(file=x['file'],width=x['width'],height=x['height'],K=K,w2cOpenCV=np.linalg.inv(cv).tolist(),path=str(PHASE2/x['file']),center_id=x['pose']['centerId'],split='train'))
    assert len(out)==16 and {f['center_id'] for f in out}==NEW_IDS
    for split in g.values():
        for x in split: x['path']=str(CAP/x['file'])
    for x in out:
        for y in g['val']+g['test']:
            assert np.linalg.norm(np.linalg.inv(x['w2cOpenCV'])[:3,3]-np.linalg.inv(y['w2cOpenCV'])[:3,3])>1e-3
    return g,out,A
def seed(path,expected,A,n):
    assert sha(path)==expected
    with np.load(path,allow_pickle=False) as z:
        fixed={k:z[k].copy() for k in ('means','scales','quats')}
        C=z['colors'].astype(float);O=z['opacities'].astype(float).reshape(-1)
    assert fixed['means'].shape==C.shape==(n,3) and O.shape==(n,) and fixed['quats'].shape==(n,4)
    assert all(np.isfinite(x).all() for x in [*fixed.values(),C,O])
    xyz=fixed['means'].astype(float)@A[:3,:3].T+A[:3,3]
    cov=covariances(fixed['scales'].astype(float)*A[0,0],fixed['quats'].astype(float))
    return fixed,xyz,cov,C,O
def img(f,W,H):
    with Image.open(f['path']) as im:return np.asarray(im.convert('RGB').resize((W,H),Image.Resampling.BOX),dtype=np.float32).reshape(-1,3)/255.
def png(p,v,W,H):Image.fromarray(np.rint(np.clip(v.reshape(H,W,3),0,1)*255).astype(np.uint8)).save(p)
def eval_model(r,C,O,gt,W,H):
    pred=r.evaluate(C,O)
    proj=np.bincount(r.px,minlength=W*H).reshape(H,W)
    trans=np.exp(np.bincount(r.px,weights=np.log1p(-O[r.pid]*r.k),minlength=W*H)).reshape(H,W)
    return pred,proj,trans,{'no_projected_point_pct':float(100*np.mean(proj==0)),'opaque_coverage_pct':float(100*np.mean(trans<.1)),'mostly_background_pct':float(100*np.mean(trans>.8)),**metric(pred.reshape(H,W,3),gt.reshape(H,W,3))}
def run():
    try:ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
    except Exception:pass
    start=time.monotonic();fd=finite_check();g,new,A=frames()
    _,xyz70,cov70,C70,O70=seed(SEED70,SHA70,A,70284)
    fixed,xyz,cov,C0,O0=seed(SEED75,SHA75,A,74958)
    out=ROOT/'phase2-fit-001';out.mkdir(exist_ok=False)
    C=C0.copy();O=O0.copy();train=g['train']+new
    W,H=128,85
    # Fixed legacy 10px cap while training; precompute only the 40 allowed train views.
    batches=[(LegacyRaster(xyz,cov,f,W,H),img(f,W,H)) for f in train]
    rng=np.random.default_rng(2026);epochs=[];updates=0
    for epoch in range(5):
        loss=[]
        for idx in rng.permutation(len(batches)):
            if time.monotonic()-start>105: break
            r,y=batches[idx];pred,gc,dc,go,do=r.evaluate(C,O,y);loss.append(float(np.mean((pred-y)**2)))
            C=np.clip(C-.075*(gc+.01*(C-C0))/(dc[:,None]+.18),0,1)
            O=np.clip(O-.012*(go+.03*(O-O0))/(do+.25),.15,.98);updates+=1
        if loss:epochs.append(float(np.mean(loss)))
    assert updates>=40 and np.mean(abs(C-C0))>0 and np.mean(abs(O-O0))>0
    del batches
    for W,H in ((160,107),(320,213)):
        dest=out/f'{W}x{H}';dest.mkdir()
        rows=[]
        for split in ('val','test'):
            for f in g[split]:
                gt=img(f,W,H);view=Path(f['file']).stem;png(dest/(view+'-truth.png'),gt,W,H)
                r70=Raster(xyz70,cov70,f,W,H);r75=Raster(xyz,cov,f,W,H)
                row=dict(file=f['file'],split=split)
                for name,r,colors,opacity in [('seed70',r70,C70,O70),('seed75',r75,C0,O0),('fit75',r75,C,O)]:
                    pred,proj,trans,metrics=eval_model(r,colors,opacity,gt,W,H)
                    png(dest/(view+'-'+name+'.png'),pred,W,H)
                    np.savez_compressed(dest/(view+'-'+name+'-coverage.npz'),proj=proj,trans=trans.astype(np.float32))
                    row[name]=metrics
                rows.append(row)
                print(W,view,row['seed75']['psnr_db'],row['fit75']['psnr_db'],flush=True)
        summary={s:{phase:{k:float(np.mean([r[phase][k] for r in rows if r['split']==s])) for k in rows[0][phase]} for phase in ('seed70','seed75','fit75')} for s in ('val','test')}
        (dest/'metrics.json').write_text(json.dumps(dict(resolution=[W,H],radius_cap=10*W/160,summary=summary,views=rows),indent=2))
    np.savez_compressed(out/'learned-color-opacity.npz',**fixed,colors=C.astype(np.float32),opacities=O.astype(np.float32))
    with np.load(out/'learned-color-opacity.npz',allow_pickle=False) as z:assert all(np.array_equal(z[k],v) for k,v in fixed.items())
    assert sha(SEED70)==SHA70 and sha(SEED75)==SHA75
    report=dict(status='LOCAL_PHASE2_FIXED_GEOMETRY_COLOR_OPACITY_FIT',train_count=len(train),updates=updates,epochs=epochs,train_resolution=[128,85],gradient_check=fd,source70_sha=SHA70,source75_sha=SHA75,output_sha=sha(out/'learned-color-opacity.npz'),mean_color_change=float(np.mean(abs(C-C0))),mean_opacity_change=float(np.mean(abs(O-O0))),seconds=time.monotonic()-start,external='HOLD',fixed_xyz_scales_quaternions_exact=True)
    (out/'summary.json').write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True)
if __name__=='__main__':run()
