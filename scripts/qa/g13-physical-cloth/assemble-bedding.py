import numpy as np,json,pathlib,hashlib,struct,math,collections,sys
from pathlib import Path
p=Path(sys.argv[1]).resolve(); src=Path(sys.argv[2]).resolve();gltf=src/'main.gltf';b=src/'throw_pillows_01.bin';raw=b.read_bytes();assert hashlib.sha256(raw).hexdigest()=='cac134c38612894a301d265a0b2ad4ddbe57d15d7473d57592c397d445366476';assert hashlib.md5(gltf.read_bytes()).hexdigest()=='ffffc13de5ce464056e24217dc565d19';d=json.loads(gltf.read_text())
tile=np.array([.2707081392676629,.27129998803138733]);nx=72;nz=80;n=(nx+1)*(nz+1)
def geom(v,t,uv):return(np.asarray(v,dtype=np.float64),np.asarray(t,dtype=np.int64).reshape(-1,3),np.asarray(uv,dtype=np.float64))
def normals(v,t):
 a=v[t[:,0]];q=np.cross(v[t[:,1]]-a,v[t[:,2]]-a);n=np.zeros_like(v)
 for k in range(3):np.add.at(n,t[:,k],q)
 return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def closed(g,name):
 v,t,uv=g;a=v[t[:,0]];areas=np.linalg.norm(np.cross(v[t[:,1]]-a,v[t[:,2]]-a),axis=1)*.5;vol=float(np.sum(np.einsum('ij,ij->i',a,np.cross(v[t[:,1]],v[t[:,2]])))/6);ed=collections.Counter();ori=collections.Counter()
 for f in t:
  for j in range(3):a,b=int(f[j]),int(f[(j+1)%3]);key=tuple(sorted((a,b)));ed[key]+=1;ori[key]+=1 if a<b else -1
 assert min(areas)>1e-11,(name,float(min(areas)));assert all(c==2 for c in ed.values()),(name,collections.Counter(ed.values()));assert all(c==0 for c in ori.values()),name;assert vol>0,(name,vol)
 return{'name':name,'vertices':len(v),'triangles':len(t),'volume':vol,'minArea':float(min(areas)),'bounds':[v.min(0).tolist(),v.max(0).tolist()]}
def merge(gs):
 vs=[];ts=[];uvs=[];o=0
 for v,t,uv in gs:vs.append(v);ts.append(t+o);uvs.append(uv);o+=len(v)
 return geom(np.concatenate(vs),np.concatenate(ts),np.concatenate(uvs))
def quilt(bed):
 d=json.loads((p/f'{bed}-top.json').read_text());v=np.array(d['positions']);uv=np.array(d['uv']);top=[]
 for j in range(nz):
  for i in range(nx):
   a=j*(nx+1)+i;b=a+1;c=a+nx+1;dd=c+1
   top.extend([(a,c,dd),(a,dd,b)] if ((i==0 and j==0) or (i==nx-1 and j==nz-1)) else [(a,c,b),(b,c,dd)])
 top=np.array(top);normal=normals(v,top);pts=v.tolist();tex=uv.tolist();lower={}
 for j in range(nz+1):
  for i in range(nx+1):
   k=j*(nx+1)+i;a=2*i/nx-1;w=j/nz;edge=i==0 or i==nx or j==0 or j==nz
   if edge:lower[k]=k;continue
   dist=min((1-abs(a))*.68,w*1.35,(1-w)*1.35);taper=math.sqrt(min(1,dist/.04));x,y,z=v[k];edgefold=np.clip((abs(x)-.55)/.055,0,1);head=.39+.046*math.sin(2*math.pi*((x/.6825+1)/2)+(1.2 if bed=='g13_bed1' else 2.8))+.013*math.cos(5*math.pi*((x/.6825+1)/2));pinblend=np.clip((z-(head-.04))/.04,0,1);sideThick=(.0013+.0032*np.clip((abs(x)-.632)/.03,0,1))*(1-pinblend)+.009*pinblend;thick=(.018*(1-edgefold)+sideThick*edgefold)*taper
   # Thin exposed side folds retain solver geometry and prevent offset layer
   # crossing the actual near fold pair. Top positions never changed.
   lower[k]=len(pts);pts.append((v[k]-normal[k]*thick).tolist());tex.append(uv[k].tolist())
 bottom=np.array([[lower[f[0]],lower[f[2]],lower[f[1]]] for f in top]);return geom(pts,np.concatenate([top,bottom]),tex),geom(v,top,uv)
