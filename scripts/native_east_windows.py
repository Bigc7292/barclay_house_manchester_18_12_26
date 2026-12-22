# Read-only source patch: build an independent review-only GLB, never write source.
import json, struct, copy, hashlib, sys, numpy as np
from pathlib import Path
from native_east_glb import G,ROOT,D,edge
C=ROOT/'public/stage/plain.glb'
L=[edge(6)[3],edge(7)[3]]; total=sum(L)
fractions=[0.2739562166,0.4167135054,0.5668785219,0.7135918832,0.8632524825]
widths=[.492,.498,.490,.493,.487]
floors=[(1,8.763,2.1,31),(2,12.688,1.65,29),(3,15.978,1.65,29),(4,19.301,1.65,27)]
windows=[dict(floor=f,ref=f'W/F{f}/{first+i:02}',start=total*c-w/2,end=total*c+w/2,sill=top-h,head=top,width=w,height=h,confidence='registered historical width/height' if f<4 else 'F4 width/height inferred from lower schedule and plan/photos') for f,top,h,first in floors for i,(c,w) in enumerate(zip(fractions,widths))]
expected={(37,38,39),(37,39,40),(41,42,43),(41,43,44)}
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def output(doc,b,fn):
 j=json.dumps(doc,separators=(',',':'),ensure_ascii=True).encode(); j+=b' '*((-len(j))%4); b+=b'\0'*((-len(b))%4)
 out=struct.pack('<III',0x46546c67,2,28+len(j)+len(b))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(b),0x004e4942)+b
 fn.write_bytes(out)
class Builder:
 def __init__(self,g=None):
  self.d=copy.deepcopy(g.d) if g else dict(asset={'version':'2.0','generator':'east-return separate review patch'},scene=0,scenes=[{'nodes':[]}],nodes=[],meshes=[],materials=[],buffers=[{'byteLength':0}],bufferViews=[],accessors=[],textures=[],images=[],samplers=[])
  self.b=bytearray(g.b if g else b'')
 def view(self,buf,target=None):
  offset=len(self.b); assert offset%4==0
  self.b.extend(buf); self.b.extend(b'\0'*((-len(buf))%4))
  v=dict(buffer=0,byteOffset=offset,byteLength=len(buf))
  if target:v['target']=target
  self.d['bufferViews'].append(v); return len(self.d['bufferViews'])-1
 def acc(self,a,typ,target=34962,component=5126):
  a=np.asarray(a,dtype='<f4' if component==5126 else '<u4')
  v=self.view(a.tobytes(),target); desc=dict(bufferView=v,componentType=component,count=len(a),type=typ)
  if typ=='VEC3':desc.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
  self.d['accessors'].append(desc);return len(self.d['accessors'])-1
 def material(self,m):
  self.d['materials'].append(m); return len(self.d['materials'])-1
 def copy_material(self,g,idx):
  m=copy.deepcopy(g.d['materials'][idx])
  def walk(x):
   if not isinstance(x,dict): return
   for k,v in x.items():
    if isinstance(v,dict):
     if k.endswith('Texture') and 'index' in v:
      t=copy.deepcopy(g.d['textures'][v['index']]); image=copy.deepcopy(g.d['images'][t['source']]); ov=g.d['bufferViews'][image['bufferView']]; o=ov.get('byteOffset',0); image['bufferView']=self.view(g.b[o:o+ov['byteLength']]); self.d['images'].append(image); t['source']=len(self.d['images'])-1
      if 'sampler' in t:self.d['samplers'].append(copy.deepcopy(g.d['samplers'][t['sampler']]));t['sampler']=len(self.d['samplers'])-1
      self.d['textures'].append(t);v['index']=len(self.d['textures'])-1
     else:walk(v)
  walk(m);return self.material(m)
 def mesh(self,name,attrs,mat,indices=None):
  attrs={k:self.acc(a,{2:'VEC2',3:'VEC3',4:'VEC4'}[np.asarray(a).shape[1]]) for k,a in attrs.items()}
  count=self.d['accessors'][attrs['POSITION']]['count']; inds=np.arange(count,dtype=np.uint32) if indices is None else np.array(indices,np.uint32)
  primitive={'attributes':attrs,'indices':self.acc(inds,'SCALAR',34963,5125),'material':mat}
  self.d['meshes'].append({'name':name,'primitives':[primitive]});self.d['nodes'].append({'name':name,'mesh':len(self.d['meshes'])-1,'extras':{'phase':'isolated drawing-registered review only'}});self.d['scenes'][self.d.get('scene',0)]['nodes'].append(len(self.d['nodes'])-1)
 def finish(self,path):
  self.d['buffers'][0]['byteLength']=len(self.b); output(self.d,bytes(self.b),path)
