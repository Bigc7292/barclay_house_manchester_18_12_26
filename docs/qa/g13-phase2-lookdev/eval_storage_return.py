"""Local exact matched observed storage-return candidate, no new capture/fit/reserve."""
import os
for k in ('OPENBLAS_NUM_THREADS','OMP_NUM_THREADS','MKL_NUM_THREADS','BLIS_NUM_THREADS'):os.environ[k]='1'
import ctypes,json,time,gc
from pathlib import Path
import numpy as np
from PIL import Image
from eval_phase3 import (HOME,ROOT,BASE,OLD,CAP,RESERVE,EXPECTED,ROI,read_rgb,edge_metrics,Raster,
                         seed,sha,eval_model,png,load)
from eval_density3cm import available_ram,working_set,MIN_AVAILABLE_RAM,PEAK_RSS_CAP
OLD_EVAL=ROOT/'adjacent-face-eval-001'
OLD_SEED=HOME/'bh-g13-depth-proof'/'adjacent-bath-north'/'export-proportional20-25'/'gaussians-initial.npz'
OLD_SHA='76beacef7b8f20b65d14c18b0fd684af1bf79824aa013ddd9af0d5f73c6493ef'
NEW=HOME/'bh-g13-depth-proof'/'adjacent-storage-west'/'export-proportional20-25'/'gaussians-initial.npz'
NEW_SHA='af900232ad16c0e8f9e4d3e6c9690940a0852c41ba74f149c380276b33770e1a'
def roi(stem,W,H,ref,fields):
    result={}
    q=fields['seed140339'][0]
    for name,(x0,y0,x1,y1) in ROI.get(stem,[]):
        sl=np.s_[round(y0*H/213):round(y1*H/213),round(x0*W/320):round(x1*W/320)]
        per={}
        for model,(proj,trans,pred) in fields.items():
            mse=float(np.mean((pred[sl]-ref[sl])**2))
            per[model]=dict(no_projected_pct=float(100*np.mean(proj[sl]==0)),opaque_pct=float(100*np.mean(trans[sl]<.1)),mostly_background_pct=float(100*np.mean(trans[sl]>.8)),psnr_db=float(-10*np.log10(max(mse,1e-12))),novel_support_pct=float(100*np.mean((q[sl]==0)&(proj[sl]>0))),lost_support_pct=float(100*np.mean((q[sl]>0)&(proj[sl]==0))))
        result[name]=per
    return result
