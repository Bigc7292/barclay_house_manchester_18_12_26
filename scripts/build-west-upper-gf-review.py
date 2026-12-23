"""In-memory analytic proof only: no GLB output, no source modifications.
Cuts candidate review holes from exact currently rendered opaque retained wall layers.
Requires externally registered Y datum; source coordinates are draft drawing registration, not survey.
"""
from pathlib import Path
import struct, json, hashlib, numpy as np, argparse, copy, math
ROOT=Path(__file__).resolve().parents[1]
FILE=ROOT/'public/review-west-corner/west-first-bay-wall-apertures-fixture.glb'
EXPECTED='82777b425adb9f292c9239d3c8b88d4a9666027c8022594a7ee06eb625f3feaa'
P0=np.array([-23.23,-15.55]);P1=np.array([-24.62,10.]);u=(P1-P0)/np.linalg.norm(P1-P0);outward=np.array([-u[1],u[0]])
b=FILE.read_bytes();assert hashlib.sha256(b).hexdigest()==EXPECTED
size=struct.unpack_from('<I',b,12)[0];doc=json.loads(b[20:20+size]);buf=b[28+size:]
def acc(i):
 a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];d=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 return np.ndarray((a['count'],n),d,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',d.itemsize*n),d.itemsize))
def mat(n):
 x,y,z,w=n.get('rotation',[0,0,0,1]);M=np.eye(4);M[:3,:3]=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])@np.diag(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M
def polygon_area(p,tri):
 if len(p)<3:return 0.
 q=p@tri;return abs(np.sum(q[:,0]*np.roll(q[:,1],-1)-q[:,1]*np.roll(q[:,0],-1)))*.5
def clip(weights,tri,axis,bound,sign):
 if len(weights)==0:return np.empty((0,3))
 q=weights@tri;vals=(q[:,axis]-bound)*sign;new=[]
 for k in range(len(weights)):
  a=weights[k];z=weights[(k+1)%len(weights)];fa=vals[k];fz=vals[(k+1)%len(weights)]
  if fa>=-1.e-12:new.append(a)
  if (fa>=-1.e-12)!=(fz>=-1.e-12):new.append(a+(z-a)*(fa/(fa-fz)))
 return np.array(new) if new else np.empty((0,3))
def split_rectangle(weights,tri,box):
 x0,x1,y0,y1=box
 # Disjoint complement partitions, only boundaries overlap (zero area).
 l=clip(weights,tri,0,x0,-1);r=clip(weights,tri,0,x1,1)
 mid=clip(clip(weights,tri,0,x0,1),tri,0,x1,-1)
 bot=clip(mid,tri,1,y0,-1);top=clip(mid,tri,1,y1,1)
 inside=clip(clip(mid,tri,1,y0,1),tri,1,y1,-1)
 pieces=[x for x in [l,r,bot,top] if polygon_area(x,tri)>1e-12]
 assert abs(sum(polygon_area(x,tri)for x in pieces)+polygon_area(inside,tri)-polygon_area(weights,tri))<1e-8
 return pieces,inside

def source(mi,pi,T):
 p=doc['meshes'][mi]['primitives'][pi];attrs={k:acc(i).astype(float)for k,i in p['attributes'].items()};ix=acc(p['indices']).reshape(-1,3);V=attrs['POSITION'];world=(T@np.c_[V,np.ones(len(V))].T).T[:,:3];xz=world[:,[0,2]]-P0;sy=np.c_[xz@u,world[:,1]];n=xz@outward
 return attrs,ix,sy,n

def proof(mi,pi,T,boxes,role,plane,expected):
 attrs,ix,sy,n=source(mi,pi,T);changed=[];untouched=[];clipped_area=0.;retained_area=0.;before=0.;max_residual=0.;added=0;min_area=1e9
 for t,indices in enumerate(ix):
  tri=sy[indices];target=bool(np.all(abs(n[indices]-plane)<2e-5));base=polygon_area(np.eye(3),tri);w=[np.eye(3)];removed=0.
  if target:
   for box in boxes:
    nxt=[]
    for a in w:
     keep,inside=split_rectangle(a,tri,box);ia=polygon_area(inside,tri);nxt.extend(keep if ia>1.e-12 else [a]);removed+=ia
    w=nxt
  if removed<1e-11:
   untouched.append(t);continue
  changed.append(t);before+=base;clipped_area+=removed
  assert target and min(tri[:,0])>=-1e-4
  for poly in w:
   area=polygon_area(poly,tri);retained_area+=area
   # All retained triangle polygons stay outside every aperture interior.
   for box in boxes:
    _,inside=split_rectangle(poly,tri,box);assert polygon_area(inside,tri)<1e-8
   # Linear barycentric interpolation of source positions and full channels.
   assert np.max(abs(poly.sum(1)-1))<1e-10 and poly.min()>-1e-8
   for key,a in attrs.items():
    q=poly@a[indices]; assert np.isfinite(q).all()
    if key in ('NORMAL','TANGENT'):
     # Existing plane normals and tangent W remain constant; no recalc or normalization.
     assert np.max(abs(a[indices]-a[indices][0]))<2e-5
     max_residual=max(max_residual,float(np.max(abs(q-a[indices][0]))))
    for v,weight in zip(q,poly):
     hit=np.where(abs(weight-1)<1e-12)[0]
     if len(hit):assert np.max(abs(v-a[indices][hit[0]]))<1e-12
   for k in range(1,len(poly)-1):
    area=polygon_area(poly[[0,k,k+1]],tri)
    if area>1e-10:
     q=poly[[0,k,k+1]]@tri;orig=np.linalg.det(np.stack([tri[1]-tri[0],tri[2]-tri[0]]));new=np.linalg.det(np.stack([q[1]-q[0],q[2]-q[0]]));assert orig*new>0
     added+=1;min_area=min(min_area,area)
 assert changed==expected,(role,changed,expected)
 assert abs(before-clipped_area-retained_area)<1e-7
 return {'role':role,'mesh':mi,'primitive':pi,'normalOffset':plane,'sourceTriangleCount':len(ix),'changedOrdinals':changed,'untouchedCount':len(untouched),'beforeArea':before,'removedArea':clipped_area,'retainedArea':retained_area,'retainedFragmentsTriangles':added,'minFragmentArea':min_area,'normalTangentResidual':max_residual,'attrs':list(attrs)}

# Exact detached existing-drawing preview only. Source immutable, explicit opt-in.
Y0,Y1=2.888752427,5.258752427
BOXES=[(7.186,11.083,Y0,Y1),(11.613,15.510,Y0,Y1),(16.041,19.938,Y0,Y1)]
T0=mat(doc['nodes'][0])@mat(doc['nodes'][1]);T1=mat(doc['nodes'][0])@mat(doc['nodes'][2])@mat(doc['nodes'][3])
EXPECTED_FIXTURE='693b020a0a7f309353ae7fd62725328a847c64a34b34208777e933a668aa5636'
FIXTURE=ROOT/'public/review-west-corner/west-corner-registered-fixture-glazing.glb'
DEST=ROOT/'public/review-west-upper-gf';DEST.mkdir(exist_ok=True)
class Builder:
 def __init__(self,j,body): self.j=copy.deepcopy(j);self.body=bytearray(body)
 def add(self,arr,kind):
  arr=np.asarray(arr,dtype='<u2' if kind=='index' else '<f4');arr=arr.reshape(-1,1) if arr.ndim==1 else arr
  while len(self.body)%4:self.body.append(0)
  off=len(self.body);raw=arr.tobytes();self.body.extend(raw);v=len(self.j['bufferViews']);self.j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(raw),'target':34963 if kind=='index'else 34962});a=len(self.j['accessors']);obj={'bufferView':v,'componentType':5123 if kind=='index'else 5126,'count':len(arr),'type':{1:'SCALAR',2:'VEC2',3:'VEC3',4:'VEC4'}[arr.shape[1]]}
  if kind=='POSITION':obj.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
  self.j['accessors'].append(obj);return a
 def write(self,f):
  while len(self.body)%4:self.body.append(0)
  self.j['buffers'][0]['byteLength']=len(self.body);meta=json.dumps(self.j,separators=(',',':'),ensure_ascii=False).encode();meta+=b' '*((-len(meta))%4);body=bytes(self.body)
  raw=struct.pack('<III',0x46546c67,2,12+8+len(meta)+8+len(body))+struct.pack('<II',len(meta),0x4e4f534a)+meta+struct.pack('<II',len(body),0x004e4942)+body
  if f.exists():assert f.read_bytes()==raw,'Existing named derivative differs; preserve old file and choose new version'
  else:f.write_bytes(raw)
  return {'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()}

def split_primitive(builder,mi,T,planes,allowed):
 p=doc['meshes'][mi]['primitives'][0];attrs,ix,sy,n=source(mi,0,T);vals={k:a.tolist()for k,a in attrs.items()};newidx=[];touched=[];untouched=[];newtri=0;area=0.;oldcount=len(ix)
 for t,ids in enumerate(ix):
  tri=sy[ids];target=any(np.all(abs(n[ids]-x)<2e-5)for x in planes);pieces=[np.eye(3)];remove=0.
  if target:
   for box in BOXES:
    nextp=[]
    for poly in pieces:
     keep,inside=split_rectangle(poly,tri,box);i=polygon_area(inside,tri);nextp.extend(keep if i>1e-12 else [poly]);remove+=i
    pieces=nextp
  if remove<1e-11:untouched.append({'oldOrdinal':t,'newOrdinal':len(newidx)//3});newidx.extend(ids.tolist());continue
  touched.append(t);area+=remove
  def get(w):
   hit=np.where(abs(w-1)<1e-12)[0]
   if len(hit):return int(ids[hit[0]])
   index=len(vals['POSITION'])
   for k,a in attrs.items():vals[k].append((w@a[ids]).tolist())
   return index
  for poly in pieces:
   for k in range(1,len(poly)-1):
    ws=poly[[0,k,k+1]];ar=polygon_area(ws,tri)
    if ar<1e-10:continue
    orig=np.linalg.det(np.stack([tri[1]-tri[0],tri[2]-tri[0]]));q=ws@tri;new=np.linalg.det(np.stack([q[1]-q[0],q[2]-q[0]]));assert orig*new>0
    newidx.extend([get(w)for w in ws]);newtri+=1
 assert touched==allowed,(mi,touched,allowed);q=builder.j['meshes'][mi]['primitives'][0]
 q['attributes']={k:builder.add(v,k)for k,v in vals.items()};q['indices']=builder.add(newidx,'index')
 return {'mesh':mi,'primitive':0,'touched':touched,'untouched':untouched,'sourceTriangles':oldcount,'resultTriangles':len(newidx)//3,'newTriangles':newtri,'sourceVertices':len(attrs['POSITION']),'resultVertices':len(vals['POSITION']),'removedArea':area}

# New geometry lies in underlying model plane only. Rectangular graphic glazing
# cells and frame strokes are disjoint. Source dark metal/glass material bytes
# copied intact from the previous exact west fixture, no new external textures.
def world(s,y,n=0):return np.array([P0[0]+u[0]*s+outward[0]*n,y,P0[1]+u[1]*s+outward[1]*n])
def rect_triangles(x0,x1,y0,y1):return [[(x0,y0),(x1,y0),(x1,y1)],[(x0,y0),(x1,y1),(x0,y1)]]

def add_graphic_mesh(builder,name,rects,material,role,bounds):
 V=[];N=[];T=[];UV=[];C=[];normal=np.array([outward[0],0,outward[1]]);tangent=np.array([u[0],0,u[1]]);up=np.array([0,1,0]);w=1 if np.dot(np.cross(normal,tangent),up)>0 else -1;total=0.
 for x0,x1,y0,y1 in rects:
  total+=(x1-x0)*(y1-y0)
  for xy in rect_triangles(x0,x1,y0,y1):
   xyz=np.array([world(s,y)for s,y in xy]);
   if np.dot(np.cross(xyz[1]-xyz[0],xyz[2]-xyz[0]),normal)<0:xy=xy[::-1];xyz=xyz[::-1]
   for pos,(s,y) in zip(xyz,xy):
    V.append(pos);N.append(normal);T.append([*tangent,w]);
    if role=='frame':UV.append([s/.5,y/.5])
    else:
     sx0,sx1,sy0,sy1=bounds;p=(y-sy0)/(sy1-sy0);UV.append([(s-sx0)/(sx1-sx0),p]);c=.6938719+(.93011105-.6938719)*p;C.append([c,c,c])
 attrs={'POSITION':builder.add(V,'POSITION'),'NORMAL':builder.add(N,'NORMAL'),'TANGENT':builder.add(T,'TANGENT'),'TEXCOORD_0':builder.add(UV,'TEXCOORD_0')}
 if C:attrs['COLOR_0']=builder.add(C,'COLOR_0')
 prim={'attributes':attrs,'indices':builder.add(np.arange(len(V)),'index'),'material':material,'mode':4};mi=len(builder.j['meshes']);builder.j['meshes'].append({'name':name,'primitives':[prim]});ni=len(builder.j['nodes']);builder.j['nodes'].append({'name':name,'mesh':mi,'extras':{'reviewOnly':True,'basis':'05-A graphic multi-lights; not measured installed sash'}});builder.j['scenes'][0]['nodes'].append(ni)
 return {'mesh':mi,'role':role,'triangles':len(V)//3,'area':total,'rectangles':len(rects)}

def frame_grid(box):
 x0,x1,y0,y1=box;scale=206/3.663;outer=3/scale;bar=2/scale;lx=x0+outer;rx=x1-outer;by=y0+outer;ty=y1-outer
 # Outer ring four non-overlapping rectangles; internal bars use exact graphic
 # 7 columns x3 rows, no opening hinges or physical profile depth inferred.
 frame=[(x0,x1,y0,by),(x0,x1,ty,y1),(x0,lx,by,ty),(rx,x1,by,ty)]
 xs=[lx]+[x0+(x1-x0)*i/7 for i in range(1,7)]+[rx];ys=[by]+[y0+(y1-y0)*i/3 for i in range(1,3)]+[ty]
 for x in xs[1:-1]:frame.append((x-bar/2,x+bar/2,by,ty))
 cols=[(xs[i]+(bar/2 if i else 0),xs[i+1]-(bar/2 if i<6 else 0))for i in range(7)]
 rows=[(ys[i]+(bar/2 if i else 0),ys[i+1]-(bar/2 if i<2 else 0))for i in range(3)]
 for y in ys[1:-1]:
  for a,b in cols:frame.append((a,b,y-bar/2,y+bar/2))
 glass=[(a,b,c,d)for a,b in cols for c,d in rows]
 assert len(glass)==21 and all(b>a and d>c for a,b,c,d in glass)
 def area(rs):return sum((b-a)*(d-c)for a,b,c,d in rs)
 assert abs(area(frame)+area(glass)-(x1-x0)*(y1-y0))<1e-9
 return frame,glass,outer,bar

# Exact modeled layer reveals (not surveyed opening depth). Preserve outer
# projection UV at seam; extend source UV0 by its measured .5 repeats/m
# across new .06m strip to avoid degenerate UV on horizontal reveals.
def add_layer_reveals(builder):
 attrs,ix,sy,n=source(1,0,T1);material=doc['meshes'][1]['primitives'][0]['material'];results=[]
 def sample(st,y,dep):
  found=[]
  for ids in ix:
   if np.max(abs(n[ids]-dep))>2e-5:continue
   try:weights=np.linalg.solve(np.vstack((sy[ids].T,np.ones(3))),[st,y,1])
   except np.linalg.LinAlgError:continue
   if min(weights)>=-1e-6:found.append({k:weights@v[ids]for k,v in attrs.items()})
  assert found,(st,y,dep);return found[0]
 for number,box in enumerate(BOXES,3):
  x0,x1,y0,y1=box
  # Inward normals towards aperture cavity at each edge.
  U=np.array([u[0],0,u[1]]);Nout=np.array([outward[0],0,outward[1]]);Y=np.array([0,1,0]);stats=[]
  edges=[('left',(x0,y0),(x0,y1),U),('right',(x1,y0),(x1,y1),-U),('bottom',(x0,y0),(x1,y0),Y),('top',(x0,y1),(x1,y1),-Y)]
  for role,a,b,normal in edges:
   coord=[(a[0],a[1],0.),(b[0],b[1],0.),(b[0],b[1],.06),(a[0],a[1],.06)];data=[]
   for st,y,dep in coord:
    outer=sample(st,y,.06);current=sample(st,y,dep);uv=outer['TEXCOORD_0'].copy();
    # Source UV0: U decreases ~.5/m station, V rises .5/m height.
    if role in ('left','right'):uv[0]+=(.06-dep)*.5*(1 if role=='left'else -1)
    else:uv[1]+=(.06-dep)*.5*(1 if role=='bottom'else -1)
    data.append((world(st,y,dep),uv,current['TEXCOORD_1'],current['COLOR_0']))
   V=[];UV=[];UV1=[];C=[];Norm=[];Tang=[]
   for ids in [[0,1,2],[0,2,3]]:
    p=np.array([data[i][0]for i in ids]);uv=np.array([data[i][1]for i in ids]);
    if np.dot(np.cross(p[1]-p[0],p[2]-p[0]),normal)<0:ids=ids[::-1];p=p[::-1];uv=uv[::-1]
    dp1,dp2=p[1]-p[0],p[2]-p[0];duv1,duv2=uv[1]-uv[0],uv[2]-uv[0];det=duv1[0]*duv2[1]-duv1[1]*duv2[0];assert abs(det)>1e-8
    tangent=(dp1*duv2[1]-dp2*duv1[1])/det;tangent/=np.linalg.norm(tangent);bitangent=(dp2*duv1[0]-dp1*duv2[0])/det;hand=1 if np.dot(np.cross(normal,tangent),bitangent)>0 else -1
    for i in ids:
     v,uv0,uv1,col=data[i];V.append(v);UV.append(uv0);UV1.append(uv1);C.append(col);Norm.append(normal);Tang.append([*tangent,hand])
   aa={k:builder.add(v,k)for k,v in [('POSITION',V),('NORMAL',Norm),('TANGENT',Tang),('TEXCOORD_0',UV),('TEXCOORD_1',UV1),('COLOR_0',C)]};prim={'attributes':aa,'indices':builder.add(np.arange(len(V)),'index'),'material':material,'mode':4};mi=len(builder.j['meshes']);name=f'W-FG-{number:02d} {role} exact model layer reveal REVIEW';builder.j['meshes'].append({'name':name,'primitives':[prim]});ni=len(builder.j['nodes']);builder.j['nodes'].append({'name':name,'mesh':mi,'extras':{'reviewOnly':True,'basis':'source modeled n=0..0.06 skin, not measured reveal depth'}});builder.j['scenes'][0]['nodes'].append(ni);stats.append({'mesh':mi,'role':role,'triangles':2})
  results.append({'id':f'W/FG/{number:02d}','reveals':stats})
 return results

if __name__=='__main__':
 assert 2.1<Y0<Y1<5.563 and max(x[1]for x in BOXES)<20.3847
 wall=Builder(doc,buf);records=[split_primitive(wall,0,T0,[0.],[0,28]),split_primitive(wall,1,T1,[0.,.06],[0,1,2,3,4,8])]
 reveals=add_layer_reveals(wall);wall_out=DEST/'west-three-upper-gf-wall-v2.glb';wallid=wall.write(wall_out)
 f=FIXTURE.read_bytes();assert hashlib.sha256(f).hexdigest()==EXPECTED_FIXTURE;sz=struct.unpack_from('<I',f,12)[0];fj=json.loads(f[20:20+sz]);fb=f[28+sz:];fixture=Builder(fj,fb)
 frameMat=next(i for i,m in enumerate(fj['materials'])if m['name']=='MAT_Mullions_DarkSteel');glassMat=next(i for i,m in enumerate(fj['materials'])if m['name']=='Glass_dark')
 # Source material/images/descriptors and their original buffer bytes remain exact.
 # No old fixture geometry is active in this separate add-in scene.
 fixture.j['meshes']=[];fixture.j['nodes']=[];fixture.j['scenes']=[{'nodes':[]}];fixture.j['scene']=0
 groups=[]
 for number,box in enumerate(BOXES,3):
  frame,glass,outer,bar=frame_grid(box);roles=[add_graphic_mesh(fixture,f'W-FG-{number:02d} graphic seven-by-three frame REVIEW',frame,frameMat,'frame',box),add_graphic_mesh(fixture,f'W-FG-{number:02d} discrete graphic glass lights REVIEW',glass,glassMat,'glass',box)];groups.append({'id':f'W/FG/{number:02d}','sY':box,'graphicOuterStroke_m':outer,'graphicBarStroke_m':bar,'rows':3,'columns':7,'roles':roles})
 windows_out=DEST/'west-three-upper-gf-glazing-v1.glb';winid=fixture.write(windows_out)
 report={'basis':'05-A existing, PD-D nominal dimensions, 65-D graphical stations, old photo; not surveyed or confirmed actual installed','sourceWallSHA':EXPECTED,'sourceFixtureSHA':EXPECTED_FIXTURE,'wall':wallid,'glazing':winid,'wallSplit':records,'windows':groups,'registerResiduals_m':[.112,.166,.219],'slabClearances_m':[Y0-2.1,5.563-Y1],'reveals':reveals,'depth':'glass and graphic metal plane on existing backing n=0; modeled skin reveal n=0..0.06 only, source UV0 .5 repeats/m extended from outer seam; no unmeasured sash depth or sill geometry','protected':'existing shade source, first bay mesh0p1/mesh1p1, canonical and native untouched; review flag only'}
 out=ROOT/'docs/qa/west-upper-gf-three-windows-2026-12-23';out.mkdir(parents=True,exist_ok=True);(out/'detached-export-proof.json').write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({'wall':wallid,'glazing':winid,'windows':groups,'wallSplit':[{k:v for k,v in r.items()if k!='untouched'}for r in records]},indent=2))
