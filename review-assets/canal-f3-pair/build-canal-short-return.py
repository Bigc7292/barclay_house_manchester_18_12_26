import sys,json,hashlib,copy
from pathlib import Path
import numpy as np
D=Path(__file__).resolve().parent; sys.path.insert(0,str(D.parent/'REVIEW_EXTERNAL_FIRST_2026-12-22/sidereturns'))
from east_return_patch import Builder
from side_inspection import G
E=D.parent/'REVIEW_EXTERNAL_FIRST_2026-12-22'; P=E/'review/public'
src=P/'review-external-first/upper-registration-e1-review.glb'
SHA='054b5de6f78b469cb9f4d0312a857a050aa60bad0be76ac3b1765e9338f09b28'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
locks=json.loads((E/'east-reentrant-e1-2026-12-22/protected-hashes.json').read_text(encoding='utf-8-sig'))
def guard():
 assert sha(src)==SHA
 for r in locks:assert sha(P/r['path'])==r['expected']
guard();g=G(src)
nidx=38;mi=38;pi=0
node=g.d['nodes'][nidx]; pr=g.d['meshes'][mi]['primitives'][pi]
assert 'blank massing' in node['name']
tri,idx=g.tri(nidx,pi)
assert len(tri)==6 and idx[2:4].tolist()==[[6,7,8],[9,10,11]]
a=tri[2,0];b=tri[2,1]; y0=float(a[1]);y1=float(tri[2,2,1])
u=(b-a)/np.linalg.norm(b-a);L=float(np.linalg.norm(b-a)); normal=g.acc(pr['attributes']['NORMAL'])[idx[2,0]].astype(float)
normal/=np.linalg.norm(normal);assert abs(normal@u)<1e-6
# 301-A drawing fractions back-calibrated to existing accepted review skin.
# W/F3/34 outer wing, /35 inner notch. Build in source order WINGN->NOTCH;
# dimensions exact historical schedule, registration/depth not surveyed.
centers=[('W-F3-34',L*.15),('W-F3-35',L*.76)]
width=1.065;height=1.750
head=16.301-((379.-356.)/(470.-356.))*(16.301-12.978);bot=head-height
assert y0<12.978<bot<head<16.301<y1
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
wall=Mesh('North wing short return substrate (F3 pair review)',pr['material'])
groups=[wall]; previous=0
for tag,center in centers:
 l=center-width/2;r=center+width/2
 assert previous<l<r<L
 for x,z,h0,h1 in [(previous,l,y0,y1),(l,r,y0,bot),(l,r,head,y1)]:
  wall.quad([pos(x,h0),pos(z,h0),pos(z,h1),pos(x,h1)],expected=normal,original=True)
 previous=r
 reveal=Mesh(f'North wing short return {tag} inferred reveal',9)
 for s,n in [(l,u),(r,-u)]:
  reveal.quad([pos(s,bot,0),pos(s,bot,-depth),pos(s,head,-depth),pos(s,head,0)],expected=n)
 reveal.quad([pos(l,head,0),pos(r,head,0),pos(r,head,-depth),pos(l,head,-depth)],expected=np.array([0,-1,0]))
 # sill caps bottom reveal, one real opening; inferred 70mm projection
 sill=Mesh(f'North wing short return {tag} projecting sill',11)
 box(sill,l-sillExtend,r+sillExtend,bot-sillHeight,bot,-depth,sillProject)
 frame=Mesh(f'North wing short return {tag} 2x3 drawn replacement frame',2,.5)
 # vertical jambs full height (ends exposed); top/bottom between jambs, omit flush join faces
 box(frame,l,l+frameFace,bot,head,-depth,frameOuter,omit=('left','top','bottom'))
 box(frame,r-frameFace,r,bot,head,-depth,frameOuter,omit=('right','top','bottom'))
 for h0,h1 in [(bot,bot+frameFace),(head-frameFace,head)]:
  box(frame,l+frameFace,r-frameFace,h0,h1,-depth,frameOuter,omit=('left','right','bottom' if h0==bot else 'top'))
 xl=l+frameFace; xr=r-frameFace; yl=bot+frameFace; yh=head-frameFace
 xb=np.linspace(xl,xr,3);yb=np.linspace(yl,yh,4)
 # vertical bars uninterrupted; internal horizontal bars segmented precisely between verticals
 for x in xb[1:-1]:
  box(frame,x-bar/2,x+bar/2,yl,yh,-depth,frameOuter,omit=('top','bottom'))
 for y in yb[1:-1]:
  for i in range(2):
   x0=xb[i]+(bar/2 if i else 0);x1=xb[i+1]-(bar/2 if i<1 else 0)
   box(frame,x0,x1,y-bar/2,y+bar/2,-depth,frameOuter,omit=('left','right'))
 glass=Mesh(f'North wing short return {tag} glass bay closed study',3)
 for i in range(2):
  for j in range(3):
   x0=xb[i]+(bar/2 if i else 0);x1=xb[i+1]-(bar/2 if i<1 else 0)
   h0=yb[j]+(bar/2 if j else 0);h1=yb[j+1]-(bar/2 if j<2 else 0)
   glass.quad([pos(x0,h0,glassPlane),pos(x1,h0,glassPlane),pos(x1,h1,glassPlane),pos(x0,h1,glassPlane)],expected=normal)
 groups.extend([reveal,sill,frame,glass])
