from pathlib import Path
import json,shutil,hashlib,math
import numpy as np
from PIL import Image
p=Path(r'C:\Users\Alfa\bh-g13-nerfacto-render-recovery-001-proof')
d=Path(r'C:\Users\Alfa\bh-g13-nerfacto-render-recovery-001-gallery')
src=Path(r'C:\Users\Alfa\bh-g13-rgb-only-transfer-payload56')
manifest=json.loads((src/'manifest.json').read_text()); results=json.loads((p/'renders.json').read_text())
def metric(a,b):
    mse=float(np.mean((a-b)**2))
    def avg(z):
        q=np.pad(z.astype(np.float64),((1,0),(1,0),(0,0))).cumsum(0).cumsum(1)
        return (q[7:,7:]-q[:-7,7:]-q[7:,:-7]+q[:-7,:-7])/49.
    mx,my=avg(a),avg(b);vx=avg(a*a)-mx*mx;vy=avg(b*b)-my*my;cov=avg(a*b)-mx*my
    ss=float(np.mean((2*mx*my+.01**2)*(2*cov+.03**2)/((mx*mx+my*my+.01**2)*(vx+vy+.03**2))))
    dx,dy=np.diff(b,axis=1),np.diff(b,axis=0);px,py=np.diff(a,axis=1),np.diff(a,axis=0)
    mx=np.abs(dx)>=np.quantile(np.abs(dx),.90);my=np.abs(dy)>=np.quantile(np.abs(dy),.90)
    mae=(np.mean(np.abs(px[mx]-dx[mx]))+np.mean(np.abs(py[my]-dy[my])))/2
    contrast=(np.mean(np.abs(px[mx]))/max(np.mean(np.abs(dx[mx])),1e-12)+np.mean(np.abs(py[my]))/max(np.mean(np.abs(dy[my])),1e-12))/2
    return dict(psnr_db=-10*math.log10(max(mse,1e-15)),ssim_7x7_uniform_valid_rgb=ss,strong_ref_edge_mae=float(mae),strong_ref_edge_ratio=float(contrast))
metrics=[]
for r in results:
    name=r['image'];w,h=r['width'],r['height'];shutil.copyfile(p/name,d/name)
    if 'index' in r:
        i=r['index'];f=manifest['frames'][i];raw=src/f['image']
        assert hashlib.sha256(raw.read_bytes()).hexdigest()==f['sha256']
        gt=Image.open(raw).convert('RGB').resize((w,h),Image.Resampling.LANCZOS)
        ref=f'reference-{i:02d}-{w}.png';gt.save(d/ref)
        pred=np.asarray(Image.open(p/name).convert('RGB'),dtype=np.float32)/255
        truth=np.asarray(gt,dtype=np.float32)/255
        m=metric(pred,truth); metrics.append(dict(index=i,width=w,height=h,**m))
(p/'local-png-metrics.json').write_text(json.dumps(metrics,indent=2),encoding='utf8')
print(json.dumps(metrics,indent=2))
