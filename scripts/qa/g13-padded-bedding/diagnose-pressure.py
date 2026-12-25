import numpy as np,json,pathlib,math,sys,collections
from PIL import Image
p=pathlib.Path(__file__).parent;bed=sys.argv[1] if len(sys.argv)>1 else 'g13_bed1';g=json.loads((p/f'{bed}-pressure-geometry.json').read_text());v=np.array(g['positions']);tri=v[np.array(g['indices']).reshape(-1,3)];n=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);a=np.linalg.norm(n,axis=1)/2;print('min area',a.min());n=n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12);normal=n[:11520].reshape(80,72,2,3).mean(2);l=np.clip(normal@np.array([-.35,.9,-.2]),0,1);Image.fromarray((np.clip(.52+.44*l,0,1)*255).astype('uint8')).resize((720,800),Image.Resampling.NEAREST).save(p/f'{bed}-pressure-normal-diagnostic.png');
class Surface:
 def __init__(self,tri):
  self.tri=tri;self.bins=collections.defaultdict(list);self.step=.04
  for i,t in enumerate(tri):
   a=np.floor(t[:,[0,2]].min(0)/self.step).astype(int);b=np.floor(t[:,[0,2]].max(0)/self.step).astype(int)
   for x in range(a[0],b[0]+1):
    for z in range(a[1],b[1]+1):self.bins[x,z].append(i)
 def hit(self,x,z):
  ids=self.bins.get((math.floor(x/self.step),math.floor(z/self.step)))
  if not ids:return np.array([])
  tri=self.tri[ids];a=tri[:,0];b=tri[:,1]-a;c=tri[:,2]-a;d=np.array([x,z])-a[:,[0,2]];den=b[:,0]*c[:,2]-b[:,2]*c[:,0];ok=abs(den)>1e-12;u=np.zeros(len(a));w=np.zeros(len(a));u[ok]=(d[ok,0]*c[ok,2]-d[ok,1]*c[ok,0])/den[ok];w[ok]=(b[ok,0]*d[ok,1]-b[ok,2]*d[ok,0])/den[ok];ok&=(u>=-1e-8)&(w>=-1e-8)&(u+w<=1+1e-8);return np.unique(np.round((a[:,1]+u*b[:,1]+w*c[:,1])[ok],8))
s=Surface(tri);raw=json.loads((p/'bed-support.json').read_text());r=raw['runner'][0 if bed=='g13_bed1' else 1];rs=Surface(np.array(r['positions']).reshape(-1,3)[np.array(r['indices']).reshape(-1,3)]);head=lambda x:.39+.046*np.sin(2*np.pi*((x/.6825+1)/2)+(1.2 if bed=='g13_bed1' else 2.8))+.013*np.cos(5*np.pi*((x/.6825+1)/2));clear=1;count=0;miss=0;near=[];multi=0
for i in range(34):
 x=-.669+(i+.5)*1.338/34;h=head(x)
 for j in range(20):
  z=h+.005+(j+.5)*(.915-h)/20;a=s.hit(x,z);b=rs.hit(x,z);
  if len(a) and len(b):clear=min(clear,b.min()-a.max());count+=1
for i in range(33):
 x=-.665+1.33*(i+.14)/32.3
 for j in range(29):
  z=-.425+1.34*(j+.15)/28.3;a=s.hit(x,z)
  if not len(a):miss+=int(abs(x)<.59);continue
  if len(a)>2:multi+=1
  if len(a)>1 and np.diff(a).min()<.0005:near.append((x,z,a.tolist()))
print({'runnerClearance':clear,'runnerCount':count,'interiorMiss':miss,'multiRays':multi,'near':near,'bounds':[v.min(0).tolist(),v.max(0).tolist()]})
