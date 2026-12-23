from pathlib import Path
from PIL import Image
import numpy as np,json,sys
root=Path(sys.argv[1]); out=[]
for p in sorted((root/'baseline').glob('*.png')):
 q=root/'candidate'/p.name
 if not q.exists(): continue
 a=np.array(Image.open(p).convert('RGB'),dtype=np.int16);b=np.array(Image.open(q).convert('RGB'),dtype=np.int16)
 d=np.abs(a-b);pmax=d.max(axis=2); y,x=np.nonzero(pmax)
 out.append(dict(name=p.name,changed=int((pmax>0).sum()),total=int(pmax.size),max=int(pmax.max()),mean=float(d.mean()),gt2=int((pmax>2).sum()),gt10=int((pmax>10).sum()),bounds=[int(x.min()),int(y.min()),int(x.max()),int(y.max())] if len(x) else None,central_changed=int((pmax[120:660,270:1060]>0).sum()),central_total=int(pmax[120:660,270:1060].size),central_max=int(pmax[120:660,270:1060].max())))
print(json.dumps(out,indent=2))
