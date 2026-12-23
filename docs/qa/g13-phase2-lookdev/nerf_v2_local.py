"""G13 local true-NeRF v2 PILOT, not gsplat. Source-only until explicitly run.
No external data/network. --self-test uses synthetic arrays only.
Training uses exact 56 training-only headings and accepted measured opaque TRAIN depth.
Inference never accepts measured depth and predicts learned volume density/RGB.
"""
from __future__ import annotations
import os
for _k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','BLIS_NUM_THREADS','NUMEXPR_NUM_THREADS'):os.environ[_k]='1'
import argparse,ctypes,hashlib,json,math,time,gc
from pathlib import Path
import numpy as np
from PIL import Image
HOME=Path.home(); ROOT=Path(__file__).resolve().parent
OLD=HOME/'bh-g13-local-nerf-proof'; MED=HOME/'bh-g13-capture-proof'/'medium'
DEP=HOME/'bh-g13-depth-proof'
OBS=DEP/'adjacent-storage-west'/'export-proportional20-25'/'gaussians-initial.npz'
OBS_SHA='af900232ad16c0e8f9e4d3e6c9690940a0852c41ba74f149c380276b33770e1a'
LEDGER_SHA='b6a6a93fd30ba62fae4d07079765684197c7cc3cb0a9b831bc0b7fabf9dc9181'
ORIGINAL_SHA='4915215f4a4ad0f93fb43fa451a1889dcea872fbc78a38cb568b14d3f865df46'
BASE_DEPTH_SHA={'2abad9aa43488034597642d63776b5d1c632b5a35df9fd47f018cbb05f098f52','5d71a1b05e2d11af4e85abe1a29ae2def57e8dec5eee5ad0f64a5f2bd8634e24'}
PHASE_SHA={'phase2':'c9ca7f12b7d12592a91085f1ba967e8846b751cab3f046cec1f35334da2949b0','phase3-combined':'1bdf7a18d3aab7eece04762331884ae43248cb1f02472ecd929490742585d94e'}
RESERVE={'c03','c16','c20','c35'}; LONGITUDINAL={'c02','c05','c31','c41'}
OLD_META_SHA='df834f52c1848ba187dad838058af26638925df29a3d2155667fd897244de04b'
SEED=32193; WIDTH=64; LP=8; LD=4; BATCH=128; TRAIN_W=160;TRAIN_H=107; COARSE=24; FINE=24
STEPS_CAP=1000; TRAIN_WALL_CAP=120.; SCORE_WALL_CAP=180.
MIN_AVAILABLE=1500*1024**2; MAX_RSS=2*1024**3
def sha(p):
    h=hashlib.sha256()
    with Path(p).open('rb') as f:
        for b in iter(lambda:f.read(1<<20),b''):h.update(b)
    return h.hexdigest()
def mem():
    # Fail closed if Windows laptop telemetry cannot be measured.
    class MS(ctypes.Structure):
        _fields_=[('dwLength',ctypes.c_ulong),('dwMemoryLoad',ctypes.c_ulong)]+[(x,ctypes.c_ulonglong) for x in ('ullTotalPhys','ullAvailPhys','ullTotalPageFile','ullAvailPageFile','ullTotalVirtual','ullAvailVirtual','ullAvailExtendedVirtual')]
    class PM(ctypes.Structure):
        _fields_=[('cb',ctypes.c_ulong),('PageFaultCount',ctypes.c_ulong)]+[(x,ctypes.c_size_t) for x in ('PeakWorkingSetSize','WorkingSetSize','QuotaPeakPagedPoolUsage','QuotaPagedPoolUsage','QuotaPeakNonPagedPoolUsage','QuotaNonPagedPoolUsage','PagefileUsage','PeakPagefileUsage')]
    a=MS();a.dwLength=ctypes.sizeof(a);b=PM();b.cb=ctypes.sizeof(b)
    assert ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(a))
    get=ctypes.windll.kernel32.GetCurrentProcess;get.restype=ctypes.c_void_p
    query=ctypes.windll.psapi.GetProcessMemoryInfo;query.argtypes=[ctypes.c_void_p,ctypes.POINTER(PM),ctypes.c_ulong];query.restype=ctypes.c_int
    assert query(get(),ctypes.byref(b),b.cb)
    return {'available_bytes':int(a.ullAvailPhys),'rss_bytes':int(b.WorkingSetSize),'peak_bytes':int(b.PeakWorkingSetSize)}
