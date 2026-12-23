import pathlib,struct,json,numpy as np
from PIL import Image
import argparse
ap=argparse.ArgumentParser();ap.add_argument('--fixture',type=pathlib.Path,required=True);ap.add_argument('--before',required=True);ap.add_argument('--after',required=True);ap.add_argument('--ledge-only',action='store_true');args=ap.parse_args();r=args.fixture.resolve();assert r.name.startswith('west-visual-fixture-');cand=r/'candidate'
m=json.loads((cand/'src/three/externalGeometryV3Manifest.json').read_text())
meta=json.loads((r/args.before/'meta.json').read_text());pose=next(x['pose']for x in meta['shots']if x['label']=='01-full-noon')
proj=np.array(pose['projection']).reshape(4,4,order='F')@np.array(pose['view']).reshape(4,4,order='F')
shift=np.eye(4);shift[:3,3]=[5.677028656,0,3.37404394]
# Coordinates from 2048x662 markup: each original 1360x850 viewport scaled 1024/1360, collage header 23px.
pts=[('top_cornice',1701,82),('upper_corner1',1706,110),('upper_corner2',1715,108),('upper_corner3',1717,128),('upper_corner4',1706,138),('upper_corner5',1715,154),('upper_corner6',1710,170),('upper_string1',1738,158),('upper_string2',1754,160),('upper_string3',1762,163),
 ('corner1',1713,209),('corner2',1710,245),('corner3',1711,280),('corner4',1710,320),('corner5',1708,365),('corner6',1704,400),('corner7',1705,446),('corner8',1696,477),('pilaster1',1767,209),('pilaster2',1771,241),('pilaster3',1767,275),('pilaster4',1765,322),('pilaster5',1763,352),('pilaster6',1768,382),('crossbar1',1730,391),('crossbar2',1748,392),('pilaster_right1',1788,290),('pilaster_right2',1789,320),('pilaster_right3',1787,365),('pilaster_right4',1787,410),('pilaster_right5',1786,454),('mid_reference1',1847,294),('mid_reference2',1840,310),('mid_reference3',1849,326)]
pts=[(n,(x-1024)*1360/1024,(y-23)*1360/1024)for n,x,y in pts]
pts += [('string_side_a',899,218),('string_side_b',902,220),('string_side_c',904,220),('string_front',927,221),('ref_pilaster',998,355),('ref_mid',1120,360),('ledge_side',904,562),('ledge_front',921,572)]
hits={n:[]for n,_,_ in pts}
from PIL import ImageDraw,ImageFilter
maskImage=Image.new('L',(1360,850),0);draw=ImageDraw.Draw(maskImage)
targets={(21,0):{226,227},(19,0):{262,263},(2,0):{32,33},(9,1):{184,185,186,188,190,191,193,194,195,196,307,308,309,310,311,314,442,443,444,445,446,447,448,449,450,451,452}}
regions=[(0,1.177,6.35,19.62),(0,4.15,16.35,16.80),(0,4.15,16.98,17.44)]
def clip(poly,axis,bound,sign):
 out=[]
 for v,w in zip(poly,np.roll(poly,-1,axis=0)):
  f=(v[axis]-bound)*sign;g=(w[axis]-bound)*sign
  if f>=0:out.append(v)
  if (f>=0)!=(g>=0):out.append(v+(w-v)*(f/(f-g)))
 return np.array(out) if out else np.empty((0,3))
