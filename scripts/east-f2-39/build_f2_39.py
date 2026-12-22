"""One reversible W/F2/39 photo-informed/drawing-backed isolated candidate.
Does not modify source, runtime repo, Cline, Maps, or any protected asset.
"""
import sys,json,hashlib,copy
from pathlib import Path
import numpy as np
S=Path(__file__).resolve().parent
P=S.parent.parent/'public'
D=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else S/'generated'
D.mkdir(parents=True,exist_ok=True)
from glb_helpers import Builder,G
src=P/'review-external-first/upper-registration-e1-review.glb'
SHA='054b5de6f78b469cb9f4d0312a857a050aa60bad0be76ac3b1765e9338f09b28'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
locks=json.loads((S/'protected-hashes.json').read_text(encoding='utf-8-sig'))
def guard():
 assert sha(src)==SHA
 for r in locks:assert sha(P/r['path'])==r['expected']
guard();g=G(src)
nidx=39;mi=39;pi=0
node=g.d['nodes'][nidx]; pr=g.d['meshes'][mi]['primitives'][pi]
assert 'W-F3-37 cutout replacement substrate' in node['name']
tri,idx=g.tri(nidx,pi)
assert len(tri)==8 and idx[2:4].tolist()==[[6,7,8],[9,10,11]]
a=tri[2,0];b=tri[2,1]; y0=float(a[1]);y1=float(tri[2,2,1])
u=(b-a)/np.linalg.norm(b-a);L=float(np.linalg.norm(b-a)); normal=g.acc(pr['attributes']['NORMAL'])[idx[2,0]].astype(float)
normal/=np.linalg.norm(normal);assert abs(normal@u)<1e-6
# Plan 301-A crop midpoint W/F2/39=(176,302), notch=(443,735), bevel=(49,91).
# Existing source strip starts at E1 right opening edge 5.767496m from original notch.
# Independent 67-D elevation center x1556, notch x1007, bevel x1818 => 10.866m;
# plan center10.816424m within 50mm; use plan, preserve measured PD width/height.
center=10.81642367958426-5.767496
width=3.110;height=2.040
l=center-width/2;r=center+width/2
floorTop=12.978; floorBot=9.688;head=floorTop-(597-582)/(747-582)*(floorTop-floorBot)
bot=head-height
assert 0<l<r<L and y0<bot<head<y1 and bot>floorBot and head<floorTop
assert l-.055>3.4 and L-r-.055>3.5
# Inferred editable depths (metres), close to observed silhouette; no installation claim.
depth=.110;frameFace=.045;bar=.032;frameOuter=-.055;glassPlane=-.103
sillProject=.070;sillExtend=.055;sillHeight=.070
def pos(s,y,o=0):return a+u*s+np.array([0,y-y0,0])+normal*o
# Original source planar attributes fitted from its exact four corners.
srows=[]
for i in [2,3]:
 for j in range(3):
  q=tri[i,j];srows.append([(q-a)@u,q[1],1.])
X=np.array(srows)
uvfit={}
for k in ['TEXCOORD_0','TEXCOORD_1']:
 z=g.acc(pr['attributes'][k])[idx[2:4].ravel()];f=np.linalg.lstsq(X,z,rcond=None)[0];assert np.max(abs(X@f-z))<1e-6;uvfit[k]=f
class Mesh:
 def __init__(self,name,material,scale=3):
  self.name=name;self.material=material;self.scale=scale;self.p=[];self.n=[];self.uv=[];self.uv1=[]
 def quad(self,ps,uv=None,expected=None,original=False):
  ps=np.asarray(ps,float); n=np.cross(ps[1]-ps[0],ps[2]-ps[0]);n/=np.linalg.norm(n)
  if expected is not None and n@expected<0:ps=ps[[0,3,2,1]];n=-n
  if original:
   xx=np.c_[(ps-a)@u,ps[:,1],np.ones(4)];uv=xx@uvfit['TEXCOORD_0'];uv1=xx@uvfit['TEXCOORD_1']
  elif uv is None:
   uv=np.array([[0,0],[np.linalg.norm(ps[1]-ps[0])/self.scale,0],[np.linalg.norm(ps[1]-ps[0])/self.scale,np.linalg.norm(ps[2]-ps[1])/self.scale],[0,np.linalg.norm(ps[3]-ps[0])/self.scale]])
   uv1=uv
  else:uv=np.asarray(uv,float);uv1=uv
  for inds in [[0,1,2],[0,2,3]]:
   self.p.extend(ps[inds]);self.n.extend([n]*3);self.uv.extend(uv[inds]);self.uv1.extend(uv1[inds])
 def attrs(self):return {'POSITION':np.array(self.p),'NORMAL':np.array(self.n),'TEXCOORD_0':np.array(self.uv),'TEXCOORD_1':np.array(self.uv1)}