def guard():
    m=mem()
    if m['available_bytes']<MIN_AVAILABLE or m['peak_bytes']>MAX_RSS:raise RuntimeError(f'memory gate HOLD {m}')
    return m
def low_priority():
    get=ctypes.windll.kernel32.GetCurrentProcess;get.restype=ctypes.c_void_p
    setp=ctypes.windll.kernel32.SetPriorityClass;setp.argtypes=[ctypes.c_void_p,ctypes.c_uint]
    assert setp(get(),0x4000),'below-normal priority not established'
def safe_file(root,name,ext):
    assert isinstance(name,str) and Path(name).name==name and name.endswith(ext) and not name.startswith('repeat-')
    p=(root/name).resolve();assert p.is_relative_to(root.resolve()) and p.is_file()
    return p
def transform_context():
    # Local rights gate; not external clearance.
    ledger=OLD/'LOCAL-PROOF-SCOPE.json';assert sha(ledger)==LEDGER_SHA
    r=json.loads(ledger.read_text(encoding='utf-8-sig'))
    assert r['status']=='USER_DIRECTED_LOCAL_ML_PROOF' and r['capture_metadata_sha256']==ORIGINAL_SHA
    assert r['allowed_use']==['local-ml-training'] and r['external_training_transfer_production']=='HOLD'
    assert r['user_directed_local_proof'] is True and r['rights_not_certified'] is True
    m=OLD/'actual-local-proof'/'model-metadata.json';assert sha(m)==OLD_META_SHA
    old=json.loads(m.read_text());A=np.array(old['normalization_world_to_training'],float)
    assert np.allclose(A[:3,:3],np.eye(3)*A[0,0]) and A[0,0]>0
    assert 0<old['near_training']<old['far_training']
    return A,float(old['near_training']),float(old['far_training']),old
def validate_frame_identity(f,allowed):
    c=f['pose']['centerId'];split=f['pose']['split']
    assert split in allowed and c not in RESERVE and f['file']==f['pose']['id']+'.png'
    if split=='train':assert c not in LONGITUDINAL
    else:assert c in LONGITUDINAL
    cv=np.asarray(f['c2wOpenCV'],float);iv=np.asarray(f['w2cOpenCV'],float)
    assert cv.shape==iv.shape==(4,4) and np.isfinite(cv).all()
    assert np.max(abs(cv@iv-np.eye(4)))<1e-6 and np.max(abs(cv[:3,:3].T@cv[:3,:3]-np.eye(3)))<1e-6
    assert np.linalg.det(cv[:3,:3])>.999999
    assert np.max(abs(cv@np.diag([1,-1,-1,1])-np.asarray(f['c2wOpenGL'])))<1e-6
    k=f['K'];assert isinstance(k,dict) and all(np.isfinite(k[x]) for x in ('fx','fy','cx','cy')) and k['fx']>0 and k['fy']>0
    assert (f['width'],f['height'])==(1024,683)
    assert f['timeOfDay']=='noon' and not f['rightsAudit']['rejected'] and not f['backdropAudit']['remainingStreetPhotoMaterialReferences']
    return c