# Spatial xy bin index for actual vertical support (not bounding-box guesses).
class Surface:
 def __init__(self,g):
  v,t,uv=g;self.tri=v[t];self.bins=collections.defaultdict(list);self.step=.04
  for i,tri in enumerate(self.tri):
   a=np.floor(tri[:,[0,2]].min(0)/self.step).astype(int);b=np.floor(tri[:,[0,2]].max(0)/self.step).astype(int)
   for x in range(a[0],b[0]+1):
    for z in range(a[1],b[1]+1):self.bins[x,z].append(i)
 def hit(self,x,z):
  ids=self.bins.get((math.floor(x/self.step),math.floor(z/self.step))); 
  if not ids:return np.array([])
  tri=self.tri[ids];a=tri[:,0];b=tri[:,1]-a;c=tri[:,2]-a;d=np.array([x,z])-a[:,[0,2]];den=b[:,0]*c[:,2]-b[:,2]*c[:,0];ok=abs(den)>1e-12;u=np.zeros(len(a));w=np.zeros(len(a));u[ok]=(d[ok,0]*c[ok,2]-d[ok,1]*c[ok,0])/den[ok];w[ok]=(b[ok,0]*d[ok,1]-b[ok,2]*d[ok,0])/den[ok];ok&=(u>=-1e-8)&(w>=-1e-8)&(u+w<=1+1e-8);return np.unique(np.round((a[:,1]+u*b[:,1]+w*c[:,1])[ok],8))
def acc(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2'}[a['componentType']]);c={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];return np.ndarray((a['count'],c),dtype=dt,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize)).copy()
donors=[]
for i,m in enumerate(d['meshes']):
 prim=m['primitives'][0];v=acc(prim['attributes']['POSITION']).astype(float);tri=acc(prim['indices']).reshape(-1,3);# weld UV seam duplicate positions, retain original geometry
 _,first,inv=np.unique(np.round(v/1e-5).astype(int),axis=0,return_index=True,return_inverse=True);v=v[first];tri=inv[tri];vals,vecs=np.linalg.eigh(np.cov(v.T));basis=vecs[:,[2,0,1]]
 if basis[0,0]<0:basis[:,0]*=-1
 if basis[1,1]<0:basis[:,1]*=-1
 if np.linalg.det(basis)<0:basis[:,2]*=-1
 v=v@basis;v-=(v.min(0)+v.max(0))/2
 g=geom(v,tri,(v[:,[0,2]]/tile));m=closed(g,'PolyHaven donor '+str(i));print(m);donors.append(g)
def rot(rx,ry,rz):
 sx,cx=np.sin(rx),np.cos(rx);sy,cy=np.sin(ry),np.cos(ry);sz,cz=np.sin(rz),np.cos(rz);Rx=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]);Ry=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]);Rz=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]);return Rx@Ry@Rz

def fit(donor,w,h,depth,x,z,rx,ry,rz,supports,head=False):
 v,t,_=donors[donor];scale=np.array([w,h,depth])/np.ptp(v,axis=0);assert min(scale)>.32 and max(scale)<1.35;v=v*scale;uv=v[:,[0,2]]/tile;v=v@rot(rx,ry,rz).T;v[:,0]+=x;v[:,2]+=z
 if head and v[:,2].min()<-.755:v[:,2]+=-.755-v[:,2].min()
 def sup(x,z):
  hs=[.558];
  for s in supports:
   q=s.hit(x,z)
   if len(q):hs.append(float(q.max()))
  return max(hs)
 req=np.array([sup(a,c)-b for a,b,c in v]);lift=req.max()+.001;v[:,1]+=lift;near=int(np.sum(lift-req<.012));print('donor',donor,'scale',scale,'contact verts',near,'clear min',float(np.min(lift-req)), 'height',v[:,1].min(),v[:,1].max());return geom(v,t,uv)
