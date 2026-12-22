import sys,json,hashlib
from pathlib import Path
import numpy as np
S=Path(__file__).resolve().parent
D=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else S/'generated'
sys.path.insert(0,str(S.parent/'east-f2-39'))
from glb_helpers import G
g=G(D/'east-reentrant-W-F3-40-overlay.glb'); src=G(S.parent.parent/'public/review-geometry-v2/upper-registration-e1-f2-f3.glb')
old,idx=src.tri(44,0); a=old[2,0];b=old[2,1]; L=np.linalg.norm(b-a);u=(b-a)/L
N=np.cross(old[2,1]-old[2,0],old[2,2]-old[2,0]);N/=np.linalg.norm(N)
T=[];names=[]
for i,n in enumerate(g.d['nodes']):
 t,_=g.tri(i,0);T.extend(t);names.extend([n['name']]*len(t))
T=np.array(T); q=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);nn=q/np.linalg.norm(q,axis=1)[:,None]
low=T.min(axis=1);high=T.max(axis=1)
def cr(x,y):return x[...,0]*y[...,1]-x[...,1]*y[...,0]
def area(p):return abs(sum(cr(p[i],p[(i+1)%len(p)])for i in range(len(p))))/2 if len(p)>2 else 0.
def clip(poly,x,y,orient):
 out=[]
 for p,q in zip(poly,np.roll(poly,-1,axis=0)):
  f=orient*cr(y-x,p-x);h=orient*cr(y-x,q-x)
  if f>=-1e-10:out.append(p)
  if (f>=0)!=(h>=0):out.append(p+(q-p)*f/(f-h))
 return np.array(out)
overlap=[];checks=0
for i in range(len(T)):
 for j in range(i+1,len(T)):
  if np.any(low[i]>high[j]+1e-6) or np.any(low[j]>high[i]+1e-6):continue
  if abs(nn[i]@nn[j])<.999999 or np.max(abs((T[j]-T[i,0])@nn[i]))>1e-6:continue
  axis=np.argmax(abs(nn[i])); A=np.delete(T[i],axis,axis=1);B=np.delete(T[j],axis,axis=1)
  orient=np.sign(cr(A[1]-A[0],A[2]-A[0]));p=B;checks+=1
  for x,y in zip(A,np.roll(A,-1,axis=0)):
   p=clip(p,x,y,orient)
   if len(p)<3:break
  ar=area(p)
  if ar>1e-8:overlap.append([i,j,names[i],names[j],float(ar)])
def cover(s,tri):
 a=tri[:,0];b=tri[:,1];c=tri[:,2];ori=np.sign(cr(b-a,c-a))
 d=[]
 for x,y in [(a,b),(b,c),(c,a)]:
  e=y-x;d.append(ori*cr(e,s-x)/np.maximum(np.linalg.norm(e,axis=1),1e-12))
 return np.any(np.min(d,axis=0)>=-.001)
local=np.stack([(T-a)@u,T[:,:,1]],axis=-1)
wall=local[:8]
# edge and horizontal closure 4x101, full exact perimeter of replaced face
seam=[(s,old[2,0,1])for s in np.linspace(0,L,101)]+[(s,old[2,2,1])for s in np.linspace(0,L,101)]+[(0,y)for y in np.linspace(old[2,0,1],old[2,2,1],101)]+[(L,y)for y in np.linspace(old[2,0,1],old[2,2,1],101)]
hit=sum(bool(cover(s,wall))for s in np.array(seam))
r=json.loads((D/'east-reentrant-W-F3-40-audit.json').read_text());c=r['inferredDimensions'];l=c['centerFromStripStart_m']-1.484;rr=l+2.968;bot=c['sillY'];head=c['headY']
# Opening deliberately vacant; interior must have no residual projected wall,
# reveal or sill faces (except exact aperture boundary).
ap=[(s,y)for s in np.linspace(l+.005,rr-.005,151)for y in np.linspace(bot+.005,head-.005,101)]
projected=local[np.abs(cr(local[:,1]-local[:,0],local[:,2]-local[:,0]))>1e-8]
wallhits=sum(bool(cover(p,projected))for p in np.array(ap))
# Verify exact old source geometry retained for every active mesh outside the one mask.
f=D/'upper-registration-e1-f2-f3-F3-40-open-structure-review.glb'; merged=G(f)
assert merged.b.startswith(src.b)
assert merged.d['accessors'][:len(src.d['accessors'])]==src.d['accessors']
assert merged.d['materials']==src.d['materials'] and merged.d['nodes'][:len(src.d['nodes'])]==src.d['nodes']
retainedPrimitives=0
for i,node in enumerate(src.d['nodes']):
 if 'mesh' not in node: continue
 for k,p in enumerate(src.d['meshes'][node['mesh']]['primitives']):
  x=src.tri(i,k)[0];y=merged.tri(i,k)[0]
  if i==44 and k==0:x=x[[0,1,4,5,6,7]]
  else:retainedPrimitives+=1
  assert np.array_equal(x,y),(i,k)
result={'newGeometryTriangles':len(T),'coplanarPairsChecked':checks,'positiveAreaCoplanarOverlaps':overlap,'seamCoverage':[hit,len(seam)],'openApertureInteriorSamples':[len(ap)-wallhits,len(ap)],'remainingProjectedFacesInsideAperture':wallhits,'exactUntouchedPrimitiveCount':retainedPrimitives,'sourceBinaryPrefixExact':True,'maximumWallPlaneResidual_m':float(np.max(abs((T[:8]-a)@N))),'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'status':'OPEN STRUCTURAL STUDY, not a finished facade; frame and glazing owned by Windows lane'}
(D/'f3-40-independent-geometry-gate.json').write_text(json.dumps(result,indent=2)); print(json.dumps(result,indent=2))
assert not overlap and hit==len(seam) and wallhits==0