def train_manifests():
    # Metadata may describe heldout frames; only training files are ever opened here.
    a,near,far,_=transform_context();assert sha(OBS)==OBS_SHA
    original_path=MED/'capture-metadata.json';assert sha(original_path)==ORIGINAL_SHA
    original=json.loads(original_path.read_text(encoding='utf-8-sig'))
    old={f['pose']['id']:f for f in original['frames'] if f['pose']['split']=='train' and not f['file'].startswith('repeat-')}
    assert len(old)==24
    result=[];ids=set();centers={};used=set();old_seen=set()
    for name,n in (('depth',12),('alternate',12),('phase2',16),('phase3-combined',16)):
        root=DEP/name;mp=root/'capture-metadata.json';mh=sha(mp)
        assert mh not in used;used.add(mh)
        if name in ('depth','alternate'):assert mh in BASE_DEPTH_SHA
        else:assert mh==PHASE_SHA[name]
        m=json.loads(mp.read_text(encoding='utf-8-sig'))
        assert m['mode']=='depth' and m['uniqueFrames']==n and m['training']==n and m['heldOut']==0 and len(m['frames'])==n+1
        assert m['source']==original['source'] and m['sceneSha256']==original['sceneSha256'] and m['planSha256']==original['planSha256']
        if name=='phase3-combined':
            assert m['assembledFromPartial'] and m['assets'] is None and m['deniedLocalRequests'] is None and not m['errors']
            assert m['partial_request_ledger'].startswith('HOLD_UNSERIALIZED_')
            assert m['assemblyProvenance']['overlapExact'] and m['assemblyProvenance']['repeatExact'] and m['assemblyProvenance']['noPriorMutation']
            assert all(not v for v in m['continuationRequestLedger'].values())
        else:assert not m['errors'] and not m['assets'] and not m['deniedLocalRequests']
        first,last=m['frames'][0],m['frames'][-1]
        assert first['sha256']==last['sha256'] and first['depth']['sha256']==last['depth']['sha256'] and last['file'].startswith('repeat-')
        for f in m['frames'][:-1]:
            center=validate_frame_identity(f,{'train'}); fid=f['pose']['id']
            assert fid not in ids and f['rightsAudit']==original['frames'][0]['rightsAudit']
            assert f['K']==original['frames'][0]['K']
            ids.add(fid);centers[center]=centers.get(center,0)+1
            if name in ('depth','alternate'):
                o=old[fid];assert f['c2wOpenCV']==o['c2wOpenCV'] and f['K']==o['K'] and f['sha256']==o['sha256']
                old_seen.add(fid)
            else:assert fid not in old
            rgb=safe_file(root,f['file'],'.png');dep=safe_file(root,f['depth']['file'],'.rgba')
            assert sha(rgb)==f['sha256'] and sha(dep)==f['depth']['sha256']
            assert f['depth']['width']==256 and f['depth']['height']==171 and dep.stat().st_size==256*171*4
            result.append((root,f,rgb,dep))
    assert used==BASE_DEPTH_SHA|set(PHASE_SHA.values()) and set(old)==old_seen
    assert len(result)==56 and len(centers)==28 and set(centers.values())=={2} and not set(centers)&(RESERVE|LONGITUDINAL)
    return result,a,near,far
def score_manifest():
    # Explicit separate scoring phase only after completed train checkpoint.
    p=MED/'capture-metadata.json';assert sha(p)==ORIGINAL_SHA
    original=json.loads(p.read_text(encoding='utf-8-sig'));rows=[]
    for f in original['frames']:
        if f['pose']['split']=='train' or f['file'].startswith('repeat-'):continue
        c=validate_frame_identity(f,{'holdout','val','test','validation','heldout'})
        # Preserve exact previous center split: c02/c31 val and c05/c41 test.
        split='val' if c in {'c02','c31'} else 'test'
        r=safe_file(MED,f['file'],'.png');assert sha(r)==f['sha256'];rows.append((split,f,r))
    assert len(rows)==8 and {f['pose']['centerId'] for _,f,_ in rows}==LONGITUDINAL
    return rows
def rays(f,u,v,A):
    k=f['K'];cv=np.asarray(f['c2wOpenCV'],float)
    local=np.stack(((u-k['cx'])/k['fx'],(v-k['cy'])/k['fy'],np.ones_like(u)),axis=-1)
    norm=np.linalg.norm(local,axis=-1);d=local/norm[...,None]@cv[:3,:3].T
    o=A[:3,:3]@cv[:3,3]+A[:3,3]
    return np.broadcast_to(o,d.shape).astype(np.float32),d.astype(np.float32),norm
