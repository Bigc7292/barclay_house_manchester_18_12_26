"""Original single-thread genuine positional MLP NeRF, analytical NumPy backprop.
Synthetic-only; not the pinned GPU model, Zip-NeRF, SMERF, or a production viewer."""
import os
for k in ("OMP_NUM_THREADS","OPENBLAS_NUM_THREADS","MKL_NUM_THREADS","BLIS_NUM_THREADS","NUMEXPR_NUM_THREADS"):os.environ[k]="1"
import argparse, ctypes, html, json, math, time
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from worker import load,rays,image,metric,png,sha,MANIFEST,TRANSFORMS
W,H=80,60
S=32; B=128; NEAR=.05; FAR=9.; MAX_STEPS=2500; TRAIN_WALL=62.; MAX_WALL=88.
SEED=32193
def encode(x,L):
    q=x[...,None,:]*(np.pi*2.**np.arange(L,dtype=x.dtype))[:,None]
    return np.concatenate([x,np.sin(q).reshape(*x.shape[:-1],-1),np.cos(q).reshape(*x.shape[:-1],-1)],axis=-1)
def sigmoid(x):return 1/(1+np.exp(-np.clip(x,-30,30)))
def init(rng,dtype=np.float32):
    def w(a,b):return (rng.standard_normal((a,b))*np.sqrt(2/a)).astype(dtype)
    def z(n):return np.zeros(n,dtype=dtype)
    return {"w1":w(33,32),"b1":z(32),"w2":w(32,32),"b2":z(32),"wd":w(32,1)*.25,"bd":z(1)-1.8,"wc":w(32+15,3)*.5,"bc":z(3)}
def render(p,o,d,rng=None,grad=False):
    n=len(o); dtype=o.dtype; delta=(FAR-NEAR)/S
    t=NEAR+delta*(np.arange(S,dtype=dtype)[None,:]+(rng.random((n,S),dtype=np.float32) if rng is not None else .5))
    x=o[:,None,:]+t[...,None]*d[:,None,:]
    q=encode(x.reshape(-1,3)/4,5)
    a=q@p["w1"]+p["b1"];h=np.maximum(a,0)
    b=h@p["w2"]+p["b2"];j=np.maximum(b,0)
    raw=(j@p["wd"]+p["bd"]).reshape(n,S); sig=np.logaddexp(0,raw)
    de=np.broadcast_to(encode(d,2)[:,None,:],(n,S,15)).reshape(-1,15)
    z=np.concatenate((j,de),axis=1); rgb=sigmoid(z@p["wc"]+p["bc"]).reshape(n,S,3)
    tau=sig*delta
    trans=np.exp(-np.concatenate((np.zeros((n,1),dtype=dtype),np.cumsum(tau[:,:-1],axis=1)),axis=1))
    wt=trans*(-np.expm1(-tau)); end=np.exp(-tau.sum(axis=1,keepdims=True))
    contributions=wt[...,None]*rgb; col=contributions.sum(axis=1)+.5*end
    if not grad:return col
    def backward(g):
        # dC/dtau_j = T_after_j*rgb_j - (all later weighted RGB + terminal background).
        after=trans*np.exp(-tau)
        suffix=np.cumsum(contributions[:,::-1,:],axis=1)[:,::-1,:]-contributions+.5*end[:,None,:]
        ds=(g[:,None,:]*(after[...,None]*rgb-suffix)).sum(axis=-1)*delta*sigmoid(raw)
        dc=(g[:,None,:]*wt[...,None]*rgb*(1-rgb)).reshape(-1,3)
        ds=ds.reshape(-1,1); dj=dc@p["wc"][:32,:].T+ds@p["wd"].T
        db=dj*(b>0); da=(db@p["w2"].T)*(a>0)
        return {"w1":q.T@da,"b1":da.sum(0),"w2":h.T@db,"b2":db.sum(0),"wd":j.T@ds,"bd":ds.sum(0),"wc":z.T@dc,"bc":dc.sum(0)}
    return col,backward
