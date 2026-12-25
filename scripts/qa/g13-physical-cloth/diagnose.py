import numpy as np,json,pathlib,sys
from PIL import Image
p=pathlib.Path(sys.argv[1]).resolve();bed=sys.argv[2] if len(sys.argv)>2 else 'g13_bed1';d=json.loads((p/f'{bed}-top.json').read_text());v=np.array(d['positions']);t=np.array(d['indices']).reshape(-1,3);tri=v[t];pin=np.array(d['pins']);target=np.array(d['targetThree']);exact=pin[pin[:,1]==1,0].astype(int);e1=tri[:,1]-tri[:,0];e2=tri[:,2]-tri[:,0];n=np.cross(e1,e2);areas=np.linalg.norm(n,axis=1)/2;report={'pinCount':len(exact),'maxDriftMm':float(1000*np.max(np.linalg.norm(v[exact]-target[exact],axis=1))),'minTriangleArea':float(areas.min()),'downNormalFrac':float(np.mean(n[:,1]<0))};n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12);n=n.reshape(80,72,2,3).mean(2);l=np.clip(n@np.array([-.35,.9,-.2]),0,1);Image.fromarray((np.clip(.55+.4*l,0,1)*255).astype('uint8')).resize((720,800),Image.Resampling.NEAREST).save(p/f'{bed}-normal-diagnostic.png')
def yhit(p,tri):
 a=tri[:,0];b=tri[:,1]-a;c=tri[:,2]-a;d=np.array(p)-a[:,[0,2]];den=b[:,0]*c[:,2]-b[:,2]*c[:,0];ok=abs(den)>1e-12;u=np.zeros(len(a));w=np.zeros(len(a));u[ok]=(d[ok,0]*c[ok,2]-d[ok,1]*c[ok,0])/den[ok];w[ok]=(b[ok,0]*d[ok,1]-b[ok,2]*d[ok,0])/den[ok];ok&=(u>=-1e-8)&(w>=-1e-8)&(u+w<=1+1e-8);return np.unique(np.round((a[:,1]+u*b[:,1]+w*c[:,1])[ok],8))
raw=json.loads((p/'bed-support.json').read_text());r=raw['runner'][0 if bed=='g13_bed1' else 1];rt=np.array(r['positions']).reshape(-1,3)[np.array(r['indices']).reshape(-1,3)];clear=1;miss=[];multi=[];hmiss=0;count=0;head=lambda x:.39+.046*np.sin(2*np.pi*((x/.6825+1)/2)+(1.2 if bed=='g13_bed1' else 2.8))+.013*np.cos(5*np.pi*((x/.6825+1)/2));
for i in range(34):
 x=-.669+(i+.5)*1.338/34;z0=head(x)
 for j in range(20):
  z=z0+.005+(j+.5)*(.915-z0)/20;a=yhit((x,z),tri);b=yhit((x,z),rt)
  if not len(a) or not len(b):hmiss+=1;continue
  clear=min(clear,b.min()-a.max());count+=1
for i in range(33):
 x=-.665+1.33*(i+.14)/32.3
 for j in range(29):
  z=-.425+1.34*(j+.15)/28.3;a=yhit((x,z),tri)
  if not len(a):miss.append((x,z))
  if len(a)>1:multi.append((x,z,a.tolist()))
report.update({'runnerClearance':clear,'runnerCount':count,'runnerMiss':hmiss,'miss':len(miss),'insideMattressMiss':sum(abs(x)<=.59 for x,z in miss),'multiple':multi,'missPoints':miss});(p/f'{bed}-diagnostics.json').write_text(json.dumps(report,indent=2));print({k:v for k,v in report.items() if k!='missPoints'})
