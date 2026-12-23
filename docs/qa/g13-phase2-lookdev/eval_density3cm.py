"""Local, bounded density-only comparator. 3cm fixed scale vs 3cm spacing-proportional scale.
Same exact old longitudinal cameras, no reserve/new capture/fit; no output transfer."""
import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','BLIS_NUM_THREADS'):os.environ[k]='1'
import argparse,ctypes,gc,json,time
from pathlib import Path
import numpy as np
from PIL import Image
from eval_phase3 import (HOME,ROOT,PREV,BASE,OLD,CAP,RESERVE,EXPECTED,ROI,read_rgb,edge_metrics,Raster,
                         seed,sha,eval_model,png,load)
PHASE3_EVAL=ROOT/'phase3-eval-001'
PHASE3_NPZ=HOME/'bh-g13-depth-proof'/'export-phase3-union'/'gaussians-initial.npz'
PHASE3_SHA='178ad78af10389cf7a15c9467e9d81e6710633c64292d532b345c8591bb09aa9'
POINT_CAP=150000
PEAK_RSS_CAP=2*1024**3
MIN_AVAILABLE_RAM=1500*1024**2
def available_ram():
    try:
        class MS(ctypes.Structure):
            _fields_=[("dwLength",ctypes.c_ulong),("dwMemoryLoad",ctypes.c_ulong)]+[(x,ctypes.c_ulonglong) for x in ("ullTotalPhys","ullAvailPhys","ullTotalPageFile","ullAvailPageFile","ullTotalVirtual","ullAvailVirtual","ullAvailExtendedVirtual")]
        m=MS();m.dwLength=ctypes.sizeof(m)
        if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)):return int(m.ullAvailPhys)
    except Exception:pass
    return None
def working_set():
    try:
        class PM(ctypes.Structure):
            _fields_=[('cb',ctypes.c_ulong),('PageFaultCount',ctypes.c_ulong)]+[(x,ctypes.c_size_t) for x in ('PeakWorkingSetSize','WorkingSetSize','QuotaPeakPagedPoolUsage','QuotaPagedPoolUsage','QuotaPeakNonPagedPoolUsage','QuotaNonPagedPoolUsage','PagefileUsage','PeakPagefileUsage')]
        x=PM();x.cb=ctypes.sizeof(x)
        get=ctypes.windll.kernel32.GetCurrentProcess;get.restype=ctypes.c_void_p
        query=ctypes.windll.psapi.GetProcessMemoryInfo;query.argtypes=[ctypes.c_void_p,ctypes.POINTER(PM),ctypes.c_ulong];query.restype=ctypes.c_int
        assert query(get(),ctypes.byref(x),x.cb)
        return dict(current_bytes=int(x.WorkingSetSize),peak_bytes=int(x.PeakWorkingSetSize))
    except Exception:return {}
def roi(stem,W,H,ref,fields):
    result={}
    for name,(x0,y0,x1,y1) in ROI.get(stem,[]):
        sl=np.s_[round(y0*H/213):round(y1*H/213),round(x0*W/320):round(x1*W/320)]
        per={}
        for model,(proj,trans,pred) in fields.items():
            mse=float(np.mean((pred[sl]-ref[sl])**2));q=fields['seed76916'][0]
            per[model]=dict(no_projected_pct=float(100*np.mean(proj[sl]==0)),opaque_pct=float(100*np.mean(trans[sl]<.1)),mostly_background_pct=float(100*np.mean(trans[sl]>.8)),psnr_db=float(-10*np.log10(max(mse,1e-12))),novel_support_pct=float(100*np.mean((q[sl]==0)&(proj[sl]>0))),lost_support_pct=float(100*np.mean((q[sl]>0)&(proj[sl]==0))))
        result[name]=per
    return result
