import argparse,importlib.util,json,math,random
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];sp=importlib.util.spec_from_file_location('wa',ROOT/'scripts/west-first-bay-wall-apertures.py');wa=importlib.util.module_from_spec(sp);sp.loader.exec_module(wa);wc=wa.wc
ap=argparse.ArgumentParser();ap.add_argument('--overlay',required=True,type=Path);ap.add_argument('--apertures',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);args=ap.parse_args();assert not args.out.exists();orig,ob=wc.load((ROOT/'public/stage/plain.glb').read_bytes());d,b=wc.load(args.overlay.read_bytes());ev=json.loads(args.apertures.read_text());holes={h['id']:h['polygon_sY']for h in ev['holes']};assert wc.sha(args.apertures.read_bytes())==wa.POLY_SHA;random.seed(134)
def tris(dd,bb,p):
 a={k:wc.vals(dd,bb,i)for k,i in p['attributes'].items()};ix=[v[0]for v in wc.vals(dd,bb,p['indices'])];return [[{k:arr[j]for k,arr in a.items()}for j in ix[i:i+3]]for i in range(0,len(ix),3)]
results=[]
for mi,upper in ((25,True),(34,False)):
 o=tris(orig,ob,orig['meshes'][mi]['primitives'][0]);layers=[(37,38)] if upper else[(48,49),(52,53)];a=o[layers[0][0]][0]['POSITION'];c=o[layers[0][0]][1]['POSITION'];dx=c[0]-a[0];dz=c[2]-a[2];L=math.hypot(dx,dz)
 def xy(v):p=v['POSITION'];return ((p[0]-a[0])*dx/L+(p[2]-a[2])*dz/L,p[1])
 def pn(v):p=v['POSITION'];return ((p[0]-a[0])*(-dz)+(p[2]-a[2])*dx)/L
 actual=[(t,bool(i))for i,p in enumerate(d['meshes'][0 if upper else 1]['primitives'])for t in tris(d,b,p)]
 assert all(wc.area(t)>1e-9 for t,_ in actual)
 for li,ords in enumerate(layers):
  old=[o[i]for i in ords];plane=pn(old[0][0]);sub=[(t,c)for t,c in actual if all(abs(pn(v)-plane)<1e-5 for v in t)];assert sub;maxerr=0
  for t,col in sub:
   for v in t:
    q=xy(v);src,w=next((p,w)for p in old if min(w:=wa.bary([xy(x)for x in p],q))>=-5e-6)
    for key in src[0]:
     if col and key=='TEXCOORD_1':continue
     pred=[sum(w[j]*src[j][key][k]for j in range(3))for k in range(len(v[key]))];maxerr=max(maxerr,max(abs(x-y)for x,y in zip(pred,v[key])))
  assert maxerr<2e-5
  lo=min(xy(v)[1]for t in old for v in t);hi=max(xy(v)[1]for t in old for v in t);testing=holes if upper else {'arch':holes['W-FG-06']};projected=[([xy(v)for v in t],c)for t,c in sub]
  for _ in range(3000):
   q=(random.random()*L,lo+random.random()*(hi-lo));matches=[c for t,c in projected if min(wa.bary(t,q))>=0];expected=not any(wa.point_in(h,q)for h in testing.values());assert len(matches)==int(expected)
   if expected:assert matches[0]==(li==0 and q[0]>=wc.SEAM and(not upper or q[1]>=wc.Y))
  results.append({'mesh':mi,'layer':li,'actualFloat32Triangles':len(sub),'float32SampleCoverage':3000,'maxSourceAttributeResidual':maxerr,'allNonTargetSourceAttributesPreserved':True})
args.out.write_text(json.dumps(results,indent=2));print(json.dumps(results,indent=2))
