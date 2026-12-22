import hashlib,json,math
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
root=Path('actual-corrected-one-shot');source=Path('../GENERIC_SYNTHETIC_SMOKE_2026-12-22/dataset');m=json.loads((root/'metrics.json').read_text());assert m['status']=='PASS' and m['steps']==400 and m['gaussians']==4650
assert len(m['views'])==24 and sum(x['split']=='test' for x in m['views'])==4
assert all(x>0 for x in m['mean_abs_parameter_change'].values())
with np.load(root/'learned-gaussians.npz',allow_pickle=False) as z:
    expected={'means':(4650,3),'scales':(4650,3),'quats':(4650,4),'opacities':(4650,),'colors':(4650,3)}
    assert set(z.files)==set(expected)
    for k,shape in expected.items():assert z[k].shape==shape and np.isfinite(z[k]).all()
    assert (z['scales']>0).all() and (z['opacities']>=0).all() and (z['opacities']<=1).all() and (z['colors']>=0).all() and (z['colors']<=1).all(); assert np.max(abs(np.linalg.norm(z['quats'],axis=1)-1))<1e-5

def ssim(a,b):
    def avg(z):return np.lib.stride_tricks.sliding_window_view(z,(7,7),axis=(0,1)).mean(axis=(-1,-2))
    c1=.01**2;c2=.03**2;mx,my=avg(a),avg(b);vx=avg(a*a)-mx*mx;vy=avg(b*b)-my*my;cov=avg(a*b)-mx*my
    return float(np.mean((2*mx*my+c1)*(2*cov+c2)/((mx*mx+my*my+c1)*(vx+vy+c2))))
rows=[]; canvas=Image.new('RGB',(720,560),(20,25,30));draw=ImageDraw.Draw(canvas);draw.text((12,7),'GENERIC GSPLAT HELD-OUT: TRUTH LEFT / LEARNED RIGHT (160x120)',fill='white')
for idx,r in enumerate(x for x in m['views'] if x['split']=='test'):
    name=Path(r['file']).stem
    with Image.open(root/(name+'-truth.png')) as t,Image.open(root/(name+'-pred.png')) as p,Image.open(source/r['file']) as orig:
        assert t.size==p.size==(160,120) and t.mode==p.mode=='RGB'; assert np.array_equal(np.asarray(t),np.asarray(orig.resize((160,120),Image.Resampling.BOX)))
        a=np.asarray(t,dtype=np.float64)/255;b=np.asarray(p,dtype=np.float64)/255;psnr=-10*math.log10(np.mean((a-b)**2));s=ssim(a,b)
        assert abs(psnr-r['trained']['psnr_db'])<.1 and abs(s-r['trained']['ssim_7x7_uniform_valid_rgb'])<.005
        y=28+idx*132;draw.text((10,y+5),name,fill='white');draw.text((10,y+22),f'{psnr:.2f} dB',fill='white');canvas.paste(t,(145,y));canvas.paste(p,(320,y));rows.append({'name':name,'png_psnr':psnr,'png_ssim':s})
canvas.save(root/'heldout-contact-sheet.png');out={'status':'PASS','test_png_pairs':4,'truth_byte_equal_to_downsample':True,'npz_shapes':{k:list(v) for k,v in expected.items()},'quantized_png_metrics':rows,'mean_psnr':float(np.mean([r['png_psnr'] for r in rows])),'mean_ssim':float(np.mean([r['png_ssim'] for r in rows]))}
(root/'independent-qa.json').write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