def finite_gradient():
    r=np.random.default_rng(8); p=init(r,np.float64)
    o=r.normal(size=(3,3));d=r.normal(size=(3,3));d/=np.linalg.norm(d,axis=1,keepdims=True)
    y=r.random((3,3)); pred,bw=render(p,o,d,grad=True); deriv=bw(2*(pred-y)/pred.size)
    error=0.; checked=0
    for k in p:
        for ix in [np.unravel_index(i,p[k].shape) for i in (0,p[k].size//2,p[k].size-1)]:
            old=p[k][ix];eps=1e-5;p[k][ix]=old+eps;u=np.mean((render(p,o,d)-y)**2)
            p[k][ix]=old-eps;l=np.mean((render(p,o,d)-y)**2);p[k][ix]=old
            e=abs(float((u-l)/(2*eps)-deriv[k][ix]));error=max(error,e);checked+=1
    assert error<1e-6,(error,checked)
    return {"checked":checked,"max_absolute_error":error}
def run(root,out):
    start=time.monotonic()
    try:ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
    except Exception:pass
    rng=np.random.default_rng(SEED);p=init(rng);initial={k:v.copy() for k,v in p.items()}
    gradproof=finite_gradient();g=load(root);out.mkdir(exist_ok=False)
    print("gradient verified",gradproof,flush=True)
    # Exact neutral train only; no manifest geometry, depths, lighting or authored colors used.
    tr=[]
    for r in g["train"]:
        o,d=rays(r,W,H);tr.append((o.astype(np.float32),d.astype(np.float32),image(root,r,W,H).reshape(-1,3)))
    O,D,Y=[np.concatenate([t[i] for t in tr]) for i in range(3)]
    mom={k:np.zeros_like(v) for k,v in p.items()};var={k:np.zeros_like(v) for k,v in p.items()}
    hist=[];started=time.monotonic()
    for it in range(1,MAX_STEPS+1):
        if time.monotonic()-start>TRAIN_WALL:break
        ix=rng.integers(0,len(Y),B);y=Y[ix];pred,bw=render(p,O[ix],D[ix],rng,True)
        loss=float(np.mean((pred-y)**2)); assert np.isfinite(loss)
        grad=bw(2*(pred-y)/pred.size);lr=.003*(.5+.5*(1-it/MAX_STEPS))
        for k in p:
            gg=grad[k];mom[k]=.9*mom[k]+.1*gg;var[k]=.999*var[k]+.001*gg*gg
            p[k]-=lr*(mom[k]/(1-.9**it))/(np.sqrt(var[k]/(1-.999**it))+1e-8)
        hist.append(loss)
        if it%250==0:print("step",it,"loss",round(loss,5),"elapsed",round(time.monotonic()-start,2),flush=True)
    train_seconds=time.monotonic()-started
    assert len(hist)>=100
    np.savez(out/"learned-nerf.npz",**p)
    with np.load(out/"learned-nerf.npz",allow_pickle=False) as weights:
        assert all(np.array_equal(weights[k],p[k]) for k in p)
        p={k:weights[k].copy() for k in p}
    rows=[]
    def predict(pp,o,d):return np.concatenate([render(pp,o[i:i+256],d[i:i+256]) for i in range(0,len(o),256)]).reshape(H,W,3)
    for split in ("val","test"):
        for r in g[split]:
            if time.monotonic()-start>MAX_WALL-3:raise RuntimeError("evaluation exceeded wall budget")
            o,d=rays(r,W,H);o=o.astype(np.float32);d=d.astype(np.float32);gt=image(root,r,W,H)
            a,b=predict(initial,o,d),predict(p,o,d)
            name=r["center_id"]; row={"center":name,"split":split,"initial":metric(a,gt),"trained":metric(b,gt)};rows.append(row)
            png(out/(name+"-truth.png"),gt);png(out/(name+"-before.png"),a);png(out/(name+"-nerf.png"),b)
    summary={s:{phase:{k:float(np.mean([r[phase][k] for r in rows if r["split"]==s])) for k in rows[0][phase]} for phase in ("initial","trained")} for s in ("val","test")}
    delta={k:float(np.mean(abs(p[k]-initial[k]))) for k in p}
    assert delta["wd"]>0 and delta["wc"]>0 and all(np.isfinite(v).all() for v in p.values())
    report={"status":"ACTUAL_BOUNDED_CPU_NERF","scope":"generic synthetic only; no G13, no Zip-NeRF/SMERF, not GPU comparator or production quality","resolution":[W,H],"steps":len(hist),"rays_per_step":B,"samples_per_ray":S,"ray_bounds_m":[NEAR,FAR],"positional_frequencies":5,"direction_frequencies":2,"architecture":"two 32-wide ReLU layers; density softplus and view-conditioned RGB sigmoid; alpha compositing, analytical backprop; Adam","seed":SEED,"train_seconds":train_seconds,"elapsed_seconds":time.monotonic()-start,"finite_difference":gradproof,"summary":summary,"views":rows,"loss":hist,"mean_abs_parameter_change":delta,"split_counts":[20,5,5],"geometry_prior":"none","manifest":MANIFEST,"transforms":TRANSFORMS,"checkpoint_sha256":sha(out/"learned-nerf.npz"),"checkpoint_reload":"PASS"}
    (out/"metrics.json").write_text(json.dumps(report,indent=2)+"\n")
    # Preserve pixel-perfect originals; contact sheet uses nearest-neighbor enlargement.
    zoom=3; cellx=W*zoom;celly=H*zoom;header=48;line=22
    tests=[r for r in rows if r["split"]=="test"]
    sheet=Image.new("RGB",(cellx*3,header+len(tests)*(celly+line)),"#171b23");draw=ImageDraw.Draw(sheet)
    draw.text((8,4),"GENUINE CPU NeRF | 80x60 | held-out cameras (not trained)",fill="white")
    for i,hdr in enumerate(("Ground truth","Untrained NeRF","Trained NeRF")):draw.text((i*cellx+8,27),hdr,fill="white")
    for rowidx,r in enumerate(tests):
        top=header+rowidx*(celly+line)
        for i,k in enumerate(("truth","before","nerf")):
            with Image.open(out/(r["center"]+"-"+k+".png")) as im:sheet.paste(im.resize((cellx,celly),Image.Resampling.NEAREST),(i*cellx,top))
        draw.text((8,top+celly+3),f'{r["center"]} | {r["initial"]["psnr_db"]:.2f} -> {r["trained"]["psnr_db"]:.2f} dB',fill="white")
    sheet.save(out/"heldout-contact.png")
    rows_html=[]
    for r in tests:
        imgs="".join(f'<figure><img src="{r["center"]}-{s}.png" alt="{s}"><figcaption>{label}</figcaption></figure>' for s,label in (("truth","Reference"),("before","Before training"),("nerf","Trained NeRF")))
        rows_html.append(f'<h2>{r["center"]}: {r["initial"]["psnr_db"]:.2f} to {r["trained"]["psnr_db"]:.2f} dB</h2><div class="row">{imgs}</div>')
    (out/"compare.html").write_text('<!doctype html><meta charset="utf-8"><title>Genuine NeRF CPU proof</title><style>body{font:16px system-ui;background:#171b23;color:white;max-width:1000px;margin:auto;padding:20px}.row{display:flex;gap:8px}figure{margin:0;flex:1}img{width:100%;image-rendering:pixelated}</style><h1>Genuine NeRF CPU proof (original synthetic room)</h1><p>Low-resolution fixed-light held-out images. Not real Barclay House, not a live model, not final photorealism.</p>'+f'<p>{len(hist)} training steps, {train_seconds:.2f}s CPU wall-time. Test mean PSNR: {summary["test"]["initial"]["psnr_db"]:.2f} to {summary["test"]["trained"]["psnr_db"]:.2f} dB.</p>'+"".join(rows_html),encoding="utf-8")
    print(json.dumps({k:report[k] for k in ("steps","train_seconds","elapsed_seconds","summary","finite_difference","checkpoint_sha256")},indent=2),flush=True)
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("dataset",type=Path);p.add_argument("new_output",type=Path);a=p.parse_args();run(a.dataset,a.new_output)