def cut(poly,axis,value,sgn):
 if not len(poly):return poly
 res=[]
 for p,q in zip(poly,np.roll(poly,-1,axis=0)):
  a=sgn*(p[axis]-value); b=sgn*(q[axis]-value)
  if a>=-1e-10:res.append(p)
  if ((a>1e-10 and b< -1e-10) or (a< -1e-10 and b>1e-10)):res.append(p+(q-p)*(a/(a-b)))
 return np.asarray(res)
def geometry(g):
 node=g.d['nodes'][26]; p=g.d['meshes'][node['mesh']]['primitives'][0]
 tri,idx=g.tri(26,0); oldattrs={k:g.acc(v) for k,v in p['attributes'].items()}; oldattrs['POSITION']=oldattrs['POSITION']@g.mat[26][:3,:3].T+g.mat[26][:3,3]
 keep=np.array([tuple(x) not in expected for x in idx]); assert sum(~keep)==4
 new={k:[] for k in oldattrs}; area=0; total_expected=0
 for e,offset in [(6,0),(7,L[0])]:
  a,t,n,l=edge(e)
  ids=[i for i in np.flatnonzero(~keep) if np.max(np.abs((tri[i][:,[0,2]]-a)@n))<.0005]; assert len(ids)==2
  bounds=[(max(0,w['start']-offset),min(l,w['end']-offset),w['sill'],w['head']) for w in windows if min(l,w['end']-offset)>max(0,w['start']-offset)]
  total_expected+=l*20.281-sum((r-lf)*(hi-lo) for lf,r,lo,hi in bounds)
  xs=sorted({0.,l,*[x for q in bounds for x in q[:2]]}); ys=sorted({-.5,19.781,*[x for q in bounds for x in q[2:]]})
  for ti in ids:
   q=tri[ti]; xy=np.c_[(q[:,[0,2]]-a)@t,q[:,1]]
   # Exact original plane endpoints; snap local grid boundaries to analytic footprint.
   xy[:,0]=np.where(np.abs(xy[:,0])<1e-5,0,np.where(np.abs(xy[:,0]-l)<1e-5,l,xy[:,0])); xy[:,1]=np.where(abs(xy[:,1]-19.781)<1e-5,19.781,xy[:,1])
   bpoly=np.c_[xy,np.eye(3)]
   for x0,x1 in zip(xs,xs[1:]):
    for y0,y1 in zip(ys,ys[1:]):
     xc,yc=(x0+x1)/2,(y0+y1)/2
     if any(lf<xc<r and lo<yc<hi for lf,r,lo,hi in bounds):continue
     poly=bpoly
     for ax,v,sg in [(0,x0,1),(0,x1,-1),(1,y0,1),(1,y1,-1)]:poly=cut(poly,ax,v,sg)
     if len(poly)<3:continue
     for j in range(1,len(poly)-1):
      sub=poly[[0,j,j+1]]; axy=sub[:,:2]; v1=axy[1]-axy[0]; v2=axy[2]-axy[0]; ar=abs(v1[0]*v2[1]-v1[1]*v2[0])/2
      if ar<1e-9:continue
      area+=ar
      for k in oldattrs:new[k].extend((sub[:,2:]@oldattrs[k][idx[ti]]).tolist())
 assert abs(area-total_expected)<1e-6,(area,total_expected)
 return new,idx[keep],area
# Piecewise surface follows both original footprint edges, normal offset continuous at joint.
a0,t0,n0,l0=edge(6);a1,t1,n1,l1=edge(7);nm=(n0+n1)/np.linalg.norm(n0+n1)
def pt(s,y,o):
 if abs(s-l0)<1e-8:v=a1+o*nm
 elif s<l0:v=a0+s*t0+o*n0
 else:v=a1+(s-l0)*t1+o*n1
 return np.array([v[0],y,v[1]])
class Geo:
 def __init__(self):self.p=[];self.n=[];self.uv=[]
 def quad(self,p,flip=False,uv=None):
  for ii in ((0,2,1),(0,3,2)) if flip else ((0,1,2),(0,2,3)):
   q=np.array([p[i] for i in ii]); m=np.cross(q[1]-q[0],q[2]-q[0]); a=np.linalg.norm(m); assert a>1e-10
   self.p.extend(q.tolist());self.n.extend([list(m/a)]*3);self.uv.extend([(uv or [[0,0],[1,0],[1,1],[0,1]])[i] for i in ii])
 def attrs(self,uv=False):return {'POSITION':self.p,'NORMAL':self.n,**({'TEXCOORD_0':self.uv} if uv else {})}