def render_grid(f,W,H,A):
    u,v=np.meshgrid((np.arange(W)+.5)*f['width']/W,(np.arange(H)+.5)*f['height']/H)
    o,d,_=rays(f,u.reshape(-1),v.reshape(-1),A);return o,d
def smooth_mask(zone,z):
    s=zone[1:-1,1:-1].copy(); z0=z[1:-1,1:-1]
    for d2,mask in ((z[1:-1,:-2],zone[1:-1,:-2]),(z[1:-1,2:],zone[1:-1,2:]),(z[:-2,1:-1],zone[:-2,1:-1]),(z[2:,1:-1],zone[2:,1:-1])):
        s &=mask&(abs(d2-z0)<.08+.018*z0)
    return s
def observed_depth(f,path,A):
    assert f['pose']['split']=='train' and f['pose']['centerId'] not in RESERVE|LONGITUDINAL
    dd=f['depth'];w,h=dd['width'],dd['height']
    a=np.frombuffer(path.read_bytes(),dtype=np.uint8).reshape(h,w,4)[::-1].copy()
    valid=~np.all(a==255,axis=-1)
    z=a.astype(np.float64)@np.array([1/256,1/65536,1/16777216,1/(255*16777216)])
    near,far=f['near'],f['far'];z=near*far/(far-z*(far-near))
    valid &= np.isfinite(z)&(z>=near)&(z<8.0)
    u,v=np.meshgrid((np.arange(w)+.5)*f['width']/w,(np.arange(h)+.5)*f['height']/h)
    k=f['K'];cv=np.stack(((u-k['cx'])/k['fx']*z,(v-k['cy'])/k['fy']*z,z),axis=-1)
    m=np.asarray(f['c2wOpenCV']);world=cv@m[:3,:3].T+m[:3,3]
    back=world@np.asarray(f['w2cOpenCV'])[:3,:3].T+np.asarray(f['w2cOpenCV'])[:3,3]
    assert np.max(abs(back[valid]-cv[valid]))<1e-8
    x,y,zz=world.transpose(2,0,1)
    poly=np.array([[-10.2,-2],[-4.75,-2-.270053*5.45],[-4.12,.55],[-4.25,1.85],[-10.2,1.85]])
    inside=np.zeros((h,w),bool);mind=np.full((h,w),np.inf)
    for P,Q in zip(poly,np.roll(poly,-1,axis=0)):
        ax,az=P;bx,bz=Q;dx,dz=Q-P
        if abs(dz)>1e-12:inside^=((az>zz)!=(bz>zz))&(x<(bx-ax)*(zz-az)/(bz-az)+ax)
        t=np.clip(((x-ax)*dx+(zz-az)*dz)/(dx*dx+dz*dz),0,1)
        mind=np.minimum(mind,np.hypot(x-ax-t*dx,zz-az-t*dz))
    room=valid&(inside|(mind<.14))&(y>=-.78)&(y<=2.53)
    # Exact bounded measured adjacent face gates copied from source-reviewed helpers.
    bath=valid&~room&np.isfinite(world).all(-1)&(m[2,3]<2.284-.01)&(abs(zz-2.284)<=.01)&(x>=-6.25+.01)&(x<=-4.25-.01)&(y>=-.7+.01)&(y<=2.45-.01)
    store=valid&~room&np.isfinite(world).all(-1)&(m[0,3]<-2.816-.01)&(abs(x+2.816)<=.01)&(zz>=1.35+.01)&(zz<=2.523-.01)&(y>=.01)&(y<=2.45-.01)
    dx=world[1:-1,2:]-world[1:-1,:-2];dy=world[2:,1:-1]-world[:-2,1:-1]
    normal=np.cross(dx,dy);mag=np.linalg.norm(normal,axis=-1);normal/=np.maximum(mag[...,None],1e-12)
    xyz=world[1:-1,1:-1];normal=np.where((normal*(m[:3,3]-xyz)).sum(-1,keepdims=True)<0,-normal,normal)
    sr=smooth_mask(room,z)&(mag>1e-7)
    sb=smooth_mask(bath,z)&(mag>1e-7)&(-normal[...,2]>=.99)
    ss=smooth_mask(store,z)&(mag>1e-7)&(-normal[...,0]>=.99)
    assert not np.any(sr&sb) and not np.any(sr&ss) and not np.any(sb&ss)
    accepted=sr|sb|ss;uu=u[1:-1,1:-1][accepted];vv=v[1:-1,1:-1][accepted]
    o,d,norm=rays(f,uu,vv,A)
    # Depth is axial camera Z, so convert to ray length in normalized training coordinates.
    t=(z[1:-1,1:-1][accepted]*norm*A[0,0]).astype(np.float32)
    return o,d,t,uu,vv,(int(sr.sum()),int(sb.sum()),int(ss.sum()))
