"""Append only 67-D proposed closed F3/40 sash to exact independent side aperture."""
import argparse,copy,hashlib,json,sys
from pathlib import Path
import numpy as np
sys.path.insert(0,str(Path(__file__).parents[1]/'east-f2-39'))
from glb_helpers import G,Builder
SHA='50bcc875a45ae8bc86e4a166af060297bc170c35e81b3ed85e1935f1c497251b'
O=np.array([-.8536316269173615,13.940746987951806,-15.81262276094278])
T=np.array([-.4221881655022701,0,-.9065082199902149])
N=np.array([.906508195953141,0,-.422188217113862])
U=np.array([0.,1.,0.]); W,H=2.968,2.080
F,MAJOR,MINOR,SASH=.045,.045,.032,.022
BACK=-.110
front={'frame':-.055,'sash':-.066,'slat':-.072,'glass':-.103,'vent':-.103}
solid={'frame','sash','slat'}
def sha(b):return hashlib.sha256(b).hexdigest()
def point(x,y,d):return O+x*T+y*U+d*N
def local(x):return (x-O)@np.array([T,U,N]).T
def req(c,m):
 if not c:raise ValueError(m)

class Mesh:
 def __init__(self,kind):
  self.kind=kind;self.ps=[];self.ns=[];self.uv=[]
 def quad(self,coords,n):
  ps=np.array([point(*p) for p in coords]);uv=np.array([[0.,0.],[np.linalg.norm(ps[1]-ps[0]),0.],[np.linalg.norm(ps[1]-ps[0]),np.linalg.norm(ps[2]-ps[1])],[0.,np.linalg.norm(ps[2]-ps[1])]])/(.5 if self.kind!='glass' else 1)
  if np.dot(np.cross(ps[1]-ps[0],ps[2]-ps[0]),n)<0:ps=ps[[0,3,2,1]];uv=uv[[0,3,2,1]]
  for ids in ((0,1,2),(0,2,3)):
   self.ps.extend(ps[list(ids)]);self.ns.extend([n]*3);self.uv.extend(uv[list(ids)])
 def attrs(self):
  return {'POSITION':np.asarray(self.ps),'NORMAL':np.asarray(self.ns),'TEXCOORD_0':np.asarray(self.uv),'TEXCOORD_1':np.asarray(self.uv)}

# Partition every square mm once, preserve the visible 2+1+2 grouping from 67-D.
regions=[]
def rect(k,x0,x1,y0,y1):
 req(x1-x0>1e-7 and y1-y0>1e-7,'zero rectangle')
 regions.append((k,x0,x1,y0,y1))
rect('frame',0,F,0,H);rect('frame',W-F,W,0,H)
rect('frame',F,W-F,0,F);rect('frame',F,W-F,H-F,H)
inner=W-2*F
maj=[F+inner*.4,F+inner*.6]
for x in maj:rect('frame',x-MAJOR/2,x+MAJOR/2,F,H-F)
groups=[(F,maj[0]-MAJOR/2,F+inner*.2),(maj[0]+MAJOR/2,maj[1]-MAJOR/2,None),(maj[1]+MAJOR/2,W-F,F+inner*.8)]
# Ratios read from exact cropped 67-D linework: top grille band ~.154m including outer cap;
# horizontal rails approx 0.64m and 1.29m above sill. Profile widths inferred by prior E1.
rails=[(.640,MAJOR),(1.290,MINOR),(1.930,MINOR)]

for l,r,m in groups:
 for y,w in rails:rect('frame',l,r,y-w/2,y+w/2)
 # lower closed sash outline per 2+1+2 group; minor division lies within the sash
 low,high=F,rails[0][0]-rails[0][1]/2
 rect('sash',l,l+SASH,low,high);rect('sash',r-SASH,r,low,high)
 rect('sash',l+SASH,r-SASH,low,low+SASH);rect('sash',l+SASH,r-SASH,high-SASH,high)
 def panes(l,r,lo,hi,mid,kind='frame'):
  if mid is None:rect('glass',l,r,lo,hi)
  else:
   rect(kind,mid-MINOR/2,mid+MINOR/2,lo,hi)
   rect('glass',l,mid-MINOR/2,lo,hi);rect('glass',mid+MINOR/2,r,lo,hi)
 panes(l+SASH,r-SASH,low+SASH,high-SASH,m,'sash')
 panes(l,r,rails[0][0]+rails[0][1]/2,rails[1][0]-rails[1][1]/2,m)
 panes(l,r,rails[1][0]+rails[1][1]/2,rails[2][0]-rails[2][1]/2,m)
 # Actual top grille is drawn in three groups and two slots, not five more glass panes.
 # Closed opaque recessed proxy, no claim of functioning ventilation.
 lo,hi=rails[2][0]+rails[2][1]/2,H-F;mid=(lo+hi)*.5;sl=.018
 rect('vent',l,r,lo,mid-sl/2);rect('slat',l,r,mid-sl/2,mid+sl/2);rect('vent',l,r,mid+sl/2,hi)

