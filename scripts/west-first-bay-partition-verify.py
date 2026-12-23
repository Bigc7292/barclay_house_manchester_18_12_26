import json,struct,math,random,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]; p=root/'public/hybrid/canonical-review/native-scene-v3-packed.glb';q=Path(sys.argv[1]);out=Path(sys.argv[2]);assert not out.exists()
def load(p):
 b=p.read_bytes();n=struct.unpack_from('<I',b,12)[0];return json.loads(b[20:20+n]),b[28+n:]
def vals(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];off=v.get('byteOffset',0)+a.get('byteOffset',0);s=struct.Struct('<'+{5126:'f',5125:'I',5123:'H'}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]);return [s.unpack_from(b,off+k*v.get('byteStride',s.size))for k in range(a['count'])]
def unpack(d,b,p):
 a={k:vals(d,b,i)for k,i in p['attributes'].items()};ix=[x[0]for x in vals(d,b,p['indices'])];return [[{k:v[j]for k,v in a.items()}for j in ix[i:i+3]]for i in range(0,len(ix),3)]
def bary(t,p):
 (x,y),(a,b),(c,d)=t;u,v=p;det=(b-d)*(x-c)+(c-a)*(y-d);r=((b-d)*(u-c)+(c-a)*(v-d))/det;s=((d-y)*(u-c)+(x-c)*(v-d))/det;return r,s,1-r-s
base,bb=load(p);cand,cb=load(q);random.seed(135);report=[]
for mi,ordinals,upper in ((25,(31,32),True),(34,(48,49),False)):
 oldpr=base['meshes'][mi]['primitives'];newpr=cand['meshes'][mi]['primitives'];assert newpr[1:len(oldpr)]==oldpr[1:]
 o=unpack(base,bb,oldpr[0]);p0=o[ordinals[0]][0]['POSITION'];p1=o[ordinals[0]][1]['POSITION']; dx,dz=p1[0]-p0[0],p1[2]-p0[2];L=math.hypot(dx,dz)
 def plane(v):
  p=v['POSITION'];return ((p[0]-p0[0])*dx/L+(p[2]-p0[2])*dz/L,p[1])
 old=[o[i]for i in ordinals];assert unpack(cand,cb,newpr[0])==[t for i,t in enumerate(o)if i not in ordinals];rem=unpack(cand,cb,newpr[-2]);sel=unpack(cand,cb,newpr[-1]);maxerr=0
 for group,colored in ((rem,False),(sel,True)):
  for t in group:
   for v in t:
    pt=plane(v); choices=[(tri,bary([plane(x)for x in tri],pt))for tri in old];tri,w=next((tri,w)for tri,w in choices if min(w)>=-1e-6)
    for k in tri[0]:
     if colored and k=='TEXCOORD_1':continue
     pred=[sum(w[j]*tri[j][k][i]for j in range(3))for i in range(len(v[k]))];maxerr=max(maxerr,max(abs(a-b)for a,b in zip(pred,v[k])))
    if colored:assert pt[0]>=20.62999 and (not upper or pt[1]>=5.76299)
 assert maxerr<1e-5
 n=10000;lo=min(plane(v)[1]for t in old for v in t);hi=max(plane(v)[1]for t in old for v in t)
 for _ in range(n):
  pt=(random.random()*L,lo+random.random()*(hi-lo));inside=[t for t in rem+sel if min(bary([plane(x)for x in t],pt))>=0];assert len(inside)==1;selected=inside[0] in sel;assert selected==(pt[0]>=20.63*L/25.5878 and (not upper or pt[1]>=5.763))
 print(mi,'10000 samples exact coverage, max interpolated source attribute residual',maxerr);report.append({'mesh':mi,'randomPlaneSamples':n,'exactlyOneTriangleEach':True,'maxAttributeResidual':maxerr})
out.write_text(json.dumps(report,indent=2))
