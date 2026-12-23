"""Local Phase3 geometry-only matched evaluation. Compare exact previous 75K seed and fitted artifacts.
No new training, no reserve cameras, no offsite output."""
import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','BLIS_NUM_THREADS'):os.environ[k]='1'
import sys, json, ctypes, time
from pathlib import Path
import numpy as np
from PIL import Image
HOME=Path.home();ROOT=Path(__file__).resolve().parent
PREV=HOME/'bh-g13-gaussian-phase2-preview'
sys.path.insert(0,str(PREV))
from fit_phase2 import Raster,seed,sha,eval_model,png
from adapter import load
OLD=HOME/'bh-g13-local-nerf-proof';CAP=HOME/'bh-g13-capture-proof'/'medium'
PHASE3=HOME/'bh-g13-depth-proof'/'export-phase3-union'/'gaussians-initial.npz'
SHA3='178ad78af10389cf7a15c9467e9d81e6710633c64292d532b345c8591bb09aa9'
BASE=PREV/'phase2-fit-001';OLD_SHA='04d664c99e897438a0cae12e175c3767ea93c5ba55ed910bc26b07e31612f45e'
FIT_SHA='cb9e124f2dba1024c79112339585121f0fe62525e06ef7acb6289802fb902a19'
RESERVE={'c03','c16','c20','c35'}
# Longitudinal only; the final independent reserve capture is deliberately untouched.
EXPECTED={'c02-a0','c02-a2','c31-a0','c31-a2','c05-a0','c05-a2','c41-a0','c41-a2'}
# MaterialParity preregistered these on previous reference only, before phase3 candidate was viewed.
ROI={
 'c05-a0':[('opaque_left_wall',(42,55,106,145)),('opaque_tv_wall',(150,56,236,77))],
 'c05-a2':[('opaque_right_partition',(225,55,294,132))],
 'c31-a2':[('opaque_rear_wall_above_cabinets',(148,52,230,86)),('opaque_right_return',(287,70,316,120))],
 'c41-a2':[('opaque_window_corner_surround',(145,35,175,100)),('transparent_context_left',(7,50,40,150)),('transparent_context_right',(199,57,215,127))]
}
def roi_compare(stem,W,H,ref,prev,dest,p3,t3):
    with np.load(prev/(stem+'-seed75-coverage.npz'),allow_pickle=False) as f:q,t=f['proj'],f['trans']
    with np.load(prev/(stem+'-fit75-coverage.npz'),allow_pickle=False) as f:qf,tf=f['proj'],f['trans']
    fields={'seed75':(q,t,read_rgb(prev/(stem+'-seed75.png'),W,H)),'fit75':(qf,tf,read_rgb(prev/(stem+'-fit75.png'),W,H)),'seed76916':(p3,t3,read_rgb(dest/(stem+'-seed76916.png'),W,H))}
    result={}
    for name,(x0,y0,x1,y1) in ROI.get(stem,[]):
        sl=np.s_[round(y0*H/213):round(y1*H/213),round(x0*W/320):round(x1*W/320)]
        per={}
        for model,(proj,trans,pred) in fields.items():
            mse=float(np.mean((pred[sl]-ref[sl])**2))
            per[model]=dict(no_projected_pct=float(100*np.mean(proj[sl]==0)),opaque_pct=float(100*np.mean(trans[sl]<.1)),mostly_background_pct=float(100*np.mean(trans[sl]>.8)),psnr_db=float(-10*np.log10(max(mse,1e-12))))
        per['novel_support_pct']=float(100*np.mean((q[sl]==0)&(p3[sl]>0)))
        per['lost_support_pct']=float(100*np.mean((q[sl]>0)&(p3[sl]==0)))
        result[name]=per
    return result
def read_rgb(path,W,H):
    with Image.open(path) as im:
        assert im.size==(W,H)
        return np.asarray(im.convert('RGB'),dtype=np.float64)/255.
def edge_metrics(pred,ref):
    gx=lambda im: np.diff(im,axis=1)
    gy=lambda im: np.diff(im,axis=0)
    # Exact common finite-difference contract used here for all 3 quantized PNGs.
    # Strong reference gradients independently in x/y, top decile.
    a,b=gx(ref),gy(ref); p,q=gx(pred),gy(pred)
    m=np.abs(a)>=np.quantile(np.abs(a),.90);n=np.abs(b)>=np.quantile(np.abs(b),.90)
    return {'strong_ref_edge_mae':float((np.mean(np.abs(p[m]-a[m]))+np.mean(np.abs(q[n]-b[n])))/2),
            'strong_ref_edge_ratio':float((np.mean(np.abs(p[m]))/max(np.mean(np.abs(a[m])),1e-12)+np.mean(np.abs(q[n]))/max(np.mean(np.abs(b[n])),1e-12))/2)}