def mat(n):
 if 'matrix'in n:return np.array(n['matrix']).reshape(4,4,order='F')
 x,y,z,w=n.get('rotation',[0,0,0,1]);M=np.eye(4);M[:3,:3]=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])@np.diag(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M
def asset(file,mask,hidden):
 blob=file.read_bytes();sz=struct.unpack_from('<I',blob,12)[0];j=json.loads(blob[20:20+sz]);buf=blob[28+sz:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];return np.ndarray((a['count'],n),dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*n),dt.itemsize))
 md={(x['mesh'],x['primitive']):set(x['triangles'])for x in mask}
 def walk(i,T):
  n=j['nodes'][i]
  if n.get('name') in hidden:return
  T=T@mat(n)
  if 'mesh'in n:
   mi=n['mesh'];mesh=j['meshes'][mi]
   for pi,p in enumerate(mesh['primitives']):
    if p.get('mode',4)!=4:continue
    P=acc(p['attributes']['POSITION']).astype(float);V=(T@np.c_[P,np.ones(len(P))].T).T[:,:3]
    idx=acc(p['indices']).reshape(-1,3)if 'indices'in p else np.arange(len(P)).reshape(-1,3)
    mask=md.get((mi,pi),set());inds=np.array([k for k in range(len(idx))if k not in mask],dtype=int);idx=idx[inds]
    if not len(idx):continue
    C=(proj@np.c_[V,np.ones(len(V))].T).T; S=C[:,:3]/C[:,3,None];S[:,0]=pose['r'][0]+(S[:,0]+1)*pose['r'][2]/2;S[:,1]=pose['r'][1]+(1-S[:,1])*pose['r'][3]/2
    if file.name=='plain.glb':
     for k in np.where(np.isin(inds,list(targets.get((mi,pi),set()))))[0]:
      if (mi,pi)!=(9,1):draw.polygon([tuple(point[:2])for point in S[idx[k]]],fill=255)
      else:
       for x0,x1,y0,y1 in regions:
        q=P[idx[k]].copy()
        for ax,bound,sgn in [(0,x0,1),(0,x1,-1),(1,y0,1),(1,y1,-1)]:
         if len(q):q=clip(q,ax,bound,sgn)
        if len(q)>2:
         W=(T@np.c_[q,np.ones(len(q))].T).T;Cq=(proj@W.T).T;Sq=Cq[:,:3]/Cq[:,3,None];Sq[:,0]=pose['r'][0]+(Sq[:,0]+1)*pose['r'][2]/2;Sq[:,1]=pose['r'][1]+(1-Sq[:,1])*pose['r'][3]/2;draw.polygon([tuple(point[:2])for point in Sq],fill=255)
    if file.name=='west-corner-safe-raised-trim.glb' and (mi,pi)==(0,0):
     for k in range(len(idx)):draw.polygon([tuple(point[:2])for point in S[idx[k]]],fill=255)
    a,b,c=S[idx[:,0]],S[idx[:,1]],S[idx[:,2]];u=b-a;v=c-a;det=u[:,0]*v[:,1]-u[:,1]*v[:,0]
    for name,x,y in pts:
     d=np.array([x,y])-a[:,:2];ok=np.abs(det)>1e-12;den=np.where(ok,det,1);s=(d[:,0]*v[:,1]-d[:,1]*v[:,0])/den;t=(u[:,0]*d[:,1]-u[:,1]*d[:,0])/den;ok&=(s>=-1e-8)&(t>=-1e-8)&(s+t<=1+1e-8)
     z=a[:,2]+s*u[:,2]+t*v[:,2];ok&=(z>-1)&(z<1)
     for k in np.where(ok)[0]:
      tri=V[idx[k]];norm=np.cross(tri[1]-tri[0],tri[2]-tri[0]);norm/=max(1e-15,np.linalg.norm(norm));hits[name].append((float(z[k]),file.name,mi,pi,int(inds[k]),j['materials'][p['material']].get('name'),[round(float(q),3)for q in norm],n.get('name'),i))
  for child in n.get('children',[]):walk(child,T)
 for i in j['scenes'][j.get('scene',0)]['nodes']:walk(i,shift)
asset(cand/'public/stage/plain.glb',m['canonicalMasks'],[])
asset(cand/'public/hybrid/side-rear-geometry-overlay.glb',m['overlayMasks'],m['hideOverlayNames'])
for e in m['add']:
 asset(cand/'public'/e['url'].lstrip('/'),[],[])

before=Image.open(r/args.before/'01-full-noon.png').convert('RGB')
after=Image.open(r/args.after/'01-full-noon.png').convert('RGB')
x=np.array(before).astype(int);y=np.array(after).astype(int);D=np.abs(x-y).max(2)
target=np.array(maskImage)>0;pad=np.array(maskImage.filter(ImageFilter.MaxFilter(5)))>0
def stats(sel):
 z=D[sel];return {'pixels':int(z.size),'changed':int((z>0).sum()),'gt3':int((z>3).sum()),'max':int(z.max())}
print(json.dumps({'target':stats(target),'targetPlus2px':stats(pad),'outsideTargetPlus2px':stats(~pad)},indent=2))
for name in ['03-front-noon','05-full-night']:
 a=np.array(Image.open(r/args.before/(name+'.png')).convert('RGB')).astype(int);b=np.array(Image.open(r/args.after/(name+'.png')).convert('RGB')).astype(int);d=np.abs(a-b).max(2);print(name,int((d>0).sum()),int(d.max()))
for name,box in {'blue_top':[1002,135,1027,180],'blue_mid':[1107,320,1130,343],'blue_bottom1':[1130,412,1151,438],'blue_bottom2':[1150,408,1172,434]}.items():
 x0,y0,x1,y1=box;print(name,int((D[y0:y1,x0:x1]>0).sum()))

ys,xs=np.where((D>3)&~pad);print('out bbox',(xs.min(),ys.min(),xs.max(),ys.max()) if len(xs) else None);print('out chunks',sorted([((int(x//50),int(y//50)),int(n))for (x,y),n in []]))
from collections import Counter
print(Counter(zip(xs//50*50,ys//50*50)).most_common(25))

grad=np.zeros(D.shape,int);h=np.abs(x[:,1:]-x[:,:-1]).max(2);v=np.abs(x[1:]-x[:-1]).max(2);grad[:,1:]=np.maximum(grad[:,1:],h);grad[:,:-1]=np.maximum(grad[:,:-1],h);grad[1:]=np.maximum(grad[1:],v);grad[:-1]=np.maximum(grad[:-1],v);p=np.pad(grad>=20,2);near=np.zeros(D.shape,bool)
for dy in range(5):
 for dx in range(5):near|=p[dy:dy+850,dx:dx+1360]
print('outside gt3 near edge',int(((D>3)&~pad&near).sum()),'total',int(((D>3)&~pad).sum()))