def split(s0,s1):return [(s0,l0),(l0,s1)] if s0<l0<s1 else [(s0,s1)]
def box(g,s0,s1,y0,y1,o0,o1):
 for a,b in split(s0,s1):
  P=lambda s,y,o:pt(s,y,o)
  g.quad([P(a,y0,o1),P(b,y0,o1),P(b,y1,o1),P(a,y1,o1)])
  g.quad([P(b,y0,o0),P(a,y0,o0),P(a,y1,o0),P(b,y1,o0)])
  if a==s0:g.quad([P(a,y0,o0),P(a,y0,o1),P(a,y1,o1),P(a,y1,o0)])
  if b==s1:g.quad([P(b,y0,o1),P(b,y0,o0),P(b,y1,o0),P(b,y1,o1)])
  g.quad([P(a,y1,o1),P(b,y1,o1),P(b,y1,o0),P(a,y1,o0)])
  g.quad([P(a,y0,o0),P(b,y0,o0),P(b,y0,o1),P(a,y0,o1)])
def details():
 reveal,frame,sill,glass=[Geo() for _ in range(4)]
 for w in windows:
  a,b,y,h=w['start'],w['end'],w['sill'],w['head']
  for s in (a,b):
   reveal.quad([pt(s,y,0),pt(s,y,-.11),pt(s,h,-.11),pt(s,h,0)],s==b)
  for x,z in split(a,b):
   reveal.quad([pt(x,h,0),pt(z,h,0),pt(z,h,-.11),pt(x,h,-.11)],True)
   reveal.quad([pt(x,y,0),pt(z,y,0),pt(z,y,-.11),pt(x,y,-.11)])
  for l,r in [(a,a+.036),(b-.036,b)]:box(frame,l,r,y,h,-.11,-.055)
  for lo,hi in [(y,y+.036),(h-.036,h)]:box(frame,a+.036,b-.036,lo,hi,-.11,-.055)
  for i in [1,2]:
   cy=y+(h-y)*i/3
   box(frame,a+.036,b-.036,cy-.015,cy+.015,-.11,-.057)
  for x,z in split(a+.036,b-.036):
   for i in range(3):
    yl=y+(h-y)*i/3+(.036 if i==0 else .015)
    yh=y+(h-y)*(i+1)/3-(.036 if i==2 else .015)
    glass.quad([pt(x,yl,-.108),pt(z,yl,-.108),pt(z,yh,-.108),pt(x,yh,-.108)],uv=[[(x-a-.036)/(b-a-.072),0],[(z-a-.036)/(b-a-.072),0],[(z-a-.036)/(b-a-.072),1],[(x-a-.036)/(b-a-.072),1]])
  # Sill width varies with masonry opening; small projection and drip (inferred).
  box(sill,a-.04,b+.04,y-.065,y-.015,-.07,.045)
 return reveal,frame,sill,glass
def build(src,dest,overlay=False):
 g=G(src); new,keep,area=geometry(g); b=Builder(None if overlay else g)
 if not overlay:
  n=b.d['nodes'][26]; p=b.d['meshes'][n['mesh']]['primitives'][0]
  p['indices']=b.acc(keep.ravel(),'SCALAR',34963,5125)
 m=b.copy_material(g,12) if overlay else 12
 b.mesh('East access south replacement masonry (20 plan-photo supported apertures)',new,m)
 materials=[{'name':'Inferred painted masonry reveal','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[.48,.49,.46,1],'metallicFactor':0,'roughnessFactor':.88}},
 {'name':'Inferred dark satin industrial frame','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[.095,.10,.096,1],'metallicFactor':.24,'roughnessFactor':.57}},
 {'name':'Inferred aged sill stone','doubleSided':True,'pbrMetallicRoughness':{'baseColorFactor':[.43,.43,.38,1],'metallicFactor':0,'roughnessFactor':.9}}]
 geo=details(); names=['East access south window reveals','East access south narrow frames','East access south projecting sills','East access south glazing']
 for i,geom in enumerate(geo):
  mat=b.material(materials[i]) if i<3 else (b.copy_material(g,9) if overlay else 9)
  b.mesh(names[i],geom.attrs(i==3),mat)
 b.finish(dest)
 # verify no degenerate triangles in appended meshes
 q=G(dest); start=0 if overlay else len(g.d['nodes'])
 counts={}
 for i in range(start,len(q.d['nodes'])):
  tr,ids=q.tri(i,0); a=np.linalg.norm(np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]),axis=1)/2
  assert (a>1e-10).all(),(q.d['nodes'][i]['name'],a.min())
  counts[q.d['nodes'][i]['name']]=len(a)
 assert overlay or q.b.startswith(g.b)
 if not overlay:
  assert q.d['accessors'][:len(g.d['accessors'])]==g.d['accessors']
  assert q.d['materials'][:len(g.d['materials'])]==g.d['materials']
 return {'source':str(src),'inputSha256':sha(src),'output':str(dest),'sha256':sha(dest),'triangleCounts':counts,'replacementSurfaceArea_m2':area,'cutoutArea_m2':sum(w['width']*w['height'] for w in windows),'removedOriginalTriangleTriples':[list(x) for x in sorted(expected)],'retainedOriginalTriangles':len(keep),'bytes':dest.stat().st_size}