def run():
    try:ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
    except Exception:pass
    start=time.monotonic();ledger=OLD/'LOCAL-PROOF-SCOPE.json'
    g,m=load(CAP,CAP/'capture-metadata.json',ledger,sha(ledger));A=np.array(m['normalization_world_to_training'])
    assert len(g['val'])==len(g['test'])==4
    names={Path(f['file']).stem for f in g['val']+g['test']};assert names==EXPECTED
    assert not {f['center_id'] for f in g['val']+g['test']}&RESERVE
    assert sha(HOME/'bh-g13-depth-proof'/'export-phase2-union'/'gaussians-initial.npz')==OLD_SHA and sha(BASE/'learned-color-opacity.npz')==FIT_SHA
    _,xyz,cov,C,O=seed(PHASE3,SHA3,A,76916)
    out=ROOT/'phase3-eval-001';out.mkdir(exist_ok=False)
    for W,H in ((160,107),(320,213)):
        prev=BASE/f'{W}x{H}'; dest=out/f'{W}x{H}';dest.mkdir()
        pmetrics=json.loads((prev/'metrics.json').read_text()); assert pmetrics['resolution']==[W,H] and pmetrics['radius_cap']==10*W/160
        prior={r['file']:r for r in pmetrics['views']}; rows=[]
        for split in ('val','test'):
            for f in g[split]:
                stem=Path(f['file']).stem;
                # Compare to exact previously quantized reference regenerated from the same hash-pinned capture.
                with Image.open(CAP/f['file']) as im: gt=np.asarray(im.convert('RGB').resize((W,H),Image.Resampling.BOX),dtype=np.float32).reshape(-1,3)/255.
                ref=read_rgb(prev/(stem+'-truth.png'),W,H)
                assert np.max(abs(np.rint(np.clip(gt.reshape(H,W,3),0,1)*255)/255-ref))<1e-7
                with np.load(prev/(stem+'-seed75-coverage.npz'),allow_pickle=False) as d: q=d['proj'];t=d['trans']
                r=Raster(xyz,cov,f,W,H);pred,p3,t3,metrics=eval_model(r,C,O,gt,W,H)
                png(dest/(stem+'-seed76916.png'),pred,W,H)
                np.savez_compressed(dest/(stem+'-seed76916-coverage.npz'),proj=p3,trans=t3.astype(np.float32))
                novel=(q==0)&(p3>0);lost=(q>0)&(p3==0)
                gained_opaque=(t>=.1)&(t3<.1);lost_opaque=(t<.1)&(t3>=.1)
                row={'file':f['file'],'split':split,'seed75':prior[f['file']]['seed75'],'fit75':prior[f['file']]['fit75'],'seed76916':metrics,
                     'novel_support_pct':float(100*np.mean(novel)),'lost_support_pct':float(100*np.mean(lost)),'newly_opaque_pct':float(100*np.mean(gained_opaque)),'lost_opaque_pct':float(100*np.mean(lost_opaque))}
                row['roi_review_rectangles']=roi_compare(stem,W,H,ref,prev,dest,p3,t3)
                row['edges']={n:edge_metrics(read_rgb(p,W,H),ref) for n,p in [('seed75',prev/(stem+'-seed75.png')),('fit75',prev/(stem+'-fit75.png')),('seed76916',dest/(stem+'-seed76916.png'))]}
                # Coverage gained by broad normalized image region, as diagnostic only; do not label transparent pixels opaque without evidence.
                for tag,(x0,y0,x1,y1) in {'left':(0,.1,.4,.9),'right':(.6,.1,1,.9),'upper':(.15,0,.85,.35),'middle':(.2,.25,.8,.75)}.items():
                    sl=np.s_[int(y0*H):int(y1*H),int(x0*W):int(x1*W)]
                    row.setdefault('region_novel_support_pct',{})[tag]=float(np.mean(novel[sl])*100)
                print(W,stem,metrics['no_projected_point_pct'],metrics['psnr_db'],row['novel_support_pct'],flush=True);rows.append(row)
        summary={}
        for split in ('val','test'):
            rr=[r for r in rows if r['split']==split]
            summary[split]={n:{k:float(np.mean([r[n][k] for r in rr])) for k in rr[0][n]} for n in ('seed75','fit75','seed76916')}
            summary[split]['support_delta']={k:float(np.mean([r[k] for r in rr])) for k in ('novel_support_pct','lost_support_pct','newly_opaque_pct','lost_opaque_pct')}
            summary[split]['edges']={n:{k:float(np.mean([r['edges'][n][k] for r in rr])) for k in rr[0]['edges'][n]} for n in ('seed75','fit75','seed76916')}
        rep=dict(resolution=[W,H],radius_cap=10*W/160,summary=summary,views=rows,source_sha=SHA3,reserve_inputs_read=0,previous_reference_pngs_exact=True)
        (dest/'metrics.json').write_text(json.dumps(rep,indent=2));print(json.dumps(summary),flush=True)
    assert sha(PHASE3)==SHA3
    print('done',time.monotonic()-start,flush=True)
if __name__=='__main__':run()
