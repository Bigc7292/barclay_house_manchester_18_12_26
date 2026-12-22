import sys,json,hashlib,copy
from pathlib import Path
import numpy as np
D=Path(__file__).resolve().parent; sys.path.insert(0,str(D.parent/'REVIEW_EXTERNAL_FIRST_2026-12-22/sidereturns'))
from east_return_patch import Builder
from side_inspection import G
E=D.parent/'REVIEW_EXTERNAL_FIRST_2026-12-22'; P=E/'review/public'
src=Path.home()/'bh-geo-int/public/review-geometry-v2/upper-registration-e1-f2-f3.glb'
SHA='0ac52ded56f09b2e04076874a96891959d9fd6bb39541bcd262197f8d73a92e3'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
locks=json.loads((E/'east-reentrant-e1-2026-12-22/protected-hashes.json').read_text(encoding='utf-8-sig'))
def guard():
 assert sha(src)==SHA
 for r in locks:assert sha(P/r['path'])==r['expected']
guard();g=G(src)
nidx=49;mi=49;pi=0
node=g.d['nodes'][nidx]; pr=g.d['meshes'][mi]['primitives'][pi]
assert 'North wing short return substrate (F3 pair review)'==node['name']
tri,idx=g.tri(nidx,pi)
cutord=[2,3,8,9]; kept=[i for i in range(14) if i not in cutord]
assert len(tri)==14 and idx[cutord].tolist()==[[6,7,8],[9,10,11],[24,25,26],[27,28,29]]
a=tri[0,0];b=tri[12,1]; y0=float(a[1]);y1=float(tri[0,2,1])
u=(b-a)/np.linalg.norm(b-a);L=float(np.linalg.norm(b-a)); normal=g.acc(pr['attributes']['NORMAL'])[idx[0,0]].astype(float)
normal/=np.linalg.norm(normal);assert abs(normal@u)<1e-6
width=1.065;height=1.750
head=12.978-((496.-470.)/(584.-470.))*(12.978-9.688);bot=head-height
topBands=[float(tri[i,2,1]) for i in [2,8]]
assert y0<9.688<bot<head<12.978<min(topBands)<y1
strips=[((tri[i,0]-a)@u,(tri[i,1]-a)@u) for i in [2,8]]
centers=[('W-F2-34',float(np.mean(strips[0]))),('W-F2-35',float(np.mean(strips[1])))]
assert max(abs((k[1]-k[0])-width) for k in strips)<5e-6
assert sum('Rear E' in node['name'] and ' glass bay ' in node['name'] for node in g.d['nodes'])==24
# Inferred editable depths (metres), close to observed silhouette; no installation claim.
depth=.110;frameFace=.045;bar=.032;frameOuter=-.055;glassPlane=-.103
sillProject=.070;sillExtend=.055;sillHeight=.070
def pos(s,y,o=0):return a+u*s+np.array([0,y-y0,0])+normal*o
# Original source planar attributes fitted from its exact four corners.
srows=[]
for i in cutord:
 for j in range(3):
  q=tri[i,j];srows.append([(q-a)@u,q[1],1.])
X=np.array(srows)
uvfit={}
for k in ['TEXCOORD_0','TEXCOORD_1']:
 z=g.acc(pr['attributes'][k])[idx[cutord].ravel()];f=np.linalg.lstsq(X,z,rcond=None)[0];assert np.max(abs(X@f-z))<1e-6;uvfit[k]=f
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
wall=Mesh('North wing short return F2 pair exact-plane patch',pr['material'])
groups=[wall]
for k,(tag,center) in enumerate(centers):
 l,r=strips[k]; assert 0<l<r<L
 for h0,h1 in [(y0,bot),(head,topBands[k])]:
  wall.quad([pos(l,h0),pos(r,h0),pos(r,h1),pos(l,h1)],expected=normal,original=True)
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
def add(b,clone):
 mats={}
 for m in groups:
  if clone and m.material not in mats:mats[m.material]=b.copy_material(g,m.material)
  b.mesh(m.name,m.attrs(),mats[m.material] if clone else m.material)

der=D/'upper-registration-v2-F2-canal-pair-study.glb'; bld=Builder(g)
p=bld.d['meshes'][mi]['primitives'][0];p['indices']=bld.acc(idx[kept].ravel(),'SCALAR',34963,5125)
add(bld,False); bld.finish(der)
rglb=G(der);assert rglb.b.startswith(g.b) and len(rglb.d['meshes'])==len(g.d['meshes'])+9
assert rglb.d['accessors'][:len(g.d['accessors'])]==g.d['accessors']
assert rglb.d['materials']==g.d['materials'] and rglb.d['nodes'][:len(g.d['nodes'])]==g.d['nodes']
for k in range(len(g.d['meshes'])):
 if k!=mi:assert rglb.d['meshes'][k]==g.d['meshes'][k]