def load_train_view(record,A,near,far):
    _,f,rgb,dep=record
    with Image.open(rgb) as im:
        im=im.convert('RGB');assert im.size==(1024,683)
        arr=np.array(im,dtype=np.uint8);low=np.array(im.resize((TRAIN_W,TRAIN_H),Image.Resampling.BOX),dtype=np.float32).reshape(-1,3)/255.
    o,d=render_grid(f,TRAIN_W,TRAIN_H,A)
    od,dd,td,u,v,counts=observed_depth(f,dep,A)
    assert len(td)>0
    inside=(td>near+.001)&(td<far-.001)&np.isfinite(td)
    outside=int((~inside).sum());od,dd,td,u,v=(q[inside] for q in (od,dd,td,u,v))
    # Exact depth pixel centers project to nearest source RGB pixel as in validated initializer.
    yd=arr[np.clip(v.astype(int),0,682),np.clip(u.astype(int),0,1023)].astype(np.float32)/255.
    return (o,d,low,od,dd,td,yd,counts+(outside,))
def encode(x,L):
    q=x[...,None,:]*(np.pi*2.**np.arange(L,dtype=x.dtype))[:,None]
    return np.concatenate([x,np.sin(q).reshape(*x.shape[:-1],-1),np.cos(q).reshape(*x.shape[:-1],-1)],axis=-1)
def sigmoid(x):return 1/(1+np.exp(-np.clip(x,-30,30)))
def init(rng,width=WIDTH,lp=LP,ld=LD,dtype=np.float32):
    def w(a,b):return (rng.standard_normal((a,b))*np.sqrt(2/a)).astype(dtype)
    def z(n):return np.zeros(n,dtype=dtype)
    return {'w1':w(3+6*lp,width),'b1':z(width),'w2':w(width,width),'b2':z(width),'wd':w(width,1)*.25,'bd':z(1)-1.8,'wc':w(width+3+6*ld,3)*.5,'bc':z(3)}
def intervals(t,near,far):
    assert t.ndim==2 and np.all(np.diff(t,axis=1)>=0) and np.all(t>=near) and np.all(t<=far)
    edges=np.concatenate([np.full((len(t),1),near,dtype=t.dtype),(t[:,:-1]+t[:,1:])*.5,np.full((len(t),1),far,dtype=t.dtype)],axis=1)
    dt=np.diff(edges,axis=1);assert np.min(dt)>=0
    return dt
def train_samples(n,near,far,depth,valid,rng,dtype=np.float32):
    # Valid opaque rays: 24 uniform global strata +24 near measured depth.
    # Invalid/context: 48 uniform global strata. No measured depth used by inference.
    t=near+(far-near)*(np.arange(COARSE+FINE,dtype=dtype)[None,:]+rng.random((n,COARSE+FINE),dtype=dtype))/(COARSE+FINE)
    idx=np.flatnonzero(valid)
    if len(idx):
        g=near+(far-near)*(np.arange(COARSE,dtype=dtype)[None,:]+rng.random((len(idx),COARSE),dtype=dtype))/COARSE
        # Width .12 normalized metres for a conservative near-surface guide only.
        lo=np.maximum(near,depth[idx]-.12);hi=np.minimum(far,depth[idx]+.12)
        assert np.all(hi>lo)
        f=lo[:,None]+(hi-lo)[:,None]*(np.arange(FINE,dtype=dtype)[None,:]+rng.random((len(idx),FINE),dtype=dtype))/FINE
        t[idx]=np.sort(np.concatenate([g,f],axis=1),axis=1)
    return t.astype(dtype)
