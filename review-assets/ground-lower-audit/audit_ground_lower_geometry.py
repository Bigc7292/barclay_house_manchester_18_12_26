import argparse,hashlib,json,sys
from pathlib import Path
import numpy as np
S=Path(__file__).resolve().parent;ROOT=S.parents[1];sys.path.insert(0,str(ROOT/'scripts/east-f2-39'));from glb_helpers import G
p=argparse.ArgumentParser(description='Read-only lower-return scene triangle audit; optional packed canonical/native files.');p.add_argument('--packed-dir',type=Path);p.add_argument('--output',type=Path);a=p.parse_args();pub=ROOT/'public';locks=json.loads((ROOT/'scripts/east-f2-39/protected-hashes.json').read_text()); verified=[]
for r in locks:
 h=hashlib.sha256((pub/r['path']).read_bytes()).hexdigest();assert h==r['expected'];verified.append({'path':r['path'],'sha256':h})
P=np.array([[-24.62,10],[12.8,12.94],[13.07,12.04],[13.15,11.33],[13.16,10.63],[13.01,9.8],[8.62,1.31],[10.83,.19],[13.59,-1.22],[3.59,-20.65],[-10.87,-17.37],[-22.75,-16.22],[-23.23,-15.55]])
files=[pub/'stage/plain.glb',pub/'hybrid/project-side-rear-geometry-v4.glb']
if a.packed_dir:files.extend([a.packed_dir/'canonical-scene-packed.glb',a.packed_dir/'native-scene-packed.glb'])
results=[]
for f in files:
 g=G(f); rec={'name':f.name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'edges':[]}
 for e in [5,12]:
  z=P[e]; vec=P[(e+1)%len(P)]-z; L=np.linalg.norm(vec); u=vec/L;n=np.array([-u[1],u[0]]);ed={'edge':e,'length_m':float(L),'triangles':[]}
  for i,nd in enumerate(g.d['nodes']):
   if i not in g.mat or 'mesh' not in nd:continue
   for k,pr in enumerate(g.d['meshes'][nd['mesh']]['primitives']):
    t,_=g.tri(i,k);xy=t[:,:,[0,2]]-z;s=xy@u;depth=xy@n;y=t[:,:,1];q=(s.max(1)>=-.02)&(s.min(1)<=L+.02)&(np.max(abs(depth),axis=1)<.55)&(y.min(1)<5.76)&(y.max(1)>2.1)&(np.ptp(y,axis=1)>.05)
    if q.any():ed['triangles'].append({'nodeIndex':i,'node':nd.get('name'),'primitive':k,'material':pr['material'],'ordinals':np.flatnonzero(q).tolist(),'along_m':[float(s[q].min()),float(s[q].max())],'y_m':[float(y[q].min()),float(y[q].max())],'depth_m':[float(depth[q].min()),float(depth[q].max())]})
  rec['edges'].append(ed)
 results.append(rec)
out={'protectedInputs':verified,'method':'world-position triangle near facade plane, vertical extent >.05m overlapping model ground y2.1..5.76; not a survey or visible glass count','sceneResults':results};body=json.dumps(out,indent=2)
if a.output:a.output.write_text(body,encoding='utf-8')
else:print(body)
