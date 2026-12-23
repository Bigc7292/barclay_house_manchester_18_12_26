"""Read-only G13 longitudinal saved-PNG QA. Never accesses reserved holdout centres."""
import argparse, hashlib, json, math, os, ctypes
for k in ("OPENBLAS_NUM_THREADS","OMP_NUM_THREADS","MKL_NUM_THREADS","BLIS_NUM_THREADS"):os.environ[k]="1"
try:ctypes.windll.kernel32.SetPriorityClass(ctypes.windll.kernel32.GetCurrentProcess(),0x4000)
except Exception:pass
from pathlib import Path
import numpy as np
from PIL import Image

VIEWS={'c02-a0':'val','c02-a2':'val','c31-a0':'val','c31-a2':'val',
       'c05-a0':'test','c05-a2':'test','c41-a0':'test','c41-a2':'test'}
RESERVED={'c03','c16','c20','c35'}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def png(path,w,h):
    with Image.open(path) as im:
        assert im.size==(w,h) and im.mode=='RGB',path.name
        return np.array(im,dtype=np.uint8)
def mean7(x):
    h,w,_=x.shape
    out=np.zeros((h-6,w-6,3),np.float64)
    for j in range(7):
        for i in range(7):out+=x[j:j+h-6,i:i+w-6]
    return out/49.
def metrics(pred,ref):
    a=pred.astype(np.float64)/255.; b=ref.astype(np.float64)/255.
    mse=np.mean((a-b)**2);ma=mean7(a);mb=mean7(b)
    va=np.maximum(mean7(a*a)-ma*ma,0);vb=np.maximum(mean7(b*b)-mb*mb,0);cov=mean7(a*b)-ma*mb
    s=(2*ma*mb+.01**2)*(2*cov+.03**2)/((ma*ma+mb*mb+.01**2)*(va+vb+.03**2))
    # Diagnostic edge contrast on reference-selected strong edges (no learned-feature metric).
    lum=np.array([.2126,.7152,.0722]);aa=a@lum;bb=b@lum
    grad=lambda a: np.hypot(a[:-1,1:]-a[:-1,:-1],a[1:,:-1]-a[:-1,:-1])
    ga=grad(aa);gb=grad(bb);mask=gb>=.08
    return {'psnr_png_db':float(-10*math.log10(max(mse,1e-15))),'ssim_png_7x7_valid_rgb':float(s.mean()),
      'strong_reference_edge_pixels':int(mask.sum()),'ref_edge_gradient_absolute_error':float(np.mean(abs(ga[mask]-gb[mask]))) if mask.any() else None,
      'ref_edge_gradient_ratio':float(ga[mask].sum()/gb[mask].sum()) if mask.any() else None}
def audit(root,capture,w,h,variants):
    assert w>=7 and h>=7 and len(variants)>=2 and len(set(variants))==len(variants)
    assert all(v.replace('-','').replace('_','').isalnum() and v!='truth' for v in variants)
    m=json.loads((capture/'capture-metadata.json').read_text()); fs={f['pose']['id']:f for f in m['frames'][:-1] if f['pose']['id'] in VIEWS}
    assert set(fs)==set(VIEWS) and not any(v.split('-')[0] in RESERVED for v in fs)
    rows=[]
    for view,split in VIEWS.items():
        source=fs[view];assert source['pose']['split']=='holdout' and sha(capture/source['file'])==source['sha256']
        ref=png(root/(view+'-truth.png'),w,h)
        with Image.open(capture/source['file']) as im: expected=np.array(im.convert('RGB').resize((w,h),Image.Resampling.BOX))
        assert np.array_equal(ref,expected),(view,'truth differs from exact same source resize')
        row={'view':view,'split':split,'variants':{}}
        projections={}
        for variant in variants:
            pred=png(root/(view+'-'+variant+'.png'),w,h); row['variants'][variant]=metrics(pred,ref)
            # Optional local maps. Projection incidence is independent of colour/opacity.
            count=root/(view+'-'+variant+'-projection-count.npy'); trans=root/(view+'-'+variant+'-transmittance.npy')
            packed=root/(view+'-'+variant+'-coverage.npz'); c=t=None
            if packed.exists():
                with np.load(packed,allow_pickle=False) as z:c=z['proj'];t=z['trans']
            elif count.exists() and trans.exists():c=np.load(count,allow_pickle=False);t=np.load(trans,allow_pickle=False)
            if c is not None:
                projections[variant]=c
                assert c.shape==t.shape==(h,w) and c.dtype.kind in 'biu' and c.min()>=0
                assert np.isfinite(t).all() and t.min()>=0 and t.max()<=1 and np.all(t[c==0]==1)
                row['variants'][variant].update(no_projected_point_pct=float(100*np.mean(c==0)),mostly_background_pct=float(100*np.mean(t>.8)),opaque_coverage_pct=float(100*np.mean(t<.1)))
        if {'seed75','fit75'}<=set(projections):
            row['fixed_geometry_incidence_exact']=bool(np.array_equal(projections['seed75'],projections['fit75']))
            assert row['fixed_geometry_incidence_exact'],view
        rows.append(row)
    summary={}
    for split in ('val','test'):
        s=[r for r in rows if r['split']==split];summary[split]={}
        for v in variants:
            fields=set.intersection(*(set(r['variants'][v]) for r in s)); summary[split][v]={k:float(np.mean([r['variants'][v][k] for r in s])) for k in sorted(fields) if all(r['variants'][v][k] is not None for r in s)}
    result={'status':'LONGITUDINAL_PNG_METRICS_ONLY_NOT_FINAL_ACCEPTANCE','resolution':[w,h],'reference_hash_pairs_verified':len(rows),'reserved_inputs_read':0,'fixed_geometry_incidence_exact_views':sum(r.get('fixed_geometry_incidence_exact',False) for r in rows),'metric_contract':'matched quantized PNG; SSIM independent direct uniform 7x7 RGB valid; gradient diagnostic only; optional explicit coverage maps; never infer projection from pixel grey','summary':summary,'rows':rows}
    return result
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('result_dir',type=Path);p.add_argument('capture',type=Path);p.add_argument('width',type=int);p.add_argument('height',type=int);p.add_argument('variants',nargs='+');p.add_argument('--output',type=Path);a=p.parse_args();r=audit(a.result_dir,a.capture,a.width,a.height,a.variants)
    if a.output:
        with a.output.open('x') as f:json.dump(r,f,indent=2)
    print(json.dumps({k:v for k,v in r.items() if k!='rows'},indent=2))
