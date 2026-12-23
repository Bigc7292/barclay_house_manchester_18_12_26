"""Separate, explicit local scoring for completed NeRF v2. No training, raw export,
reserve centers, or measured depth during inference. Source only until authorized.
"""
from __future__ import annotations
import argparse,json,time,sys
from pathlib import Path
import numpy as np
from PIL import Image
from nerf_v2_local import (HOME,OLD,OBS_SHA,OLD_META_SHA,score_manifest,transform_context,render_grid,
                            infer,sha,guard,low_priority,SCORE_WALL_CAP)
PRIOR=HOME/'bh-g13-phase3-matched-eval'/'storage-return-eval-001'
def metric(a,b):
    d=float(np.mean((a-b)**2))
    def avg(z):
        p=np.pad(z.astype(np.float64),((1,0),(1,0),(0,0))).cumsum(0).cumsum(1)
        return (p[7:,7:]-p[:-7,7:]-p[7:,:-7]+p[:-7,:-7])/49.
    mx,my=avg(a),avg(b);vx=avg(a*a)-mx*mx;vy=avg(b*b)-my*my;cov=avg(a*b)-mx*my
    return dict(psnr_db=float(-10*np.log10(max(d,1e-15))),ssim_7x7_uniform_valid_rgb=float(np.mean((2*mx*my+.01**2)*(2*cov+.03**2)/((mx*mx+my*my+.01**2)*(vx+vy+.03**2)))))
def edge_metric(pred,ref):
    a,b=np.diff(ref,axis=1),np.diff(ref,axis=0);p,q=np.diff(pred,axis=1),np.diff(pred,axis=0)
    m=np.abs(a)>=np.quantile(np.abs(a),.90);n=np.abs(b)>=np.quantile(np.abs(b),.90)
    return dict(strong_ref_edge_mae=float((np.mean(np.abs(p[m]-a[m]))+np.mean(np.abs(q[n]-b[n])))/2),
                strong_ref_edge_ratio=float((np.mean(np.abs(p[m]))/max(np.mean(np.abs(a[m])),1e-12)+np.mean(np.abs(q[n]))/max(np.mean(np.abs(b[n])),1e-12))/2))
def png(p,im):Image.fromarray(np.rint(np.clip(im,0,1)*255).astype(np.uint8)).save(p)
def quantized(im):return np.rint(np.clip(im,0,1)*255).astype(np.uint8).astype(np.float32)/255.
def predict_v2(p,o,d,near,far,deadline):
    vals=[];alphas=[];depth=[]
    for i in range(0,len(o),128):
        if time.monotonic()>deadline:raise TimeoutError('score wall cap; partial results HOLD')
        guard();c,a,z=infer(p,o[i:i+128],d[i:i+128],near,far);vals.append(c);alphas.append(a);depth.append(z)
    return np.concatenate(vals),np.concatenate(alphas),np.concatenate(depth)
def predict_old(mod,p,o,d,deadline):
    vals=[]
    for i in range(0,len(o),256):
        if time.monotonic()>deadline:raise TimeoutError('score wall cap; partial results HOLD')
        guard();vals.append(mod.render(p,o[i:i+256],d[i:i+256]))
    return np.concatenate(vals)