def box(m,x0,x1,h0,h1,o0,o1,omit=()):
 # each quad normal outward (here o is exterior positive); no internal overlap of bars
 for k,coords,n in [
 ('front',[(x0,h0,o1),(x1,h0,o1),(x1,h1,o1),(x0,h1,o1)],normal),
 ('back',[(x0,h0,o0),(x1,h0,o0),(x1,h1,o0),(x0,h1,o0)],-normal),
 ('left',[(x0,h0,o0),(x0,h0,o1),(x0,h1,o1),(x0,h1,o0)],-u),
 ('right',[(x1,h0,o0),(x1,h0,o1),(x1,h1,o1),(x1,h1,o0)],u),
 ('top',[(x0,h1,o0),(x1,h1,o0),(x1,h1,o1),(x0,h1,o1)],np.array([0,1,0])),
 ('bottom',[(x0,h0,o0),(x1,h0,o0),(x1,h0,o1),(x0,h0,o1)],np.array([0,-1,0]))]:
  if k not in omit:m.quad([pos(*q)for q in coords],expected=n)
wall=Mesh('East reentrant W-F2-39 cutout replacement substrate',9)
# four disjoint rectangular wall strips; exact exterior plane, no new area
for x,z,h0,h1 in [(0,l,y0,y1),(r,L,y0,y1),(l,r,y0,bot),(l,r,head,y1)]:
 wall.quad([pos(x,h0),pos(z,h0),pos(z,h1),pos(x,h1)],expected=normal,original=True)
reveal=Mesh('East reentrant W-F2-39 inferred reveal',9)
for s,n in [(l,u),(r,-u)]:
 reveal.quad([pos(s,bot,0),pos(s,bot,-depth),pos(s,head,-depth),pos(s,head,0)],expected=n)
reveal.quad([pos(l,head,0),pos(r,head,0),pos(r,head,-depth),pos(l,head,-depth)],expected=np.array([0,-1,0]))
# sill caps bottom reveal, one real opening; inferred 70mm projection
sill=Mesh('East reentrant W-F2-39 projecting sill',11)
box(sill,l-sillExtend,r+sillExtend,bot-sillHeight,bot,-depth,sillProject)
frame=Mesh('East reentrant W-F2-39 5x3 drawn replacement frame',2,.5)
# vertical jambs full height (ends exposed); top/bottom between jambs, omit flush join faces
box(frame,l,l+frameFace,bot,head,-depth,frameOuter,omit=('left','top','bottom'))
box(frame,r-frameFace,r,bot,head,-depth,frameOuter,omit=('right','top','bottom'))
for h0,h1 in [(bot,bot+frameFace),(head-frameFace,head)]:
 box(frame,l+frameFace,r-frameFace,h0,h1,-depth,frameOuter,omit=('left','right','bottom' if h0==bot else 'top'))
xl=l+frameFace; xr=r-frameFace; yl=bot+frameFace; yh=head-frameFace
xb=np.linspace(xl,xr,6);yb=np.linspace(yl,yh,4)
# vertical bars uninterrupted; internal horizontal bars segmented precisely between verticals
for x in xb[1:-1]:
 box(frame,x-bar/2,x+bar/2,yl,yh,-depth,frameOuter,omit=('top','bottom'))
for y in yb[1:-1]:
 for i in range(5):
  x0=xb[i]+(bar/2 if i else 0);x1=xb[i+1]-(bar/2 if i<4 else 0)
  box(frame,x0,x1,y-bar/2,y+bar/2,-depth,frameOuter,omit=('left','right'))
glass=Mesh('East reentrant W-F2-39 glass bay closed study',3)
for i in range(5):
 for j in range(3):
  x0=xb[i]+(bar/2 if i else 0);x1=xb[i+1]-(bar/2 if i<4 else 0)
  h0=yb[j]+(bar/2 if j else 0);h1=yb[j+1]-(bar/2 if j<2 else 0)
  glass.quad([pos(x0,h0,glassPlane),pos(x1,h0,glassPlane),pos(x1,h1,glassPlane),pos(x0,h1,glassPlane)],expected=normal)
groups=[wall,reveal,sill,frame,glass]
def add(b,clone):
 mats={}
 for m in groups:
  if clone and m.material not in mats:mats[m.material]=b.copy_material(g,m.material)
  b.mesh(m.name,m.attrs(),mats[m.material] if clone else m.material)