rawSupport=json.loads((p/'bed-support.json').read_text());summaries=[]
for bed in ['g13_bed1','g13_bed2']:
 q,top=quilt(bed);qstats=closed(q,bed+' closed cloth shell');print(qstats);s=Surface(q);tops=Surface(top);r=rawSupport['runner'][0 if bed=='g13_bed1' else 1];rs=Surface(geom(np.array(r['positions']).reshape(-1,3),np.array(r['indices']).reshape(-1,3),np.zeros((len(r['positions'])//3,2))));clear=1;near=0;edgeNear=0;miss=0;multi=0;minpair=1;headfun=lambda x:.39+.046*np.sin(2*np.pi*((x/.6825+1)/2)+(1.2 if bed=='g13_bed1' else 2.8))+.013*np.cos(5*np.pi*((x/.6825+1)/2))
 for i in range(34):
  x=-.669+(i+.5)*1.338/34;head=headfun(x)
  for j in range(20):
   z=head+.005+(j+.5)*(.915-head)/20; a=s.hit(x,z);b=rs.hit(x,z)
   assert len(a) and len(b),(bed,x,z);clear=min(clear,b.min()-a.max())
 for i in range(33):
  x=-.665+1.33*(i+.14)/32.3
  for j in range(29):
   z=-.425+1.34*(j+.15)/28.3;a=s.hit(x,z)
   if not len(a):miss+=1;assert abs(x)>.59,(bed,x,z);continue
   if len(a)>2:multi+=1
   if len(a)>1:
    mins=np.diff(a).min();minpair=min(minpair,mins);
    if mins<.0005:
     if abs(x)>.645 and len(a)==2:edgeNear+=1
     else:near+=1
     print("thin pair",x,z,a.tolist(),flush=True)
 print(bed,'runner clearance',clear,'coverage misses',miss,'multi',multi,'minpair',minpair,'near',near);assert clear>.0015 and near==0
 front=[];rear=[];su=[tops];l=0 if bed=='g13_bed1' else 1
 for k,side in enumerate([-1,1]):
  g=fit((l+k)%2,.51,.185,.34,side*.29,-.65,1.02+.08*k,.05*side,.02*side,su,True);rear.append(g)
 for k,side in enumerate([-1,1]):
  g=fit((l+k+1)%2,.48,.14,.315,side*.285,-.365,.12+.06*k,.08*side,.025*side,su);front.append(g)
 supports=su+[Surface(x) for x in front]
 ivory=fit(l,.35,.14,.265,-.18,.025,.04,.18,-.05,su) if bed=='g13_bed2' else fit(l,.35,.14,.265,-.18,-.13,.10,.18,-.05,supports);navy=fit(1-l,.34,.135,.26,.205,-.10,.15,-.20,.045,supports)
 white=merge(rear+front+[ivory]);cotton=white
 stats=[qstats,closed(white,bed+' donor white pillows'),closed(navy,bed+' donor navy pillow')];print(stats)
 # Compact geometry-only per bed, three record parts. Raw authored fit unchanged.
 b=bytearray(b'BHPC'+struct.pack('<I',3))
 for v,t,uv in [q,white,navy]:
  assert len(v)<65535 and len(uv)==len(v) and np.isfinite(v).all() and np.isfinite(uv).all();b+=struct.pack('<II',len(v),t.size)+v.astype('<f4').tobytes()+uv.astype('<f4').tobytes()+t.astype('<u2').tobytes()
 f=p/f'{bed}-physical-bedding.bin';f.write_bytes(b);summaries.append({'bed':bed,'parts':stats,'runnerClearance':clear,'coverageMisses':miss,'multiRays':multi,'minLayerPair':minpair,'nearPair':near,'thinEdgePair':edgeNear,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()})
(p/'physical-bedding-export.json').write_text(json.dumps(summaries,indent=2));print(json.dumps(summaries,indent=2))

