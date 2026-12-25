import numpy as np,json,pathlib,hashlib,math,sys,time,struct
from mathutils import Vector
from mathutils.bvhtree import BVHTree
p=pathlib.Path(__file__).parent;id=sys.argv[-1];src=pathlib.Path(sys.argv[-2]);start=time.monotonic();gltf=src/'main.gltf';raw=(src/'throw_pillows_01.bin').read_bytes();assert hashlib.sha256(raw).hexdigest()=='cac134c38612894a301d265a0b2ad4ddbe57d15d7473d57592c397d445366476';assert hashlib.md5(gltf.read_bytes()).hexdigest()=='ffffc13de5ce464056e24217dc565d19';d=json.loads(gltf.read_text())
def acc(i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5123:'<u2'}[a['componentType']]);c={'SCALAR':1,'VEC3':3,'VEC2':2}[a['type']];return np.ndarray((a['count'],c),dtype=dt,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize)).copy()
donors=[]
for m in d['meshes']:
 prim=m['primitives'][0];v=acc(prim['attributes']['POSITION']).astype(float);n=acc(prim['attributes']['NORMAL']).astype(float);uv=acc(prim['attributes']['TEXCOORD_0']);tri=acc(prim['indices']).reshape(-1,3);_,first,inv=np.unique(np.round(v/1e-5).astype(int),axis=0,return_index=True,return_inverse=True);w=v[first];vals,vecs=np.linalg.eigh(np.cov(w.T));basis=vecs[:,[2,0,1]]
 if basis[0,0]<0:basis[:,0]*=-1
 if basis[1,1]<0:basis[:,1]*=-1
 if np.linalg.det(basis)<0:basis[:,2]*=-1
 v=v@basis;v-=(v.min(0)+v.max(0))/2;n=n@basis;donors.append((v,tri,n,uv))
def R(ax,ay,az):
 a,b,c=np.sin([ax,ay,az]);d,e,f=np.cos([ax,ay,az]);return np.array([[1,0,0],[0,d,-a],[0,a,d]])@np.array([[e,0,b],[0,1,0],[-b,0,e]])@np.array([[f,-c,0],[c,f,0],[0,0,1]])
def tree(v,t):return BVHTree.FromPolygons([Vector(a) for a in v],np.array(t).reshape(-1,3).tolist(),all_triangles=True,epsilon=0)
q=json.loads((p/f'{id}-quilt-solved.json').read_text());v=np.array(q['positions']);t=np.array(q['indices']);s=np.array(q['scale']);center=np.array(q['rawCenter']);fit=lambda a:(np.array(a)-center)*s;unfit=lambda a:np.array(a)/s+center
rv=fit(q['protectedRawPositions']);rt=np.array(q['protectedRawIndices']);quilt=tree(v,t);protected=tree(rv,rt)
rawMask=set(q['sourceMask']);oldTriangles=[i for i in range(18745) if i not in rawMask];groups=json.loads((p/'components.json').read_text());bycomp={y:x['id'] for x in groups for y in x['triangles']};woodIds=[i for i,j in enumerate(oldTriangles) if bycomp[j] not in (16,17)];wood=tree(rv,rt[woodIds]);pairs=quilt.overlap(wood);print('Original source duvet/wood baseline pairs',len(pairs),flush=True)
def surface(pts):
 ys=[]
 for x,y,z in pts:
  h,_,_,_=quilt.ray_cast(Vector((x,1.35,z)),Vector((0,-1,0)),1.2);raw_y=(.438-center[1])*s[1];ys.append(max(raw_y,h.y if h is not None else raw_y))
 return np.array(ys)
def norms(v,t):
 n=np.zeros_like(v);tri=v[t];cr=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);
 for k in range(3):np.add.at(n,t[:,k],cr)
 return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
white=[];navy=[];pillows=[];report=[]
def fitted(name,donor,width,loft,depth,x,z,ax,ay,az):
 p,T,N,U=donors[donor];sc=np.array([width,loft,depth])/np.ptp(p,axis=0);assert min(sc)>.3 and max(sc)<1.4;P=p*sc;n=N/sc;n=n/np.linalg.norm(n,axis=1,keepdims=True)
 best=None
 for dx in [0,-.012,.012,-.024,.024]:
  for dz in [0,.015,-.015,.030,-.030,.045,-.045,.06]:
   for da in [0,-.07,.07,-.14,.14]:
    cost=abs(dx)*20+abs(dz)*14+abs(da)*2
    if best is not None and cost>best[0]+.1:continue
    rot=R(ax+da,ay,az);vv=P@rot.T;vv[:,0]+=x+dx;vv[:,2]+=z+dz;ys=surface(vv);delta=ys-vv[:,1];lift=delta.max()+.001;vv[:,1]+=lift
    for extra in [0,.0005,.001,.002,.003,.004]:
     a=vv+np.array([0.,extra,0.]);b=tree(a,T)
     if b.overlap(quilt) or b.overlap(protected) or any(b.overlap(c) for c in pillows):continue
     contacts=int(np.sum(lift+extra-delta<.01));score=cost+extra*20-.002*min(50,contacts)
     if best is None or score<best[0]:best=(score,a,n@rot.T,contacts,extra,dx,dz,da)
     break
    if best is not None and best[0]<-.05:break
   if best is not None and best[0]<-.05:break
  if best is not None and best[0]<-.05:break
 assert best is not None,(id,name)
 _,a,n,contacts,extra,dx,dz,da=best;B=tree(a,T);pillows.append(B);report.append({'name':name,'donor':donor,'contactsWithin10mm':contacts,'adjustment':[dx,extra,dz,da],'bounds': [a.min(0).tolist(),a.max(0).tolist()]});print(id,report[-1],flush=True);return (a,T,n,U)
