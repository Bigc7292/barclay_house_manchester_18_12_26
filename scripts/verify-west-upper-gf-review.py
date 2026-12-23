"""Independent packed FLOAT32 verification: no renderer, no asset generation."""
from pathlib import Path
import struct,json,hashlib,numpy as np
from shapely.geometry import Polygon,box
from shapely.ops import unary_union
R=Path(__file__).resolve().parents[1];P=R/'public';D=R/'docs/qa/west-upper-gf-three-windows-2026-12-23';proof=json.loads((D/'detached-export-proof.json').read_text())
P0=np.array([-23.23,-15.55]);P1=np.array([-24.62,10.]);U=(P1-P0)/np.linalg.norm(P1-P0);N=np.array([-U[1],U[0]])
boxes=proof['windows'];rect=[box(x['sY'][0],x['sY'][2],x['sY'][1],x['sY'][3])for x in boxes];holes=unary_union(rect)
class GLB:
 def __init__(self,f):
  self.raw=f.read_bytes();magic,v,length=struct.unpack_from('<III',self.raw);assert magic==0x46546c67 and v==2 and length==len(self.raw);n,t=struct.unpack_from('<II',self.raw,12);assert n%4==0 and t==0x4e4f534a;self.j=json.loads(self.raw[20:20+n]);bn,bt=struct.unpack_from('<II',self.raw,20+n);assert bn==len(self.raw)-28-n and bt==0x004e4942;self.b=self.raw[28+n:];assert self.j['buffers'][0]['byteLength']<=len(self.b)
 def acc(self,i):
  a=self.j['accessors'][i];v=self.j['bufferViews'][a['bufferView']];d=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];return np.ndarray((a['count'],n),d,buffer=self.b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',d.itemsize*n),d.itemsize))
 def prim(self,mi,pi):
  p=self.j['meshes'][mi]['primitives'][pi];a={k:self.acc(i)for k,i in p['attributes'].items()};ix=self.acc(p['indices']).reshape(-1,3);assert all(np.isfinite(v).all()for v in a.values()) and all(len(v)==len(a['POSITION'])for v in a.values()) and int(ix.max())<len(a['POSITION']);return p,a,ix
 def sha(self):return hashlib.sha256(self.raw).hexdigest()
def mat(n):
 x,y,z,w=n.get('rotation',[0,0,0,1]);M=np.eye(4);M[:3,:3]=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])@np.diag(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M
def sy(v,T=np.eye(4)):
 w=(T@np.c_[v,np.ones(len(v))].T).T[:,:3];p=w[:,[0,2]]-P0;return np.c_[p@U,w[:,1]],p@N,w
base=GLB(P/'review-west-corner/west-first-bay-wall-apertures-fixture.glb');wall=GLB(P/'review-west-upper-gf/west-three-upper-gf-wall-v2.glb');prev=GLB(P/'review-west-corner/west-corner-registered-fixture-glazing.glb');glass=GLB(P/'review-west-upper-gf/west-three-upper-gf-glazing-v1.glb');assert base.sha()==proof['sourceWallSHA']and prev.sha()==proof['sourceFixtureSHA']and wall.sha()==proof['wall']['sha256']and glass.sha()==proof['glazing']['sha256']
# Exact prefix bytes and unchanged source descriptor/asset identity.
for orig,new in [(base,wall),(prev,glass)]:
 assert new.b[:len(orig.b)]==orig.b
 for k in ['materials','textures','samplers','images']:assert orig.j.get(k)==new.j.get(k),(k,'changed')
 for k in ['accessors','bufferViews']:assert new.j[k][:len(orig.j[k])]==orig.j[k]
for mi in [0,1]:assert wall.j['meshes'][mi]['primitives'][1]==base.j['meshes'][mi]['primitives'][1]
assert wall.j['nodes'][:len(base.j['nodes'])]==base.j['nodes'];assert wall.j['scenes'][0]['nodes'][:len(base.j['scenes'][0]['nodes'])]==base.j['scenes'][0]['nodes']
T0=mat(base.j['nodes'][0])@mat(base.j['nodes'][1]);T1=mat(base.j['nodes'][0])@mat(base.j['nodes'][2])@mat(base.j['nodes'][3]);layers=[]
for rec,T in zip(proof['wallSplit'],[T0,T1]):
 mi=rec['mesh'];p,a,ix=base.prim(mi,0);q,b,jx=wall.prim(mi,0);assert p['material']==q['material'];assert set(a)==set(b)
 for k in a:assert np.array_equal(a[k],b[k][:len(a[k])]),k
 for r in rec['untouched']:assert np.array_equal(ix[r['oldOrdinal']],jx[r['newOrdinal']])
 # Triangulated unchanged source attributes and exact source corners verified.
 oldS,oldN,_=sy(a['POSITION'],T);newS,newN,w=sy(b['POSITION'],T)
 ar=np.linalg.norm(np.cross(w[jx[:,1]]-w[jx[:,0]],w[jx[:,2]]-w[jx[:,0]]),axis=1)/2;assert np.all(ar>1.e-8)
 for n in ([0.]if mi==0 else [0.,.06]):
  oldMask=abs(oldN[ix]-n).max(1)<3e-5;newMask=abs(newN[jx]-n).max(1)<3e-5
  op=unary_union([Polygon(x)for x in oldS[ix[oldMask]]]);np_=unary_union([Polygon(x)for x in newS[jx[newMask]]]);expect=op.difference(holes);err=expect.symmetric_difference(np_).area
  overlap=np_.intersection(holes).area;assert err<.00025 and overlap<.00015,(mi,n,err,overlap)
  layers.append({'mesh':mi,'offset':n,'areaRemoved':op.area-np_.area,'expected':holes.area,'symmetricDifference_m2':err,'holeOverlap_m2':overlap,'minPackedTriangleArea':float(ar.min())})
# All reveal surfaces within exactly modeled .06m side skin depth; no invented depth.
revealCount=0;minRevealArea=1e9
for ni in wall.j['scenes'][0]['nodes'][len(base.j['scenes'][0]['nodes']):]:
 node=wall.j['nodes'][ni];p,a,ix=wall.prim(node['mesh'],0);s,n,v=sy(a['POSITION']);assert n.min()>=-4e-6 and n.max()<=.060004 and s[:,0].min()>=7.185995 and s[:,0].max()<=19.938005 and s[:,1].min()>=2.888748 and s[:,1].max()<=5.258757;cross=np.cross(v[ix[:,1]]-v[ix[:,0]],v[ix[:,2]]-v[ix[:,0]]);ar=np.linalg.norm(cross,axis=1)/2;assert np.all(ar>1e-8);minRevealArea=min(minRevealArea,float(ar.min()));assert np.all(np.einsum('ij,ij->i',cross,a['NORMAL'][ix[:,0]])>0);uv=a['TEXCOORD_0'][ix];uvArea=np.abs((uv[:,1,0]-uv[:,0,0])*(uv[:,2,1]-uv[:,0,1])-(uv[:,1,1]-uv[:,0,1])*(uv[:,2,0]-uv[:,0,0]));assert np.all(uvArea>1e-8);revealCount+=len(ix)
assert revealCount==24
# Packed per-window glass+frame planar partition, no coincident duplicate area.
windows=[]
for i,x in enumerate(boxes):
 regions=[];counts=[]
 for role in x['roles']:
  p,a,ix=glass.prim(role['mesh'],0);s,n,w=sy(a['POSITION']);assert abs(n).max()<4e-6 and np.all(np.isfinite(a['TANGENT']));assert len(ix)==role['triangles'];ar=np.linalg.norm(np.cross(w[ix[:,1]]-w[ix[:,0]],w[ix[:,2]]-w[ix[:,0]]),axis=1)/2;assert np.all(ar>1e-8)
  ps=[Polygon(z)for z in s[ix]];un=unary_union(ps);assert abs(sum(z.area for z in ps)-un.area)<1e-7;regions.append(un);counts.append(len(ix))
 overlap=regions[0].intersection(regions[1]).area;err=unary_union(regions).symmetric_difference(rect[i]).area;assert overlap<1e-7 and err<.00011,(i,err,overlap)
 windows.append({'id':x['id'],'frameTriangles':counts[0],'glassTriangles':counts[1],'lights':counts[1]//2,'planarPartitionError_m2':err,'glassFrameOverlap_m2':overlap})
result={'wallSHA':wall.sha(),'glazingSHA':glass.sha(),'sourcePrefixExact':True,'sourceUntouchedAttributesExact':True,'materialImageBufferExact':True,'layers':layers,'reveals':{'triangles':revealCount,'minimumPackedArea':minRevealArea,'depthMax':.06,'uv0Nondegenerate':True},'groups':windows,'status':'PASS packed geometry; nominal drawing review, no actual browser or survey assertion'}
(D/'packed-independent-qa.json').write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result,indent=2))