def run():
    try:ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
    except Exception:pass
    start=time.monotonic();assert sha(OLD_SEED)==OLD_SHA and sha(NEW)==NEW_SHA
    with np.load(NEW,allow_pickle=False) as z:
        assert z['means'].shape==(143313,3) and np.allclose(z['scales'],[.02025,.02025,.008],rtol=1e-6,atol=1e-8)
    ledger=OLD/'LOCAL-PROOF-SCOPE.json';g,m=load(CAP,CAP/'capture-metadata.json',ledger,sha(ledger));A=np.array(m['normalization_world_to_training'])
    assert {Path(f['file']).stem for f in g['val']+g['test']}==EXPECTED and not {f['center_id'] for f in g['val']+g['test']}&RESERVE
    _,xyz,cov,C,O=seed(NEW,NEW_SHA,A,143313)
    out=ROOT/'storage-return-eval-001';out.mkdir(exist_ok=False)
    for W,H in ((160,107),(320,213)):
        prev=BASE/f'{W}x{H}';p3=OLD_EVAL/f'{W}x{H}';dest=out/f'{W}x{H}';dest.mkdir()
        pmetrics=json.loads((p3/'metrics.json').read_text());assert pmetrics['resolution']==[W,H] and pmetrics['radius_cap']==10*W/160 and pmetrics['adjacent_sha']==OLD_SHA
        prior={r['file']:r for r in pmetrics['views']};rows=[]
        for split in ('val','test'):
            for f in g[split]:
                stem=Path(f['file']).stem
                with Image.open(CAP/f['file']) as im:gt=np.asarray(im.convert('RGB').resize((W,H),Image.Resampling.BOX),dtype=np.float32).reshape(-1,3)/255.
                ref=read_rgb(prev/(stem+'-truth.png'),W,H);assert np.max(abs(np.rint(np.clip(gt.reshape(H,W,3),0,1)*255)/255-ref))<1e-7
                fields={}
                for k,p,suffix in [('seed140339',p3,'adjacent140339'),('fit75',prev,'fit75')]:
                    with np.load(p/(stem+'-'+suffix+'-coverage.npz'),allow_pickle=False) as d:fields[k]=(d['proj'],d['trans'],read_rgb(p/(stem+'-'+suffix+'.png'),W,H))
                q,t,_=fields['seed140339'];pr=prior[f['file']]
                free=available_ram();assert free is not None and free>=MIN_AVAILABLE_RAM, f'available memory gate HOLD: {free}'
                st=time.monotonic();r=Raster(xyz,cov,f,W,H);mem=working_set();assert mem and mem['peak_bytes']<=PEAK_RSS_CAP
                pred,proj,tr,metrics=eval_model(r,C,O,gt,W,H);png(dest/(stem+'-storage143313.png'),pred,W,H)
                np.savez_compressed(dest/(stem+'-storage143313-coverage.npz'),proj=proj,trans=tr.astype(np.float32))
                rgb=read_rgb(dest/(stem+'-storage143313.png'),W,H);fields['storage143313']=(proj,tr,rgb)
                row=dict(file=f['file'],split=split,seed140339=pr['adjacent140339'],fit75=pr['fit75'],storage143313=metrics,edges={'seed140339':pr['edges']['adjacent140339'],'fit75':pr['edges']['fit75'],'storage143313':edge_metrics(rgb,ref)},support_delta=dict(new_support_pct=float(100*np.mean((q==0)&(proj>0))),lost_support_pct=float(100*np.mean((q>0)&(proj==0))),newly_opaque_pct=float(100*np.mean((t>=.1)&(tr<.1))),lost_opaque_pct=float(100*np.mean((t<.1)&(tr>=.1))),projection_samples=len(r.px),raster_seconds=time.monotonic()-st,working_set=working_set()))
                row['roi_review_rectangles']=roi(stem,W,H,ref,fields);rows.append(row)
                print(W,stem,metrics['psnr_db'],row['support_delta']['new_support_pct'],flush=True);del r,pred;gc.collect()
        summary={}
        for split in ('val','test'):
            rr=[r for r in rows if r['split']==split]
            summary[split]={n:{k:float(np.mean([r[n][k] for r in rr])) for k in rr[0][n]} for n in ('seed140339','fit75','storage143313')}
            summary[split]['support_delta']={k:float(np.mean([r['support_delta'][k] for r in rr])) for k in ('new_support_pct','lost_support_pct','newly_opaque_pct','lost_opaque_pct','projection_samples','raster_seconds')}
            summary[split]['edges']={n:{k:float(np.mean([r['edges'][n][k] for r in rr])) for k in rr[0]['edges'][n]} for n in ('seed140339','fit75','storage143313')}
        (dest/'metrics.json').write_text(json.dumps(dict(resolution=[W,H],radius_cap=10*W/160,points=143313,summary=summary,views=rows,baseline_sha=OLD_SHA,storage_sha=NEW_SHA,reference_pngs_exact=True,reserve_inputs_read=0),indent=2))
        print(json.dumps(summary),flush=True)
    assert sha(OLD_SEED)==OLD_SHA and sha(NEW)==NEW_SHA
    print(json.dumps(dict(status='LOCAL_STORAGE_RETURN_MATCHED_EVAL',seconds=time.monotonic()-start,memory=working_set(),count=143313)),flush=True)
if __name__=='__main__':run()