narrow=id=='g12_bed2'
if narrow:
 white.append(fitted('rear white',0,.53,.195,.34,0.,-.63,.90,.025,.015))
 white.append(fitted('front white',1,.49,.165,.28,.015,-.365,.44,-.02,.01))
 navy.append(fitted('navy accent',0,.33,.15,.25,0.,-.10,.20,.05,-.025))
else:
 seed=0 if id=='g12_bed1' else 1
 for side in [-1,1]:white.append(fitted('rear white '+str(side),(seed+(side==1))%2,.49,.19,.34,side*.26,-.655,.88+.035*side,.03*side,.015*side))
 for side in [-1,1]:white.append(fitted('front white '+str(side),(seed+(side==-1))%2,.45,.165,.29,side*.252,-.37,.40+.03*side,-.04*side,.015*side))
 navy.append(fitted('navy accent',1-seed,.35,.16,.26,.015,-.085,.20,.08,-.035))
def merge(gs):
 v=[];t=[];n=[];uv=[];o=0
 for a,b,c,d in gs:v.append(a);t.append(b+o);n.append(c);uv.append(d);o+=len(a)
 return np.concatenate(v),np.concatenate(t),np.concatenate(n),np.concatenate(uv)
# AO in physical fitted coordinates, exact donor frame and replacement geometry.
parts=[merge(white),merge(navy)]
vertices=[];triangles=[]
for a,b,c,d in parts+[(v,t,None,None),(rv,rt,None,None)]:
 off=len(vertices);vertices+=a.tolist();triangles+=(b+off).tolist()
scene=tree(np.array(vertices),np.array(triangles));binary=bytearray(b'BHP5'+struct.pack('<I',2));counts=[];stats=[]
for j,(a,b,n,u) in enumerate(parts):
 colors=[];strength=.16
 for i,(xyz,no) in enumerate(zip(a,n)):
  normal=Vector(no);tangent=normal.cross(Vector((0,1,0)) if abs(no[1])<.85 else Vector((1,0,0))).normalized();bitangent=normal.cross(tangent).normalized();origin=Vector(xyz)+normal*.0017;occ=0
  for k in range(20):
   h=(k+.5)/20;phi=(k*2.399963229728653+(i%17)*.37)%(2*math.pi);rad=math.sqrt(h);direction=(tangent*(rad*math.cos(phi))+bitangent*(rad*math.sin(phi))+normal*math.sqrt(1-h)).normalized();hit,_,_,dist=scene.ray_cast(origin,direction,.105)
   if hit is not None and dist is not None and dist>.001:occ+=(1-dist/.105)**1.8
  colors.append(round(255*(1-strength*occ/20)))
 # Store raw donor coordinates, inverse-normal correction for per-slot actual fit.
 A=unfit(a);N=n*s;N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12);idx=b.reshape(-1);ao=np.array(colors,dtype=np.uint8);assert len(a)<65535 and np.isfinite(A).all() and ao.min()>=180
 assert (A.min(0)>=np.array([-.7114,-.0001,-1.0532])).all() and (A.max(0)<=np.array([.7825,1.5339,.987])).all(),(id,j,A.min(0),A.max(0))
 binary+=struct.pack('<II',len(A),len(idx))+A.astype('<f4').tobytes()+np.round(N*32767).clip(-32767,32767).astype('<i2').tobytes()+u.astype('<f4').tobytes()+ao.tobytes()+idx.astype('<u2').tobytes()
 counts.append([len(A),len(idx)]);stats.append({'boundsRaw':[A.min(0).tolist(),A.max(0).tolist()],'aoMin':int(ao.min()),'aoMax':int(ao.max())})
f=p/f'{id}-gothic-pillows.bin';f.write_bytes(binary);result={'id':id,'sha':hashlib.sha256(binary).hexdigest(),'bytes':len(binary),'counts':counts,'unchangedOriginalQuiltWoodOverlap':len(pairs),'quiltMattressContactPairs':len(quilt.overlap(protected)),'quilt':q['report'],'pillows':report,'stats':stats,'seconds':time.monotonic()-start};(p/f'{id}-pillow-only-report.json').write_text(json.dumps(result,indent=2));print('DONE',id,result,flush=True)
