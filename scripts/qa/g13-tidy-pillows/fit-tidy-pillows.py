import json,pathlib,numpy as np,math,time
from mathutils import Vector
from mathutils.bvhtree import BVHTree
p=pathlib.Path(__file__).parent;start=time.monotonic();r=json.loads((p/'g13_bed2-padded-parts.json').read_text());sup=json.loads((p/'bed-support.json').read_text());q=r[0]
def tree(v,t):return BVHTree.FromPolygons([Vector(x) for x in np.array(v).reshape(-1,3)],np.array(t).reshape(-1,3).tolist(),all_triangles=True,epsilon=0)
quilt=tree(q['positions'],q['indices']);sources=[(a['name'],tree(a['positions'],a['indices'])) for a in sup['frame']]+[('runner',tree(sup['runner'][1]['positions'],sup['runner'][1]['indices'])),('quilt',quilt)]
# Source bed2 pillow ranges: rear left/right and front left/right and ivory.
counts=[1717,1653,1653,1717,1717];names=['rear left','rear right','front left','front right','ivory accent','navy accent'];meshes=[];t=np.array(r[1]['indices']).reshape(-1,3);off=0
for i,n in enumerate(counts):
 tt=t[(t[:,0]>=off)&(t[:,0]<off+n)]-off;meshes.append((np.array(r[1]['positions'][off:off+n]),np.array(r[1]['normals'][off:off+n]),tt,1,off,n));off+=n
assert off==8457
meshes.append((np.array(r[2]['positions']),np.array(r[2]['normals']),np.array(r[2]['indices']).reshape(-1,3),2,0,1653))
def R(ax,ay,az):
 a,b,c=np.sin([ax,ay,az]);d,e,f=np.cos([ax,ay,az]);return np.array([[1,0,0],[0,d,-a],[0,a,d]])@np.array([[e,0,b],[0,1,0],[-b,0,e]])@np.array([[f,-c,0],[c,f,0],[0,0,1]])
def collision(v,t,others):
 b=tree(v,t);return [(k,len(o)) for k,tr in others if (o:=b.overlap(tr))]
def surface(v):
 ys=[]
 for x,y,z in v:
  hit,_,_,_=quilt.ray_cast(Vector((x,1.3,z)),Vector((0,-1,0)),1.1);ys.append(max(.558,hit.y if hit is not None else .558))
 return np.array(ys)
reports=[]
# Keep neat rear pair in exact supplied pose. Front pair sits more upright,
# near symmetric x, z. Accents aligned as tidy grouped centered pair.
for k,target in [(2,(-.276,-.299,.43,.06,-.02)),(3,(.276,-.299,.38,-.06,.02)),(4,(-.194,.038,.24,-.14,.035)),(5,(.194,.038,.24,.15,-.035))]:
 pv,pn,pt,rec,off,n=meshes[k];center=(pv.min(0)+pv.max(0))/2;base=pv-center;other=sources+[(names[j],tree(o[0],o[2])) for j,o in enumerate(meshes) if j!=k and (j<k or j<2)]
 # Future pillows can be repositioned, but use fixed earlier fitted ones and
 # exact support. Vary pitch/fore-aft minimally to secure natural contact.
 tx,tz,ax,ay,az=target;best=None
 for dx in [0,-.008,.008,-.016,.016,-.024,.024]:
  for dz in [0,-.012,.012,-.024,.024,-.036,.036,.048]:
   for da in [0,-.07,.07,-.14,.14]:
    penalty=abs(dx)*20+abs(dz)*14+abs(da)*2
    if best is not None and penalty>best[0]+.1:continue
    rot=R(ax+da,ay,az);v=base@rot.T;v[:,0]+=tx+dx;v[:,2]+=tz+dz;ys=surface(v);delta=ys-v[:,1];lift=delta.max()+.001;v[:,1]+=lift
    for extra in [0,.0005,.001,.002,.003,.004]:
     vv=v+np.array([0.,extra,0.]);bad=collision(vv,pt,other)
     if not bad:
      contacts=int(np.sum(lift+extra-delta<.010));score=penalty+extra*20-.0015*min(50,contacts)
      if best is None or score<best[0]:best=(score,vv,pn@rot.T,tx+dx,tz+dz,ax+da,lift,extra,contacts)
      break
    if best is not None and best[0]<-.05:break
   if best is not None and best[0]<-.05:break
  if best is not None and best[0]<-.05:break
 assert best is not None,(names[k],target)
 _,vv,nn,x,z,angle,lift,extra,contacts=best;meshes[k]=(vv,nn,pt,rec,off,n);r[rec]['positions'][off:off+n]=vv.tolist();r[rec]['normals'][off:off+n]=nn.tolist();report={'name':names[k],'oldCenter':center.tolist(),'newCenter':((vv.min(0)+vv.max(0))/2).tolist(),'additionalPitchDegrees':math.degrees(angle),'touchWithin10mm':contacts,'triangleClearanceExtraM':extra,'min':vv.min(0).tolist(),'max':vv.max(0).tolist()};reports.append(report);print(report,flush=True)
allpairs=[]
for k,m in enumerate(meshes):
 others=sources+[(names[j],tree(o[0],o[2])) for j,o in enumerate(meshes) if j!=k];bad=collision(m[0],m[2],others);allpairs.extend((names[k],a,b) for a,b in bad)
assert not allpairs,allpairs
(p/'g13_bed2-tidy-parts.json').write_text(json.dumps(r));(p/'tidy-pose-report.json').write_text(json.dumps({'poses':reports,'allIntersectionPairs':allpairs,'seconds':time.monotonic()-start},indent=2));print('DONE',time.monotonic()-start,flush=True)