req(sum(a[0]=='glass' for a in regions)==15,'pane count')
area=sum((x1-x0)*(y1-y0) for k,x0,x1,y0,y1 in regions)
req(abs(area-W*H)<1e-12,'partition area')
for i,(_,x0,x1,y0,y1) in enumerate(regions):
 for _,a,b,c,d in regions[i+1:]:
  req(min(x1,b)-max(x0,a)<1e-9 or min(y1,d)-max(y0,c)<1e-9,'partition overlap')
# Four node groups by finish and functional part (grille includes slat and recessed backing).
meshes={k:Mesh(k) for k in ['frame','sash','slat','vent','glass']}
eps=1e-7
X=sorted(set(round(v,9) for _,x0,x1,y0,y1 in regions for v in [x0,x1]))
Y=sorted(set(round(v,9) for _,x0,x1,y0,y1 in regions for v in [y0,y1]))
def neighbor(x,y):
 return next((k for k,l,r,b,t in regions if l<x<r and b<y<t),None)
for k,x0,x1,y0,y1 in regions:
 m=meshes[k];d=front[k]
 m.quad([(x0,y0,d),(x1,y0,d),(x1,y1,d),(x0,y1,d)],N)
 if k not in solid:continue
 m.quad([(x0,y0,BACK),(x0,y1,BACK),(x1,y1,BACK),(x1,y0,BACK)],-N)
 # Only exposed sides: no doubled internal faces at frame/sash joins, no side face
 # along sill/jamb/head contact (those exact boundaries belong to side structure).
 for edge,q,starts,ends,breaks in [('left',x0,y0,y1,Y),('right',x1,y0,y1,Y),('bottom',y0,x0,x1,X),('top',y1,x0,x1,X)]:
  if (edge=='left' and q==0) or (edge=='right' and q==W) or (edge=='bottom' and q==0) or (edge=='top' and q==H):continue
  points=[starts,*[x for x in breaks if starts+eps<x<ends-eps],ends]
  for a,b in zip(points,points[1:]):
   mid=(a+b)/2
   x,y={'left':(q-eps,mid),'right':(q+eps,mid),'bottom':(mid,q-eps),'top':(mid,q+eps)}[edge]
   other=neighbor(x,y)
   req(other is not None,'missing partition neighbor')
   lower=front[other] if other in solid else BACK
   if lower>=d-eps:continue
   if edge in ('left','right'):
    m.quad([(q,a,lower),(q,a,d),(q,b,d),(q,b,lower)],-T if edge=='left' else T)
   else:
    m.quad([(a,q,lower),(b,q,lower),(b,q,d),(a,q,d)],-U if edge=='bottom' else U)

def add(b):
 names={'frame':'East reentrant W-F3-40 drawn 2+1+2 replacement frame','sash':'East reentrant W-F3-40 closed lower sash profiles','slat':'East reentrant W-F3-40 top vent grille horizontal slats','vent':'East reentrant W-F3-40 recessed vent backing','glass':'East reentrant W-F3-40 glass bay closed study'}
 for k,m in meshes.items():b.mesh(names[k],m.attrs(),3 if k=='glass' else 2)

def sample(g,nodes):
 # Project the decoded world triangle onto exact aperture axes; only hits within the
 # physical frame depth interval matter. Use samples off regular grid lines.
 p=np.array([(x,y) for x in np.linspace(.001,W-.001,151) for y in np.linspace(.001,H-.001,101)])
 best=np.full(len(p),-np.inf)
 for ni in nodes:
  for pi in range(len(g.d['meshes'][g.d['nodes'][ni]['mesh']]['primitives'])):
   tri=local(g.tri(ni,pi)[0])
   keep=(tri[:,:,0].min(axis=1)<W)&(tri[:,:,0].max(axis=1)>0)&(tri[:,:,1].min(axis=1)<H)&(tri[:,:,1].max(axis=1)>0)&(tri[:,:,2].min(axis=1)<.001)&(tri[:,:,2].max(axis=1)>BACK-.001)
   for tt in tri[keep]:
    e,f=tt[1,:2]-tt[0,:2],tt[2,:2]-tt[0,:2];det=e[0]*f[1]-e[1]*f[0]
    if abs(det)<1e-10:continue
    sel=np.flatnonzero((p[:,0]>=tt[:,0].min()-1e-7)&(p[:,0]<=tt[:,0].max()+1e-7)&(p[:,1]>=tt[:,1].min()-1e-7)&(p[:,1]<=tt[:,1].max()+1e-7))
    if not len(sel):continue
    q=p[sel]-tt[0,:2];a=(q[:,0]*f[1]-q[:,1]*f[0])/det;b=(e[0]*q[:,1]-e[1]*q[:,0])/det
    dep=tt[0,2]+a*(tt[1,2]-tt[0,2])+b*(tt[2,2]-tt[0,2])
    hits=(a>=-1e-7)&(b>=-1e-7)&(a+b<=1+1e-7)&(dep>=BACK-.001)&(dep<=.001)
    best[sel[hits]]=np.maximum(best[sel[hits]],dep[hits])
 return int(np.isfinite(best).sum()),len(p)