def forward(p,o,d,t,near,far,lp=LP,ld=LD,grad=False):
    n,s=t.shape;width=p['w2'].shape[0];delta=intervals(t,near,far)
    x=o[:,None,:]+t[...,None]*d[:,None,:]
    q=encode(x.reshape(-1,3)/4,lp);a=q@p['w1']+p['b1'];h=np.maximum(a,0)
    b=h@p['w2']+p['b2'];j=np.maximum(b,0)
    raw=(j@p['wd']+p['bd']).reshape(n,s);sig=np.logaddexp(0,raw)
    de=np.broadcast_to(encode(d,ld)[:,None,:],(n,s,3+6*ld)).reshape(-1,3+6*ld)
    inp=np.concatenate((j,de),axis=1);rgb=sigmoid(inp@p['wc']+p['bc']).reshape(n,s,3)
    tau=sig*delta;trans=np.exp(-np.concatenate((np.zeros((n,1),dtype=o.dtype),np.cumsum(tau[:,:-1],axis=1)),axis=1))
    wt=trans*(-np.expm1(-tau));end=np.exp(-tau.sum(axis=1));A=1-end
    contrib=wt[...,None]*rgb;color=contrib.sum(axis=1)+.5*end[:,None]
    moment=np.sum(wt*t,axis=1);D=moment/(A+1e-4)
    if not grad:return color,A,D,wt
    def backward(gC,gD,gA):
        after=trans*np.exp(-tau)
        suffix=np.cumsum(contrib[:,::-1,:],axis=1)[:,::-1,:]-contrib+.5*end[:,None,None]
        dC=(gC[:,None,:]*(after[...,None]*rgb-suffix)).sum(-1)
        moment_terms=wt*t
        moment_suffix=np.cumsum(moment_terms[:,::-1],axis=1)[:,::-1]-moment_terms
        dM=after*t-moment_suffix
        dD=(dM*(A[:,None]+1e-4)-moment[:,None]*end[:,None])/(A[:,None]+1e-4)**2
        dTau=dC+gD[:,None]*dD+gA[:,None]*end[:,None]
        ds=(dTau*delta*sigmoid(raw)).reshape(-1,1)
        dc=(gC[:,None,:]*wt[...,None]*rgb*(1-rgb)).reshape(-1,3)
        dj=dc@p['wc'][:width,:].T+ds@p['wd'].T
        db=dj*(b>0);da=(db@p['w2'].T)*(a>0)
        return {'w1':q.T@da,'b1':da.sum(0),'w2':h.T@db,'b2':db.sum(0),'wd':j.T@ds,'bd':ds.sum(0),'wc':inp.T@dc,'bc':dc.sum(0)}
    return color,A,D,wt,backward
def loss_grad(p,o,d,t,y,depth,valid,near,far,lp=LP,ld=LD):
    color,A,D,_,bw=forward(p,o,d,t,near,far,lp,ld,True)
    r=color-y;loss=float(np.mean(r*r));gC=2*r/r.size;gD=np.zeros_like(D);gA=np.zeros_like(A);nv=int(valid.sum())
    if nv:
        err=(D[valid]-depth[valid])/(far-near);delta=.05
        hub=np.where(abs(err)<=delta,.5*err**2,delta*(abs(err)-.5*delta))
        loss+=.10*float(hub.mean())+.02*float(np.mean((A[valid]-1)**2))
        gD[valid]=.10*np.clip(err,-delta,delta)/(nv*(far-near));gA[valid]=.04*(A[valid]-1)/nv
    return loss,bw(gC,gD,gA)
