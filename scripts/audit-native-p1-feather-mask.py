"""Separate 16-bit grayscale analytic mask audit, no gain applied to any GLB."""
import argparse,hashlib,json,pathlib,struct,math,numpy as np
from PIL import Image
sha=lambda b:hashlib.sha256(b).hexdigest()
def glb(p):
 raw=p.read_bytes();n=struct.unpack_from('<I',raw,12)[0];assert raw[:4]==b'glTF'and len(raw)==struct.unpack_from('<I',raw,8)[0];d=json.loads(raw[20:20+n]);b=raw[28+n:];return raw,d,b

def ac(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];t=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);return np.ndarray((a['count'],k),t,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',k*t.itemsize),t.itemsize))

def sm(a,b,x):
 q=np.clip((x-a)/(b-a),0,1);return q*q*(3-2*q)

def feathers(x,y):
 vert=(1-sm(.95,1.177,x))*sm(6.35,6.80,y)*(1-sm(19.20,19.62,y));band1=sm(16.35,16.50,y)*(1-sm(16.67,16.80,y));band2=sm(16.98,17.13,y)*(1-sm(17.29,17.44,y));hor=np.maximum(band1,band2)*(1-sm(3.85,4.15,x));valid=x>=-.0001;return np.where(valid,vert,0),np.where(valid,hor,0)

def grid(uv,w,h,ox=0.,oy=0.):
 lo=uv.min(0);hi=uv.max(0);x=np.arange(max(0,math.floor(lo[0]*w-.5-ox)),min(w,math.ceil(hi[0]*w-.5-ox)+1));y=np.arange(max(0,math.floor(lo[1]*h-.5-oy)),min(h,math.ceil(hi[1]*h-.5-oy)+1));xx,yy=np.meshgrid(x,y);uu=(xx+.5+ox)/w;vv=(yy+.5+oy)/h;p=np.stack([uu.ravel(),vv.ravel(),np.ones(uu.size)],1);M=np.linalg.inv(np.column_stack([uv,np.ones(3)]));weights=p@M;inside=np.min(weights,axis=1)>=-1e-9;return xx.ravel()[inside],yy.ravel()[inside],p[inside,:2],weights[inside]

def bilinear(a,uv):
 h,w=a.shape;x=uv[:,0]*w-.5;y=uv[:,1]*h-.5;fx=np.floor(x).astype(np.int64);fy=np.floor(y).astype(np.int64);dx=x-fx;dy=y-fy;x0=np.clip(fx,0,w-1);x1=np.clip(fx+1,0,w-1);y0=np.clip(fy,0,h-1);y1=np.clip(fy+1,0,h-1);return (a[y0,x0]*(1-dx)+a[y0,x1]*dx)*(1-dy)+(a[y1,x0]*(1-dx)+a[y1,x1]*dx)*dy

def mip(a):
 h,w=a.shape;return a.reshape(h//2,2,w//2,2).mean(axis=(1,3))if h>1 and w>1 else a.reshape(max(1,h//2),2 if h>1 else 1,max(1,w//2),2 if w>1 else 1).mean(axis=(1,3))

def stats(z):
 return dict(nonzeroAbove1LSB=int(np.count_nonzero(z>1/65535)),maxMask=float(z.max(initial=0)),meanMask=float(z.mean()))

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--candidate',required=True,type=pathlib.Path);ap.add_argument('--manifest',required=True,type=pathlib.Path);ap.add_argument('--neutral-structural-manifest',required=True,type=pathlib.Path);ap.add_argument('--outdir',required=True,type=pathlib.Path);a=ap.parse_args();r,d,b=glb(a.candidate);m=json.loads(a.manifest.read_text());assert sha(r)==m['candidateSHA']=='619e5a00ba630ddd7a909dc8b2853f31e332cd5ac4e7e3b19405363b356a115f';structural=json.loads(a.neutral_structural_manifest.read_text());groups=next(x for x in structural['groups']if x['mesh']==9 and x['primitive']==1)['newPrimitives'][0];p=d['meshes'][9]['primitives'][m['p1SelectedPrimitive']];assert p['material']==73;v=ac(d,b,p['attributes']['POSITION']).astype(float);u=ac(d,b,p['attributes']['TEXCOORD_0']).astype(float);ix=ac(d,b,p['indices']).reshape(-1,3);assert len(ix)==27 and len(groups['ordinals'])==27;w,h=m['dimensions'];V=np.zeros((h,w),np.float64);H=V.copy();occ=np.zeros((h,w),np.uint8);conflict=0;maxconf=0.;per=[];sampleuv=[];base_marked=base_total=0;off_count={}
 for ord,ids in zip(groups['ordinals'],ix):
  vv=v[ids];uv=u[ids];assert np.max(np.abs(vv[:,2]-.4))<.0005;assert abs(np.linalg.det(np.column_stack([uv,np.ones(3)])))>1e-12
  x,y,uvc,weights=grid(uv,w,h);xy=weights@vv[:,:2];vert,hor=feathers(xy[:,0],xy[:,1]);positive=(np.maximum(vert,hor)>0);old=occ[y,x]>0;diff=np.maximum(np.abs(V[y,x]-vert),np.abs(H[y,x]-hor));conflict+=int(np.count_nonzero(old&(diff>1e-8)));maxconf=max(maxconf,float(diff[old].max(initial=0)));V[y,x]=np.maximum(V[y,x],vert);H[y,x]=np.maximum(H[y,x],hor);occ[y,x]+=1;base_marked+=int(positive.sum());base_total+=len(x);per.append(dict(ordinal=ord,trianglePixelCenters=len(x),analyticMarkedCenters=int(positive.sum()),analyticUnmarkedCenters=int((~positive).sum())))
  for ox,oy in [(0.,0.),(-.25,-.25),(.25,-.25),(-.25,.25),(.25,.25)]:
   _,_,coords,weights=grid(uv,w,h,ox,oy);xy=weights@vv[:,:2];ve,ho=feathers(xy[:,0],xy[:,1]);outside=np.maximum(ve,ho)==0;key=f'{ox},{oy}';off_count[key]=off_count.get(key,0)+int(outside.sum());sampleuv.append(coords[outside])
 assert conflict==0;M=np.maximum(V,H);assert not np.any(M[occ==0]);uv=np.concatenate(sampleuv,axis=0);assert len(uv)>0
 # PNGs retain alpha coverage as grayscale 16-bit, vertical/horizontal separately because their gains differ; union measures support only.
 images={};quantized=[]
 for name,data in [('vertical',V),('horizontal',H),('union',M)]:
  q=np.rint(data*65535).astype(np.uint16);f=a.outdir/f'p1-mask-{name}-u16.png';assert not f.exists();Image.fromarray(q).save(f,format='PNG');verify=np.asarray(Image.open(f)).astype(np.uint16);assert np.array_equal(q,verify);images[name]={'sha256':sha(f.read_bytes()),'bytes':f.stat().st_size,'nonzeroTexels':int(np.count_nonzero(q)),'max16':int(q.max())};quantized.append(q.astype(float)/65535)
 Vq,Hq,Uq=quantized;levels=[];prev=None;i=0;A=Vq;B=Hq
 while True:
  vals=np.maximum(bilinear(A,uv),bilinear(B,uv));row={'level':i,'size':[A.shape[1],A.shape[0]],'unmarkedSamplePoints':len(uv),'bilinearLeakage':stats(vals)}
  if prev is not None:row['trilinearHalfFromPrevious']=stats((prev+vals)/2)
  levels.append(row);prev=vals
  if A.shape==(1,1):break
  A=mip(A);B=mip(B);i+=1
 report={'status':'FINITE_LOCAL_MASK_SOURCE_PROOF_PASS_MIP_LEAKAGE_HOLD_NO_GAIN_APPLIED','candidateSHA':sha(r),'p1SelectedMaterial':73,'sourceTriangleCount':27,'maskDimensions':[w,h],'sourceRectangles':[[0,1.177,6.35,19.62],[0,4.15,16.35,16.80],[0,4.15,16.98,17.44]],'verticalAndHorizontalFeathersExactFd45':True,'sourceLocalZPlane':.4,'noMaskEmbeddedInGLB':True,'grayscaleMaskArtifactsLocalOnly':images,'selectedTriangleCenterSamples':base_total,'selectedMarkedTriangleCenterSamples':base_marked,'uniqueSelectedCenterTexels':int(np.count_nonzero(occ)),'uniqueMarkedCenterTexels':int(np.count_nonzero(M)),'outsideSelectedCenterTexelsNonzero':int(np.count_nonzero(M[occ==0])),'directTexelConflictCount':conflict,'directMaxConflict':maxconf,'perTriangleCoverage':per,'maskApproximationMaxQuantizationError':max(float(np.max(np.abs(V-Vq))),float(np.max(np.abs(H-Hq))),float(np.max(np.abs(M-Uq)))),'sampleGrid':'selected triangle base texel centers plus four quarter-texel offsets; outside analytic feather support only; overlapping triangle samples counted by triangle, no SDK sampling claim','unmarkedSamplePoints':len(uv),'unmarkedPointsByOffset':off_count,'mipFilterModel':'box 2x2 averaged mip levels, GL clamp linear samples at finite points; half-level trilinear estimate from max channels conservative, not actual driver','levels':levels,'strictUnmarkedMipScopePASS':all(x['bilinearLeakage']['nonzeroAbove1LSB']==0 and x.get('trilinearHalfFromPrevious',{}).get('nonzeroAbove1LSB',0)==0 for x in levels),'gainApplied':False,'sourceOriginalAtlasUntouched':True,'actualNativeSDKMipGenerationNotVerified':True}
 f=a.outdir/'native-p1-mask-finite-filter-qa.json';assert not f.exists();f.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items()if k!='perTriangleCoverage'},indent=2))
if __name__=='__main__':main()
