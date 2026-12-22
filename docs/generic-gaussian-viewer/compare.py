from PIL import Image
import numpy as np, pathlib, json, sys
p=pathlib.Path(__file__).parent/'proof'; src=pathlib.Path(sys.argv[1])
d=[]; sheet=Image.new('RGB',(480,4*120))
for i,f in enumerate(sorted(f for f in p.glob('*.rgba') if (src/(f.stem+'-pred.png')).exists())):
    a=np.fromfile(f,np.uint8).reshape(120,160,4)[:,:,:3]
    pred=np.array(Image.open(src/(f.stem+'-pred.png')).convert('RGB'))
    truth=np.array(Image.open(src/(f.stem+'-truth.png')).convert('RGB'))
    err=a.astype(float)-pred.astype(float); mse=np.mean(err**2)
    d.append(dict(camera=f.stem,MAE=float(np.mean(abs(err))),PSNR=float(20*np.log10(255/np.sqrt(mse))),max_abs=float(np.max(abs(err))),CPU_vs_truth_PSNR=float(20*np.log10(255/np.sqrt(np.mean((a.astype(float)-truth.astype(float))**2))))))
    sheet.paste(Image.fromarray(truth),(0,i*120)); sheet.paste(Image.fromarray(pred),(160,i*120)); sheet.paste(Image.fromarray(a),(320,i*120))
assert len(d)==4 and max(x['max_abs'] for x in d)<=1
(p/'comparison.json').write_text(json.dumps(d,indent=2)); sheet.save(p/'heldout-comparison.png')
print('PASS four actual held-out learned predictions within <=1 RGB code: truth | GPU prediction | CPU output')