def infer(p,o,d,near,far,lp=LP,ld=LD):
    # Explicitly no depth input: coarse learned density guides importance samples.
    t0=np.broadcast_to((near+(far-near)*(np.arange(COARSE,dtype=o.dtype)+.5)/COARSE)[None,:],(len(o),COARSE))
    _,_,_,w=forward(p,o,d,t0,near,far,lp,ld)
    pdf=(w+1e-5)/(np.sum(w+1e-5,axis=1,keepdims=True));cdf=np.concatenate([np.zeros((len(o),1),dtype=o.dtype),np.cumsum(pdf,axis=1)],axis=1)
    cdf[:,-1]=1
    edges=np.linspace(near,far,COARSE+1,dtype=o.dtype);q=(np.arange(FINE,dtype=o.dtype)+.37)/FINE
    ix=np.minimum(np.sum(cdf[:,None,:]<=q[None,:,None],axis=-1)-1,COARSE-1)
    lo=np.take_along_axis(cdf,ix,axis=1);hi=np.take_along_axis(cdf,ix+1,axis=1)
    fine=edges[ix]+(edges[ix+1]-edges[ix])*((q[None,:]-lo)/np.maximum(hi-lo,1e-9))
    t=np.sort(np.concatenate([t0,fine],axis=1),axis=1)
    return forward(p,o,d,t,near,far,lp,ld)[:3]
