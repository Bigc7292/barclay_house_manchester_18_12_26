import numpy as np,json,pathlib,hashlib,struct,math,collections,sys
from pathlib import Path
p=Path(__file__).parent;src=Path(sys.argv[1]);gltf=src/'main.gltf';raw=(src/'throw_pillows_01.bin').read_bytes();assert hashlib.sha256(raw).hexdigest()=='cac134c38612894a301d265a0b2ad4ddbe57d15d7473d57592c397d445366476';assert hashlib.md5(gltf.read_bytes()).hexdigest()=='ffffc13de5ce464056e24217dc565d19';d=json.loads(gltf.read_text())
class Surface:
 def __init__(self,v,t):
  self.tri=v[t];self.bins=collections.defaultdict(list);self.step=.045
  for i,tri in enumerate(self.tri):
   a=np.floor(tri[:,[0,2]].min(0)/self.step).astype(int);b=np.floor(tri[:,[0,2]].max(0)/self.step).astype(int)
   for x in range(a[0],b[0]+1):
    for z in range(a[1],b[1]+1):self.bins[x,z].append(i)
 def hit(self,x,z):
  ids=self.bins.get((math.floor(x/self.step),math.floor(z/self.step)))
  if not ids:return np.array([])
  tri=self.tri[ids];a=tri[:,0];b=tri[:,1]-a;c=tri[:,2]-a;d=np.array([x,z])-a[:,[0,2]];den=b[:,0]*c[:,2]-b[:,2]*c[:,0];ok=abs(den)>1e-12;u=np.zeros(len(a));w=np.zeros(len(a));u[ok]=(d[ok,0]*c[ok,2]-d[ok,1]*c[ok,0])/den[ok];w[ok]=(b[ok,0]*d[ok,1]-b[ok,2]*d[ok,0])/den[ok];ok&=(u>=-1e-8)&(w>=-1e-8)&(u+w<=1+1e-8);return np.unique(np.round((a[:,1]+u*b[:,1]+w*c[:,1])[ok],8))
def normals(v,t):
 a=v[t[:,0]];q=np.cross(v[t[:,1]]-a,v[t[:,2]]-a);n=np.zeros_like(v)
 for k in range(3):np.add.at(n,t[:,k],q)
 return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def acc(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2'}[a['componentType']]);c={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];return np.ndarray((a['count'],c),dtype=dt,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize)).copy()
donors=[]
for m in d['meshes']:
 prim=m['primitives'][0];v=acc(prim['attributes']['POSITION']).astype(float);n=acc(prim['attributes']['NORMAL']).astype(float);uv=acc(prim['attributes']['TEXCOORD_0']);tri=acc(prim['indices']).reshape(-1,3);_,first,inv=np.unique(np.round(v/1e-5).astype(int),axis=0,return_index=True,return_inverse=True);w=v[first];vals,vecs=np.linalg.eigh(np.cov(w.T));basis=vecs[:,[2,0,1]]
 if basis[0,0]<0:basis[:,0]*=-1
 if basis[1,1]<0:basis[:,1]*=-1
 if np.linalg.det(basis)<0:basis[:,2]*=-1
 v=v@basis;v-=(v.min(0)+v.max(0))/2;n=n@basis;donors.append((v,tri,n,uv))
def rot(rx,ry,rz):
 sx,cx=np.sin(rx),np.cos(rx);sy,cy=np.sin(ry),np.cos(ry);sz,cz=np.sin(rz),np.cos(rz);return np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])
def fit(donor,w,h,depth,x,z,rx,ry,rz,supports,head=False):
 v,t,n,uv=donors[donor];scale=np.array([w,h,depth])/np.ptp(v,axis=0);assert min(scale)>.35 and max(scale)<1.35;v=v*scale;n=n/scale;n=n/np.linalg.norm(n,axis=1,keepdims=True)
 def sup(x,z):
  hs=[.558];
  for s in supports:
   q=s.hit(x,z)
   if len(q):hs.append(float(q.max()))
  return max(hs)
 best=None
 for dr,ds in [(0,0),(-.075,0),(.075,0),(0,-.055),(0,.055),(-.05,-.04),(.05,.04)]:
  R=rot(rx+dr,ry,rz+ds);q=v@R.T;q[:,0]+=x;q[:,2]+=z
  if head and q[:,2].min()<-.755:q[:,2]+=-.755-q[:,2].min()
  req=np.array([sup(a,c)-b for a,b,c in q]);lift=req.max()+.0008;near=int(np.sum(lift-req<.010));score=(near,-float(np.mean(np.sort(lift-req)[:max(1,len(req)//8)])))
  if best is None or score>best[0]:best=(score,q.copy(),n@R.T,lift,dr,ds,req)
 score,q,N,lift,dr,ds,req=best;q[:,1]+=lift;assert q[:,1].max()<1.19;print('donor',donor,'scale',scale,'contacts',score[0],'lift',lift,'tilt adjust',dr,ds,'bounds',q.min(0),q.max(0),flush=True);return(q,t,N,uv)
def merge(gs):
 v=[];t=[];n=[];uv=[];o=0
 for a,b,c,d in gs:v.append(a);t.append(b+o);n.append(c);uv.append(d);o+=len(a)
 return np.concatenate(v),np.concatenate(t),np.concatenate(n),np.concatenate(uv)
def rec(name,g):v,t,n,uv=g;return{'name':name,'positions':v.tolist(),'indices':t.reshape(-1).tolist(),'normals':n.tolist(),'uv':uv.tolist()}
for bed in ['g13_bed1','g13_bed2']:
 rawq=json.loads((p/f'{bed}-pressure-geometry.json').read_text());qv=np.array(rawq['positions']);qt=np.array(rawq['indices']);quv=np.array(rawq['uv'])*np.array([.2707081392676629/.2910233241569048,.27129998803138733/.2808000147342682]);qn=normals(qv,qt);q=(qv,qt,qn,quv);su=[Surface(qv,qt)];l=0 if bed=='g13_bed1' else 1;rear=[];front=[]
 for k,side in enumerate([-1,1]):rear.append(fit((l+k)%2,.52,.205,.35,side*.29,-.645,1.03+.06*k,.06*side,.025*side,su,True))
 for k,side in enumerate([-1,1]):front.append(fit((l+k+1)%2,.51,.175,.34,side*.285,-.342 if k==0 else -.315,.16+.04*k,.08*side,.025*side,su))
 ivory=fit(l,.36,.165,.28,-.20,.055 if bed=='g13_bed2' else .035,.07,.17,-.04,su);navy=fit(1-l,.36,.17,.27,.215,.015,.14,-.19,.04,su);white=merge(rear+front+[ivory]);b=[rec('pressure quilt',q),rec('authored atlas white pillows',white),rec('authored atlas navy pillow',navy)];(p/f'{bed}-padded-parts.json').write_text(json.dumps(b));print(bed,[(x['name'],len(x['positions']),len(x['indices'])//3) for x in b],flush=True)