def run(fixed,prop,fsha,psha,n):
    try:ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
    except Exception:pass
    start=time.monotonic();assert 76916<n<=POINT_CAP and sha(fixed)==fsha and sha(prop)==psha
    assert sha(PHASE3_NPZ)==PHASE3_SHA
    with np.load(fixed,allow_pickle=False) as a,np.load(prop,allow_pickle=False) as b:
        for k in ('means','quats','colors','opacities'):assert np.array_equal(a[k],b[k])
        assert a['means'].shape==(n,3) and np.allclose(a['scales'],[.027,.027,.008],rtol=1e-6,atol=1e-8) and np.allclose(b['scales'],[.02025,.02025,.008],rtol=1e-6,atol=1e-8)
    ledger=OLD/'LOCAL-PROOF-SCOPE.json';g,m=load(CAP,CAP/'capture-metadata.json',ledger,sha(ledger));A=np.array(m['normalization_world_to_training'])
    assert {Path(f['file']).stem for f in g['val']+g['test']}==EXPECTED and not {f['center_id'] for f in g['val']+g['test']}&RESERVE
    models={}
    for name,path,digest in [('density3cm_fixed',fixed,fsha),('density3cm_prop',prop,psha)]:
        _,xyz,cov,C,O=seed(path,digest,A,n);models[name]=(xyz,cov,C,O)
    out=ROOT/'density3cm-eval-001';out.mkdir(exist_ok=False)
    for W,H in ((160,107),(320,213)):
        prev=BASE/f'{W}x{H}'; p3=PHASE3_EVAL/f'{W}x{H}';dest=out/f'{W}x{H}';dest.mkdir()
        pmetrics=json.loads((p3/'metrics.json').read_text());assert pmetrics['resolution']==[W,H] and pmetrics['radius_cap']==10*W/160 and pmetrics['source_sha']==PHASE3_SHA
        prior={r['file']:r for r in pmetrics['views']};rows=[]
        for split in ('val','test'):
            for f in g[split]:
                stem=Path(f['file']).stem
                with Image.open(CAP/f['file']) as im:gt=np.asarray(im.convert('RGB').resize((W,H),Image.Resampling.BOX),dtype=np.float32).reshape(-1,3)/255.
                ref=read_rgb(prev/(stem+'-truth.png'),W,H);assert np.max(abs(np.rint(np.clip(gt.reshape(H,W,3),0,1)*255)/255-ref))<1e-7
                fields={}
                for k,p,suffix in [('seed76916',p3,'seed76916'),('fit75',prev,'fit75')]:
                    with np.load(p/(stem+'-'+suffix+'-coverage.npz'),allow_pickle=False) as d:fields[k]=(d['proj'],d['trans'],read_rgb(p/(stem+'-'+suffix+'.png'),W,H))
                q3,t3,_=fields['seed76916']
                pr=prior[f['file']]
                row=dict(file=f['file'],split=split,seed76916=pr['seed76916'],fit75=pr['fit75'],edges=pr['edges'],density={})
                for name,(xyz,cov,C,O) in models.items():
                    free=available_ram();assert free is not None and free>=MIN_AVAILABLE_RAM, f'available memory gate HOLD: {free}'
                    t=time.monotonic();r=Raster(xyz,cov,f,W,H)
                    mem=working_set();assert mem and mem['peak_bytes']<=PEAK_RSS_CAP, f'peak memory gate HOLD: {mem}'
                    samples=len(r.px);pred,p,tv,metrics=eval_model(r,C,O,gt,W,H)
                    png(dest/(stem+'-'+name+'.png'),pred,W,H)
                    np.savez_compressed(dest/(stem+'-'+name+'-coverage.npz'),proj=p,trans=tv.astype(np.float32))
                    rgb=read_rgb(dest/(stem+'-'+name+'.png'),W,H)
                    row[name]=metrics;row['edges'][name]=edge_metrics(rgb,ref);fields[name]=(p,tv,rgb)
                    row['density'][name]=dict(new_support_pct=float(100*np.mean((q3==0)&(p>0))),lost_support_pct=float(100*np.mean((q3>0)&(p==0))),newly_opaque_pct=float(100*np.mean((t3>=.1)&(tv<.1))),lost_opaque_pct=float(100*np.mean((t3<.1)&(tv>=.1))),projection_samples=samples,raster_seconds=time.monotonic()-t,working_set=working_set())
                    del r,pred;gc.collect()
                row['roi_review_rectangles']=roi(stem,W,H,ref,fields)
                rows.append(row);print(W,stem,{x:row[x]['psnr_db'] for x in models},flush=True)
        summary={}
        for split in ('val','test'):
            rr=[r for r in rows if r['split']==split]
            summary[split]={n:{k:float(np.mean([r[n][k] for r in rr])) for k in rr[0][n]} for n in ('seed76916','fit75',*models)}
            summary[split]['support_delta']={n:{k:float(np.mean([r['density'][n][k] for r in rr])) for k in ('new_support_pct','lost_support_pct','newly_opaque_pct','lost_opaque_pct','projection_samples','raster_seconds')} for n in models}
            summary[split]['edges']={n:{k:float(np.mean([r['edges'][n][k] for r in rr])) for k in rr[0]['edges'][n]} for n in ('seed76916','fit75',*models)}
        (dest/'metrics.json').write_text(json.dumps(dict(resolution=[W,H],radius_cap=10*W/160,points=n,summary=summary,views=rows,fixed_sha=fsha,prop_sha=psha,previous_refs_exact=True,reserve_inputs_read=0),indent=2));print(json.dumps(summary),flush=True)
    assert sha(fixed)==fsha and sha(prop)==psha and sha(PHASE3_NPZ)==PHASE3_SHA
    print(json.dumps(dict(status='LOCAL_DENSITY_MATCHED_EVAL',seconds=time.monotonic()-start,memory=working_set(),points=n,point_cap=POINT_CAP,peak_rss_cap=PEAK_RSS_CAP,min_available_ram=MIN_AVAILABLE_RAM)),flush=True)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('fixed',type=Path);p.add_argument('prop',type=Path);p.add_argument('fixed_sha');p.add_argument('prop_sha');p.add_argument('count',type=int);a=p.parse_args();run(a.fixed,a.prop,a.fixed_sha,a.prop_sha,a.count)