def score(checkpoint,out,ack,max_res):
    assert ack=='LOCAL-ONLY-LONGITUDINAL-SCORE-NO-RESERVE','explicit score token required'
    low_priority();guard()
    ck=checkpoint/'train-summary.json';summary=json.loads(ck.read_text())
    assert summary['status']=='LOCAL_TRUE_NERF_V2_CHECKPOINT' and summary['views_seen']==56 and summary['steps']>=112 and summary['reserve_inputs_read']==0
    assert summary['observed_seed_reference_sha']==OBS_SHA and summary['external']=='HOLD'
    new=checkpoint/'learned-nerf-v2.npz';assert sha(new)==summary['weights_sha']
    with np.load(new,allow_pickle=False) as z:p={k:z[k] for k in z.files}
    A,near,far,old_meta=transform_context()
    assert np.array_equal(np.asarray(summary['normalization_world_to_training']),A) and summary['near']==near and summary['far']==far
    olddata=OLD/'actual-local-proof'/'learned-nerf.npz';assert sha(olddata)==old_meta['weights_sha256']
    with np.load(olddata,allow_pickle=False) as z:old={k:z[k] for k in z.files}
    sys.path.insert(0,str(OLD));import train_local as legacy
    legacy.NEAR=near;legacy.FAR=far;legacy.S=32
    rows=score_manifest();assert len(rows)==8
    out=out.resolve();assert out.is_relative_to(HOME.resolve()) and not out.exists();out.mkdir();started=time.monotonic();deadline=started+SCORE_WALL_CAP;records=[]
    try:
        for W,H in [(160,107),(320,213)]+([(640,427)] if max_res==640 else []):
            if W>max_res:continue
            dest=out/f'{W}x{H}';dest.mkdir()
            prev=PRIOR/f'{W}x{H}'
            prior=None
            if (prev/'metrics.json').exists():
                m=json.loads((prev/'metrics.json').read_text());assert m['storage_sha']==OBS_SHA and m['reference_pngs_exact'] and m['reserve_inputs_read']==0
                prior={r['file']:r for r in m['views']}
            for split,f,refpath in rows:
                with Image.open(refpath) as im:gt=np.asarray(im.convert('RGB').resize((W,H),Image.Resampling.BOX),dtype=np.float32)/255.
                gt=quantized(gt);o,d=render_grid(f,W,H,A);stem=Path(f['file']).stem
                ov=predict_old(legacy,old,o,d,deadline).reshape(H,W,3)
                nv,alpha,depth=predict_v2(p,o,d,near,far,deadline);nv=nv.reshape(H,W,3)
                # Save exact local visible evidence. Do not upload model, pixels or masks.
                png(dest/(stem+'-old-nerf.png'),ov);png(dest/(stem+'-v2-nerf.png'),nv)
                png(dest/(stem+'-truth.png'),gt);np.savez_compressed(dest/(stem+'-v2-opacity-depth.npz'),alpha=alpha.reshape(H,W),expected_depth=depth.reshape(H,W))
                row=dict(resolution=[W,H],file=f['file'],split=split,old_nerf={**metric(quantized(ov),gt),**edge_metric(quantized(ov),gt)},v2_nerf={**metric(quantized(nv),gt),**edge_metric(quantized(nv),gt)},v2_opacity_mean=float(alpha.mean()),v2_opacity_lt01_pct=float(np.mean(alpha<.1)*100),gaussian143313=None)
                if prior is not None:
                    pr=prior[f['file']]
                    row['gaussian143313']=dict(rgb_metrics=pr['storage143313'],edge_metrics=pr['edges']['storage143313'],note='prior exact same-camera CPU Gaussian raster, point support is distinct from learned NeRF opacity; no rerender/import geometry')
                else:row['gaussian143313']=dict(note='no prior exact 640 reference, comparison HOLD')
                records.append(row);print(W,stem,row['old_nerf']['psnr_db'],row['v2_nerf']['psnr_db'],flush=True)
                (out/'partial-metrics.json').write_text(json.dumps(records,indent=2))
        # Optional one deterministic novel view at 160 from same scored c05-a0 pose translated
        # 8 cm forward, no ground-truth/depth read; visual comparison only.
        _,f,_=next(x for x in rows if x[1]['file']=='c05-a0.png')
        o,d=render_grid(f,160,107,A)
        shift=np.asarray(f['c2wOpenCV'])[:3,2]*.08*A[0,0]
        o=o+shift.astype(np.float32)[None,:]
        nov1=predict_old(legacy,old,o,d,deadline).reshape(107,160,3)
        nov2,_,_=predict_v2(p,o,d,near,far,deadline)
        png(out/'novel-c05-a0-forward8cm-old.png',nov1);png(out/'novel-c05-a0-forward8cm-v2.png',nov2.reshape(107,160,3))
    except TimeoutError as exc:
        (out/'score-status.json').write_text(json.dumps(dict(status='HOLD_PARTIAL_SCORE_WALL_CAP',records=len(records),message=str(exc),reserve_inputs_read=0,seconds=time.monotonic()-started),indent=2));raise
    final=dict(status='LOCAL_TRUE_NERF_V2_LONGITUDINAL_SCORE_COMPLETE',records=records,reserve_inputs_read=0,measured_depth_inference=False,novel='8cm forward, no ground-truth',seconds=time.monotonic()-started,quality='review required')
    (out/'score-status.json').write_text(json.dumps(final,indent=2));print(json.dumps({k:final[k] for k in ('status','reserve_inputs_read','seconds','quality')}))
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--checkpoint',required=True,type=Path);p.add_argument('--out',required=True,type=Path);p.add_argument('--ack',required=True);p.add_argument('--max-res',type=int,choices=(160,320,640),default=320);a=p.parse_args();score(a.checkpoint,a.out,a.ack,a.max_res)