LOCK={'stage/plain.glb':'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4','stage/plain.ao.bin':'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde','stage/plain.ao.json':'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415','hybrid/project-side-rear-geometry-v4.glb':'a85d704e93474250fdf78dbd1a04035f4ccf1ded20392a2daa53861cfed63e80','hybrid/side-rear-geometry-overlay.glb':'e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806'}
def guard():
 for k,h in LOCK.items(): assert sha(ROOT/'public'/k)==h,k

def run():
 guard()
 canonical=G(C); nativepath=D/'project-side-rear-geometry-v4.glb'; native=G(nativepath)
 ct,ci=canonical.tri(26,0);nt,ni=native.tri(26,0)
 assert np.array_equal(ct,nt) and np.array_equal(ci,ni)
 assert np.array_equal(canonical.mat[26],native.mat[26]) and np.array_equal(native.mat[26],np.eye(4))
 overlaypath=D/'native-east-windows-standalone-reference.glb'
 derivativepath=D/'native-east-windows-review.glb'
 a=build(C,overlaypath,True); b=build(nativepath,derivativepath,False)
 assert a['sha256']=='7dde7ce7f590439ec5b56242bc8453dd62234bd3547fa5878520a609a7aec91f'
 assert b['sha256']=='262b60fd6227b57cd65e40cfc3f31183d50869747852ca3e36ed2cd95507144f'
 q=G(derivativepath);o=G(overlaypath)
 old_count=len(native.d['nodes'])
 assert old_count==59 and q.d['nodes'][:old_count]==native.d['nodes']
 assert q.d['accessors'][:len(native.d['accessors'])]==native.d['accessors']
 assert q.d['bufferViews'][:len(native.d['bufferViews'])]==native.d['bufferViews']
 assert q.d['materials'][:len(native.d['materials'])]==native.d['materials']
 assert q.d['images']==native.d['images'] and q.d['textures']==native.d['textures'] and q.d['samplers']==native.d['samplers']
 assert q.b.startswith(native.b)
 for i,m in enumerate(native.d['meshes']):
  if i!=25:assert q.d['meshes'][i]==m
  else:
   for j,p in enumerate(m['primitives']):
    qp=q.d['meshes'][i]['primitives'][j]
    if j!=0:assert p==qp
    else:assert {k:v for k,v in p.items()if k!='indices'}=={k:v for k,v in qp.items()if k!='indices'}
 retained=q.tri(26,0)[0];ix=[i for i in range(len(nt))if i not in [29,30,31,32]]
 assert np.array_equal(nt[ix],retained)
 same=[]
 for i in range(old_count,len(q.d['nodes'])):
  t,ids=q.tri(i,0);other,_=o.tri(i-old_count,0);assert np.array_equal(t,other)
  assert np.min(np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1))>1e-9
  same.append({'name':q.d['nodes'][i]['name'],'triangles':len(t),'maxPositionDifference':float(np.max(abs(t-other)))})
 assert not q.d.get('extensionsUsed') and not q.d.get('extensionsRequired')
 guard()
 report={'sourceVersion':'252c4517e5b141bf3dd29cc6f89ca5688635904f','scope':'20 east access south narrow openings, only edges6/7','evidence':'2018 301-A/302-A scheme, Window Schedule PD Rev D 21 Feb 2018, actual 2026 right_elevation_and_front_corner photo; F4 sizes inferred; current installation not verified elsewhere','registration':windows,'sourceLocks':LOCK,'nativeSourceBytes':nativepath.stat().st_size,'nativeDerivativeBytes':derivativepath.stat().st_size,'nativeDerivativeSha256':b['sha256'],'standaloneReferenceSha256':a['sha256'],'deltaBytes':derivativepath.stat().st_size-nativepath.stat().st_size,'mask':{'node':26,'mesh':25,'primitive':0,'expectedTriangles':39,'ordinals':[29,30,31,32],'triangleTriples':sorted([list(x)for x in expected])},'retained35TrianglesBitwiseIdentical':True,'binaryPrefixExact':True,'oldNodesMaterialsTexturesImagesAccessorsExact':True,'nativeToStandaloneInputWorldTransformExact':True,'newMeshes':same,'newTriangles':sum(x['triangles']for x in same),'cutoutAreaM2':b['cutoutArea_m2'],'replacementSurfaceAreaM2':b['replacementSurfaceArea_m2'],'noExtensions':True}
 (ROOT/'docs'/'native-east-windows-audit.json').write_text(json.dumps(report,indent=2)+'\n')
 print(json.dumps({k:v for k,v in report.items()if k not in ('registration','sourceLocks')},indent=2))
if __name__=='__main__':run()