assert np.array_equal(rglb.tri(nidx,pi)[0],tri[kept])
q=rglb;stats={};seen=set();groupsCount=[]
for i in range(len(g.d['nodes']),len(q.d['nodes'])):
 nn=q.d['nodes'][i]
 t,ids=q.tri(i,0);cr=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);ar=np.linalg.norm(cr,axis=1)/2
 p=q.d['meshes'][nn['mesh']]['primitives'][0]; uv=q.acc(p['attributes']['TEXCOORD_0'])[ids]; uv1=uv[:,1]-uv[:,0];uv2=uv[:,2]-uv[:,0]; uva=np.abs(uv1[:,0]*uv2[:,1]-uv1[:,1]*uv2[:,0])/2
 ns=q.acc(p['attributes']['NORMAL'])[ids[:,0]];assert ar.min()>1e-9 and uva.min()>1e-9 and np.min(np.sum(cr*ns,axis=1))>0
 for tt in t:
  key=tuple(sorted(tuple(np.round(v,6))for v in tt)); assert key not in seen;seen.add(key)
 if 'glass' in nn['name']:assert len(t)==12;groupsCount.append(nn['name'])
 stats[nn['name']]={'triangles':len(t),'minArea_m2':float(ar.min()),'minUV0Area':float(uva.min())}
assert len(groupsCount)==2
t=q.tri(len(g.d['nodes']),0)[0];newArea=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1).sum()/2; expected=sum((bb-aa)*(topBands[i]-y0-height) for i,(aa,bb) in enumerate(strips))
assert abs(newArea-expected)<.0001
for (aa,bb),top in zip(strips,topBands):
 for ss in (aa,bb):
  for yy in (y0,top):
   assert np.min(np.linalg.norm(t.reshape(-1,3)-pos(ss,yy),axis=1))<1e-5
# Raster-grade exact-plane closure: test partition at vertices and at thousands of interior samples.
def local(p):return np.stack([(p-a)@u,p[...,1]],axis=-1)
t2=local(np.concatenate([t,tri[kept]],axis=0));hits=0;voids=0
for s in np.linspace(.002,L-.002,107):
 for y in np.linspace(y0+.014,y1-.014,151):
  pt=np.array([s,y]);count=0
  for aa,bb,cc in t2:
   e=bb-aa;f=cc-aa;g0=pt-aa
   UV=np.linalg.solve(np.c_[e,f],g0)
   count+=bool(min(UV)>=-1e-7 and sum(UV)<=1+1e-7)
  cut=any(abs(s-c)<width/2 and (bot<y<head or topBands[i]<y<topBands[i]+1.750001) for i,(_,c) in enumerate(centers))
  assert bool(count)==(not cut)
  if cut:voids+=1
  else:hits+=1
mask={'asset':src.name,'sourceSha256':SHA,'mesh':mi,'primitive':0,'expectedTriangles':14,'triangles':cutord,'retainedOrdinals':kept,'originalTriangleTriples':idx[cutord].tolist()}
report={'gate':'isolated geometry only; no current as-built depth/material/installed sash claim, no browser/native release','mask':mask,'drawingStructuralWidth_m':width,'drawingStructuralHeight_m':height,'wallEndpointsXZ':[a[[0,2]].tolist(),b[[0,2]].tolist()],'wallLength_m':L,'selected':[{'id':x,'fractionFromWingNorth':c/L,'assetCenterXZ':pos(c,bot)[[0,2]].tolist()} for x,c in centers],'floorSillHeadApprox_m':[bot,head],'inferredRevealSillProjection_m':[depth,sillProject],'triangleCount':sum(x['triangles']for x in stats.values()),'stats':stats,'wallAreaResidual_m2':float(newArea-expected),'wallSamples':hits,'openingSamples':voids,'assets':{f.name:{'sha256':sha(f),'bytes':f.stat().st_size}for f in [der]},'sourceBinaryPrefixExact':True,'otherMeshesExact':True,'originalMaterialsAccessorsExact':True}
report['retainedF3AndPrincipal24Exact']=True;report['protectedHashes']=locks;report['decodedWallResult']='two F2 and two existing F3 cutouts; disjoint neighboring F2/39 and F3/37 remain intact';guard();(D/'geometry-report.json').write_text(json.dumps(report,indent=2)); print(json.dumps(report,indent=2))
