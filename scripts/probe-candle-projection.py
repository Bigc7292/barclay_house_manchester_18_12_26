"""CPU projection only. Orthographic same-camera depth/normals/UV for exact source and LOD."""
import sys,json,time,math
from pathlib import Path
import numpy as np
p=Path(sys.argv[1]); files=[json.loads((p/(f+'.geometry.json')).read_bytes()) for f in ['lossless','lod']]
def groups(d):
 out=[]
 for g in d['groups']:
  i=int(g['mesh']);pos=np.array(g['pos']).reshape(-1,3); normal=np.array(g['normal']).reshape(-1,3)
  uv=np.array(g['uv']).reshape(-1,2); indices=np.array(g['index']).reshape(-1,3)
  node=next(n for n in d['nodes'] if n['mesh']==i)
  pos+=node.get('translation',[0,0,0]); positions=pos[indices]
  deg=np.linalg.norm(np.cross(positions[:,1]-positions[:,0],positions[:,2]-positions[:,0]),axis=1)<=1e-12
  out.append((pos,normal,uv,indices,g['material'],int(deg.sum())))
 return out
A,B=map(groups,files)
a=np.concatenate([x[0] for x in A]); b=np.concatenate([x[0] for x in B]); low=a.min(axis=0); high=a.max(axis=0); center=(low+high)/2
def raster(groups,scale,fx,fy,eye,S):
 dep=np.full((S,S),-np.inf); norm=np.zeros((S,S,3)); uv=np.zeros((S,S,2)); mat=np.full((S,S),-1)
 for ps,N,U,I,M,_ in groups:
  cp=ps-center; verts=np.stack([cp@fx*scale+S/2,cp@fy*scale+S/2,cp@eye],axis=1)
  for i,j,k in I:
   x,y,z=verts[i]; X,Y,Z=verts[j]; Q,R,T=verts[k]
   l=max(0,int(math.ceil(min(x,X,Q)-.5)));r=min(S-1,int(math.floor(max(x,X,Q)-.5)))
   t=max(0,int(math.ceil(min(y,Y,R)-.5)));b=min(S-1,int(math.floor(max(y,Y,R)-.5)))
   if l>r or t>b:continue
   # Nearest front surface in an orthographic z-buffer, no lighting claim.
   det=(X-x)*(R-y)-(Y-y)*(Q-x)
   if abs(det)<1e-10:continue
   xp=np.arange(l,r+1)[None,:]+.5-x; yp=np.arange(t,b+1)[:,None]+.5-y
   w=((R-y)*xp-(Q-x)*yp)/det; v=(-(Y-y)*xp+(X-x)*yp)/det
   depth=z+(Z-z)*w+(T-z)*v; d=dep[t:b+1,l:r+1]
   yes=(v>=-1e-8)&(w>=-1e-8)&((v+w)<=1+1e-8)&(depth>d)
   if not yes.any():continue
   d[yes]=depth[yes]; ww=w[yes,None]; vv=v[yes,None]
   norm[t:b+1,l:r+1][yes]=N[i]+(N[j]-N[i])*ww+(N[k]-N[i])*vv
   uv[t:b+1,l:r+1][yes]=U[i]+(U[j]-U[i])*ww+(U[k]-U[i])*vv
   mat[t:b+1,l:r+1][yes]=M
 return np.isfinite(dep),dep,norm,uv,mat
def dist(a,b):return np.linalg.norm(a-b,axis=1)
def percent(x):return [float(q) for q in np.percentile(x,[50,95,99,100])]
start=time.process_time(); report=[]
for S in [160,320]:
 for yaw, elev in [(0,6),(38,18),(90,7),(171,44)]:
  Y,E=map(math.radians,(yaw,elev)); eye=np.array([math.sin(Y)*math.cos(E),math.sin(E),math.cos(Y)*math.cos(E)]);fx=np.cross([0,1,0],eye);fx/=np.linalg.norm(fx);fy=np.cross(eye,fx);scale=S/(1.15*max(high-low))
  m,d,n,u,s=raster(A,scale,fx,fy,eye,S);M,D,N,U,t=raster(B,scale,fx,fy,eye,S)
  matched=m&M; same=matched&(s==t)
  norms=n[same]; Norms=N[same]; angle=np.arccos(np.clip(np.sum(norms*Norms,axis=1)/np.linalg.norm(norms,axis=1)/np.linalg.norm(Norms,axis=1),-1,1))*180/math.pi
  du=u[same]-U[same];du-=np.rint(du)
  report.append(dict(size=S,yaw=yaw,elevation=elev,union=int(np.count_nonzero(m|M)),iou=float(np.count_nonzero(matched)/np.count_nonzero(m|M)),materialAgreement=float(np.count_nonzero(same)/np.count_nonzero(matched)),normalDegrees_p50p95p99max=percent(angle),uvSourceTexels_p50p95p99max=percent(np.linalg.norm(du,axis=1)*1024),depthProjectionPx_p50p95p99max=percent(np.abs(d[same]-D[same])*scale)))
result=dict(views=report,originalBounds=[low.tolist(),high.tolist()],actualLodBounds=[b.min(axis=0).tolist(),b.max(axis=0).tolist()],degeneratesOriginal=sum(g[-1]for g in A),degeneratesLod=sum(g[-1]for g in B),cpuSec=time.process_time()-start)
(p/'projection-gate.json').write_text(json.dumps(result,indent=2)+'\n')
for row in report:print(row,flush=True)