def self_test():
    # Synthetic only; never read capture files/manifest/model.
    r=np.random.default_rng(42);p=init(r,width=8,lp=2,ld=1,dtype=np.float64)
    o=r.normal(size=(3,3));d=r.normal(size=(3,3));d/=np.linalg.norm(d,axis=1,keepdims=True)
    y=r.random((3,3));depth=np.array([.8,1.25,.9]);valid=np.array([True,False,True])
    near,far=.05,2.;t=train_samples(3,near,far,depth,valid,r,np.float64)
    assert np.max(abs(intervals(t,near,far).sum(1)-(far-near)))<1e-12
    loss,g=loss_grad(p,o,d,t,y,depth,valid,near,far,2,1)
    assert np.isfinite(loss)
    errors=[]
    for k in p:
        for i in (0,p[k].size//2,p[k].size-1):
            ix=np.unravel_index(i,p[k].shape);old=p[k][ix];eps=1e-5
            p[k][ix]=old+eps;a,_=loss_grad(p,o,d,t,y,depth,valid,near,far,2,1)
            p[k][ix]=old-eps;b,_=loss_grad(p,o,d,t,y,depth,valid,near,far,2,1)
            p[k][ix]=old
            errors.append(abs((a-b)/(2*eps)-g[k][ix]))
    assert max(errors)<1e-5,(max(errors),errors)
    c,A,D=infer(p,o,d,near,far,2,1);assert c.shape==(3,3) and np.isfinite(c).all() and np.all((A>=0)&(A<=1)) and np.isfinite(D).all()
    assert np.array_equal(c,infer(p,o,d,near,far,2,1)[0])
    # Invalid-depth supervision cannot affect gradients if explicitly masked.
    dd=depth.copy();dd[1]=500
    c,g2=loss_grad(p,o,d,t,y,dd,valid,near,far,2,1)
    assert abs(c-loss)<1e-12 and all(np.array_equal(g[k],g2[k]) for k in g)
    try:
        validate_frame_identity({'pose':{'centerId':'c03','split':'train','id':'c03-a0'},'file':'c03-a0.png'},{'train'});raise RuntimeError('reserve gate failed')
    except AssertionError: pass
    print(json.dumps({'status':'SYNTHETIC_NONUNIFORM_VOLUME_FINITE_DIFFERENCE_PASS','checked_parameters':len(errors),'max_abs_error':max(errors),'deterministic_depth_free_inference':True,'invalid_train_depth_masked':True,'actual_G13_training':False}))
def train(out,ack):
    assert ack=='LOCAL-ONLY-56-TRAIN-NO-EXPORT','explicit local execution token required'
    low_priority();guard();records,A,near,far=train_manifests();guard()
    out=out.resolve();assert out.is_relative_to(HOME.resolve()) and not out.exists();out.mkdir()
    r=np.random.default_rng(SEED);p=init(r);initial={k:v.copy() for k,v in p.items()}
    m={k:np.zeros_like(v) for k,v in p.items()};v={k:np.zeros_like(v) for k,v in p.items()}
    hist=[];seen=set();depth_counts={};steps=0;completed=False;started=time.monotonic()
    # One active view in RAM; two batches per visit, deterministic shuffle per epoch.
    stop_reason=None
    try:
        while steps<STEPS_CAP and time.monotonic()-started<TRAIN_WALL_CAP:
            for k in r.permutation(len(records)):
                if steps>=STEPS_CAP or time.monotonic()-started>=TRAIN_WALL_CAP:break
                guard();record=records[k];o,d,y,od,dd,td,yd,counts=load_train_view(record,A,near,far)
                fid=record[1]['pose']['id'];depth_counts[fid]=counts
                for _ in range(2):
                    if steps>=STEPS_CAP or time.monotonic()-started>=TRAIN_WALL_CAP:break
                    n_depth=BATCH//2 if len(td) else 0
                    i=r.integers(0,len(y),BATCH-n_depth);j=r.integers(0,len(td),n_depth) if n_depth else np.array([],int)
                    oo=np.concatenate([o[i],od[j]]);ddr=np.concatenate([d[i],dd[j]]);yy=np.concatenate([y[i],yd[j]])
                    dep=np.concatenate([np.zeros(len(i),np.float32),td[j]]);valid=np.r_[np.zeros(len(i),bool),np.ones(len(j),bool)]
                    t=train_samples(len(dep),near,far,dep,valid,r)
                    loss,g=loss_grad(p,oo,ddr,t,yy,dep,valid,near,far);assert np.isfinite(loss) and all(np.isfinite(x).all() for x in g.values())
                    steps+=1;seen.add(fid);lr=.002
                    for key in p:
                        m[key]=.9*m[key]+.1*g[key];v[key]=.999*v[key]+.001*g[key]**2
                        p[key]-=lr*(m[key]/(1-.9**steps))/(np.sqrt(v[key]/(1-.999**steps))+1e-8)
                    hist.append(loss)
                del o,d,y,od,dd,td,yd;gc.collect();guard()
    except RuntimeError as exc:
        if not str(exc).startswith('memory gate HOLD'):raise
        stop_reason=str(exc)
    completed=len(seen)==56 and steps>=112 and stop_reason is None
    delta={k:float(np.mean(abs(p[k]-initial[k]))) for k in p};assert all(np.isfinite(x).all() for x in p.values())
    np.savez(out/'learned-nerf-v2.npz',**p)
    report=dict(status='LOCAL_TRUE_NERF_V2_CHECKPOINT' if completed else 'HOLD_INCOMPLETE_TRAIN_SCHEDULE',steps=steps,stop_reason=stop_reason,views_seen=len(seen),expected_views=56,reserve_inputs_read=0,train_seconds=time.monotonic()-started,train_losses=hist,parameter_delta=delta,memory=mem(),weights_sha=sha(out/'learned-nerf-v2.npz'),observed_seed_reference_sha=OBS_SHA,normalization_world_to_training=A.tolist(),near=near,far=far,field='learned density and view-dependent RGB, nonuniform train integration, no measured-depth inference',external='HOLD',evaluation='not run',train_depth_actual_counts=[list(x) for x in depth_counts.values()])
    (out/'train-summary.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:report[k] for k in ('status','steps','views_seen','train_seconds','parameter_delta','memory','weights_sha')}))
    assert completed and delta['wd']>0 and delta['wc']>0,'partial/unchanged checkpoint HOLD; do not score/promote'
def main():
    p=argparse.ArgumentParser();sub=p.add_subparsers(dest='mode',required=True);sub.add_parser('self-test');t=sub.add_parser('train');t.add_argument('--ack',required=True);t.add_argument('--out',required=True,type=Path)
    args=p.parse_args()
    if args.mode=='self-test':self_test()
    else:train(args.out,args.ack)
if __name__=='__main__':main()