wall.quad([pos(previous,y0),pos(L,y0),pos(L,y1),pos(previous,y1)],expected=normal,original=True)
def add(b,clone):
 mats={}
 for m in groups:
  if clone and m.material not in mats:mats[m.material]=b.copy_material(g,m.material)
  b.mesh(m.name,m.attrs(),mats[m.material] if clone else m.material)

out=D/'canal-F3-short-return-pair-overlay.glb'; bld=Builder();add(bld,True);bld.finish(out)
der=D/'upper-registration-e1-F3-canal-pair-study.glb'; bld=Builder(g)
p=bld.d['meshes'][mi]['primitives'][0];p['indices']=bld.acc(idx[[0,1,4,5]].ravel(),'SCALAR',34963,5125)
add(bld,False); bld.finish(der)
rglb=G(der);assert rglb.b.startswith(g.b) and len(rglb.d['meshes'])==len(g.d['meshes'])+9
assert rglb.d['accessors'][:len(g.d['accessors'])]==g.d['accessors']
assert rglb.d['materials']==g.d['materials'] and rglb.d['nodes'][:len(g.d['nodes'])]==g.d['nodes']
for k in range(len(g.d['meshes'])):
 if k!=mi:assert rglb.d['meshes'][k]==g.d['meshes'][k]
assert np.array_equal(rglb.tri(nidx,pi)[0],tri[[0,1,4,5]])
q=G(out);stats={};seen=set();groupsCount=[]
for i,nn in enumerate(q.d['nodes']):
 t,ids=q.tri(i,0);cr=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);ar=np.linalg.norm(cr,axis=1)/2
 p=q.d['meshes'][nn['mesh']]['primitives'][0]; uv=q.acc(p['attributes']['TEXCOORD_0'])[ids]; uv1=uv[:,1]-uv[:,0];uv2=uv[:,2]-uv[:,0]; uva=np.abs(uv1[:,0]*uv2[:,1]-uv1[:,1]*uv2[:,0])/2
 ns=q.acc(p['attributes']['NORMAL'])[ids[:,0]];assert ar.min()>1e-9 and uva.min()>1e-9 and np.min(np.sum(cr*ns,axis=1))>0
 for tt in t:
  key=tuple(sorted(tuple(np.round(v,6))for v in tt)); assert key not in seen;seen.add(key)
 if 'glass' in nn['name']:assert len(t)==12;groupsCount.append(nn['name'])
 stats[nn['name']]={'triangles':len(t),'minArea_m2':float(ar.min()),'minUV0Area':float(uva.min())}
assert len(groupsCount)==2
t=q.tri(0,0)[0];newArea=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1).sum()/2; expected=L*(y1-y0)-2*width*height
assert abs(newArea-expected)<.0001
for end in (a,b):
 for y in (y0,y1):
  point=end.copy();point[1]=y;assert np.min(np.linalg.norm(t.reshape(-1,3)-point,axis=1))<.00001
# Raster-grade exact-plane closure: test partition at vertices and at thousands of interior samples.
def local(p):return np.stack([(p-a)@u,p[...,1]],axis=-1)
t2=local(t);hits=0;voids=0
for s in np.linspace(.002,L-.002,107):
 for y in np.linspace(y0+.014,y1-.014,151):
  pt=np.array([s,y]);count=0
  for aa,bb,cc in t2:
   e=bb-aa;f=cc-aa;g0=pt-aa
   UV=np.linalg.solve(np.c_[e,f],g0)
   count+=bool(min(UV)>=-1e-7 and sum(UV)<=1+1e-7)
  cut=any(abs(s-c)<width/2 and bot<y<head for _,c in centers)
  assert bool(count)==(not cut)
  if cut:voids+=1
  else:hits+=1
mask={'asset':src.name,'sourceSha256':SHA,'mesh':38,'primitive':0,'expectedTriangles':6,'triangles':[2,3],'retainedOrdinals':[0,1,4,5],'originalTriangleTriples':idx[2:4].tolist()}
report={'gate':'isolated geometry only; no current as-built depth/material/installed sash claim, no browser/native release','mask':mask,'drawingStructuralWidth_m':width,'drawingStructuralHeight_m':height,'wallEndpointsXZ':[a[[0,2]].tolist(),b[[0,2]].tolist()],'wallLength_m':L,'selected':[{'id':x,'fractionFromWingNorth':c/L,'assetCenterXZ':pos(c,bot)[[0,2]].tolist()} for x,c in centers],'floorSillHeadApprox_m':[bot,head],'inferredRevealSillProjection_m':[depth,sillProject],'triangleCount':sum(x['triangles']for x in stats.values()),'stats':stats,'wallAreaResidual_m2':float(newArea-expected),'wallSamples':hits,'openingSamples':voids,'assets':{f.name:{'sha256':sha(f),'bytes':f.stat().st_size}for f in [out,der]},'sourceBinaryPrefixExact':True,'otherMeshesExact':True,'originalMaterialsAccessorsExact':True}
guard();(D/'geometry-report.json').write_text(json.dumps(report,indent=2)); print(json.dumps(report,indent=2))