out=D/'east-reentrant-W-F2-39-overlay.glb'; bld=Builder();add(bld,True);bld.finish(out)
# immutable derivative optional for loader lacking masks on additions:
der=D/'upper-registration-e1-f2-39-review.glb'; bld=Builder(g)
p=bld.d['meshes'][mi]['primitives'][0];p['indices']=bld.acc(idx[[0,1,4,5,6,7]].ravel(),'SCALAR',34963,5125)
add(bld,False); bld.finish(der)
rglb=G(der);assert rglb.b.startswith(g.b)
assert rglb.d['accessors'][:len(g.d['accessors'])]==g.d['accessors']
assert rglb.d['materials']==g.d['materials'] and rglb.d['nodes'][:len(g.d['nodes'])]==g.d['nodes']
for k in range(len(g.d['meshes'])):
 if k!=mi:assert rglb.d['meshes'][k]==g.d['meshes'][k]
assert np.array_equal(rglb.tri(nidx,pi)[0],tri[[0,1,4,5,6,7]])
# decoded checks
stats={};q=G(out); seen=set()
for i,n in enumerate(q.d['nodes']):
 t,ids=q.tri(i,0);cross=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);ar=np.linalg.norm(cross,axis=1)/2
 p=q.d['meshes'][n['mesh']]['primitives'][0];ns=q.acc(p['attributes']['NORMAL'])[ids[:,0]]; UV=q.acc(p['attributes']['TEXCOORD_0'])[ids]
 uv1=UV[:,1]-UV[:,0];uv2=UV[:,2]-UV[:,0];uva=np.abs(uv1[:,0]*uv2[:,1]-uv1[:,1]*uv2[:,0])/2
 assert ar.min()>1e-9 and uva.min()>1e-10 and np.min(np.sum(cross*ns,axis=1))>0
 for tt in t:
  key=tuple(sorted(tuple(np.round(v,6))for v in tt));assert key not in seen;seen.add(key)
 stats[n['name']]={'triangles':len(t),'minTriangleArea':float(ar.min()),'minUV0Area':float(uva.min())}
old_area=L*(y1-y0); t=q.tri(0,0)[0];newarea=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1).sum()/2
assert abs(old_area-width*height-newarea)<.0001
for v in [a,b]:
 for y in [y0,y1]:
  point=v.copy();point[1]=y
  assert np.min(np.linalg.norm(t.reshape(-1,3)-point,axis=1))<.001
guard()
mask={'version':1,'targetAsset':'upper-registration-e1-review.glb','sourceSha256':SHA,'mesh':mi,'primitive':pi,'expectedTriangles':8,'triangles':[2,3],'originalTriangleTriples':idx[2:4].tolist()}
(D/'east-reentrant-W-F2-39-mask.json').write_text(json.dumps(mask,indent=2))
report={'sourceSha256':SHA,'prototype':'W/F2/39 only; W/F3/37 retained','evidence':'2018 Schedule PD Rev D page4 measured; 301-A plan aperture midpoint and 67-D elevation center corroboration (~50mm discrepancy); 67-D proposed 5x3 grille; E08-C existing; 2026 05-A existing; historic APM0309.20 p8 Pic5 verifies historic broad group, current photo occluded','historicalWidth_m':width,'historicalHeight_m':height,'inferredDimensions':{'centerFractionOfStrip':center/L,'centerFromNotch_m':10.81642367958426,'centerFromStripStart_m':center,'elevationCenterFromNotch_m':16.05275*(1556-1007)/(1818-1007),'leftSillEndMarginOnStrip_m':l-.055,'rightSillEndMarginOnStrip_m':L-r-.055,'headY':head,'sillY':bot,'revealDepth_m':depth,'sillProjection_m':sillProject,'frameFace_m':frameFace,'mullionWidth_m':bar},'sourceStripStartXZ':a[[0,2]].tolist(),'bevelXZ':b[[0,2]].tolist(),'centerXZ':pos(center,bot)[[0,2]].tolist(),'oldArea_m2':old_area,'newArea_m2':float(newarea),'cutoutArea_m2':width*height,'areaResidual_m2':float(old_area-width*height-newarea),'mask':mask,'newTriangleCount':sum(v['triangles']for v in stats.values()),'meshStats':stats,'sourceBinaryPrefixExact':True,'sourceMaterialsAccessorsExact':True,'sourceNodeDescriptorsExact':True,'retained6TrianglesExact':True,'assetHashes':{f.name:{'sha256':sha(f),'bytes':f.stat().st_size}for f in [out,der]},'status':'isolated historic-photo-informed/drawing-backed only; current installed finish/grid/reveal/sill depths inferred; no replication or release'}
(D/'east-reentrant-W-F2-39-audit.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))