def verify(src,out):
 req(out.b.startswith(src.b),'source BIN prefix drift')
 for key in ['materials','images','textures','samplers']:
  req(out.d[key]==src.d[key],key+' drift')
 for key in ['bufferViews','accessors','meshes','nodes']:
  req(out.d[key][:len(src.d[key])]==src.d[key],key+' prefix drift')
 req(out.d['scenes'][0]['nodes'][:len(src.d['scenes'][0]['nodes'])]==src.d['scenes'][0]['nodes'],'scene roots drift')
 req(len(out.d['nodes'])==len(src.d['nodes'])+5,'expected five suffix nodes')
 stats={};seen=set();bounds=[]
 for i in range(len(src.d['nodes']),len(out.d['nodes'])):
  n=out.d['nodes'][i];pr=out.d['meshes'][n['mesh']]['primitives'][0];tt,ids=out.tri(i,0)
  ll=local(tt);bounds.extend(ll.reshape(-1,3));ar=np.linalg.norm(np.cross(tt[:,1]-tt[:,0],tt[:,2]-tt[:,0]),axis=1)/2
  uv=out.acc(pr['attributes']['TEXCOORD_0'])[ids];aa=uv[:,1]-uv[:,0];bb=uv[:,2]-uv[:,0];ua=np.abs(aa[:,0]*bb[:,1]-aa[:,1]*bb[:,0])/2
  normals=out.acc(pr['attributes']['NORMAL'])[ids[:,0]];dot=np.sum(np.cross(tt[:,1]-tt[:,0],tt[:,2]-tt[:,0])*normals,axis=1)
  req(ar.min()>1e-9 and ua.min()>1e-10 and dot.min()>0,'degenerate/UV/normal failure')
  for tri in tt:
   key=tuple(sorted(tuple(np.round(v,6)) for v in tri));req(key not in seen,'duplicate triangle');seen.add(key)
  stats[n['name']]={'triangles':len(tt),'minArea':float(ar.min()),'minUVArea':float(ua.min()),'minNormalDot':float(dot.min())}
 bounds=np.asarray(bounds);req(np.all(bounds.min(0)>=np.array([0,0,BACK])-2e-6) and np.all(bounds.max(0)<=np.array([W,H,-.055])+2e-6),'frame exits structural recess')
 opened,total=sample(src,list(src.mat))
 closed,total2=sample(out,list(range(len(src.d['nodes']),len(out.d['nodes']))))
 req(opened==0 and closed==total==total2,'aperture projection closure failure')
 return {'sourceGeometryExact':True,'sourceBinaryPrefixExact':True,'sourceMaterialsImagesExact':True,'originalNodeCount':len(src.d['nodes']),'addedNodeCount':5,'projectedOpenSourceHits':opened,'projectedClosedSuffixHits':closed,'sampleCount':total,'newTriangles':sum(s['triangles'] for s in stats.values()),'stats':stats,'localBounds':[bounds.min(0).tolist(),bounds.max(0).tolist()]}

def main():
 p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);p.add_argument('--output',type=Path,required=True);p.add_argument('--report',type=Path,required=True);args=p.parse_args()
 req(not args.output.exists() and not args.report.exists(),'refuse overwrite')
 req(sha(args.source.read_bytes())==SHA,'wrong exact source');g=G(args.source)
 req(g.d['materials'][2]['name']=='Rear review E9 frame' and g.d['materials'][3]['name']=='Rear review E9 glass','existing finish mismatch')
 b=Builder(g);add(b);b.finish(args.output);q=G(args.output);result=verify(g,q)
 result.update({'sourceSha256':SHA,'candidateSha256':sha(q.raw),'bytes':len(q.raw),'openingWidth_m':W,'openingHeight_m':H,'frameFront_m':front['frame'],'glassOffset_m':front['glass'],'revealBack_m':BACK,'paneCount':15,'closedSashGroupCount':3,'grilleSlots':6,'frameMajorGroup':'2+1+2','projectedArea_m2':area,'drawing67D':'d10d44030a1506b756e6f5ef55fc4e42cdd0be22c3a6939cb471eb9481073198','schedulePD_D':'8469484e24b9f203dfe8a4c73e75c8786401042816ccbbfe30b1edecc6f79b3e','phase':'proposed closed design only; exact installation, profile depths and vent function unverified'})
 args.report.write_text(json.dumps(result,indent=2),encoding='utf8');print(json.dumps(result,indent=2))
if __name__=='__main__':main()
