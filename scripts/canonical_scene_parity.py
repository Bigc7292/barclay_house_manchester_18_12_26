"""Offline geometry parity generator for one frozen canonical scene. Uses existing NumPy only.
No app wiring, no new geometry or images, no network. Proof assets not runtime replacements.
"""
import argparse, copy, hashlib, json, struct, sys
from pathlib import Path
import numpy as np
sha=lambda b:hashlib.sha256(b).hexdigest()
ROOT=Path(__file__).resolve().parents[1]
MANIFEST=ROOT/'docs/canonical-scene-manifest.json'
MANIFEST_SEMANTIC_SHA='5eff71894b41130c72d62eacfc87f09402f058d8f0e17e1c96d8ac6958146783'
MATS=('normalTexture','occlusionTexture','emissiveTexture')
PBR=('baseColorTexture','metallicRoughnessTexture')
KEYS=('bufferViews','accessors','images','samplers','textures','materials','meshes','nodes')
FLOOR_GROUPS=[f'F{f}' for f in range(1,5)]
def req(condition,msg):
 if not condition: raise ValueError(msg)
def read(path,expected):
 b=Path(path).read_bytes();req(sha(b)==expected,f'wrong exact input SHA: {path}');return b
def asdoc(b):
 magic,version,n=struct.unpack_from('<III',b,0);req((magic,version,n)==(0x46546c67,2,len(b)),'bad GLB header')
 size,jtyp=struct.unpack_from('<II',b,12);req(jtyp==0x4e4f534a,'bad JSON')
 d=json.loads(b[20:20+size]);blen,bt=struct.unpack_from('<II',b,20+size);bs=b[28+size:];req(bt==0x004e4942 and blen==len(bs),'bad BIN')
 req(not d.get('extensionsUsed') and not d.get('extensionsRequired'),'extensions unsupported')
 req(set(d).issubset({'asset','scene','scenes','buffers',*KEYS}),'unsupported scene metadata')
 req(len(d['buffers'])==1 and d['buffers'][0]['byteLength']==len(bs) and 'uri' not in d['buffers'][0],'embedded buffer required')
 req(all('uri' not in x for x in d.get('images',[])),'external image unsupported')
 req(len(d['scenes'])==1,'single scene only')
 for n in d['nodes']:req(not(set(n)-{'name','mesh','children','translation','rotation','scale','matrix','extras'}),'unsupported node')
 for m in d['meshes']:
  for p in m['primitives']:req(set(p).issubset({'attributes','indices','material','mode'}) and p.get('mode',4)==4,'indexed triangles only')
 return d,bs
def pack(d,bin):
 d=copy.deepcopy(d);d['buffers'][0]['byteLength']=len(bin)
 raw=json.dumps(d,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode();raw+=b' '*((-len(raw))%4)
 return struct.pack('<IIIII',0x46546c67,2,28+len(raw)+len(bin),len(raw),0x4e4f534a)+raw+struct.pack('<II',len(bin),0x004e4942)+bin
def body(d,b,i):
 v=d['bufferViews'][i];o=v.get('byteOffset',0);return b[o:o+v['byteLength']]
def acc(d,b,i):
 a=d['accessors'][i]; v=d['bufferViews'][a['bufferView']]; dt=np.dtype({5126:'<f4',5121:'u1',5123:'<u2',5125:'<u4',5120:'i1',5122:'<i2'}[a['componentType']]); dim={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
 return np.ndarray((a['count'],dim),dt,b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dim*dt.itemsize),dt.itemsize)).copy()
def accinfo(d,b,i):
 a=copy.deepcopy(d['accessors'][i]);a.pop('bufferView'); a.pop('byteOffset',None)
 return {'description':a,'sha256':sha(acc(d,b,i).tobytes())}
def matrefs(m):
 return [x for x in [*(m.get(k) for k in MATS),*(m.get('pbrMetallicRoughness',{}).get(k) for k in PBR)] if x is not None]
def resolvedmat(d,b,i):
 m=copy.deepcopy(d['materials'][i])
 for t in matrefs(m):
  x=d['textures'][t.pop('index')]; im=copy.deepcopy(d['images'][x['source']]);raw=body(d,b,im.pop('bufferView'))
  t['resolved']={'image':im,'sha256':sha(raw),'sampler':d['samplers'][x['sampler']]}
 return m
def matdigest(d,b,i):
 return sha(json.dumps(resolvedmat(d,b,i),sort_keys=True,separators=(',',':'),ensure_ascii=False).encode())
class Builder:
 def __init__(self,asset):
  self.d,self.bin=asdoc(asset);self.bin=bytearray(self.bin)
 def add_bytes(self,data):
  off=len(self.bin);req(off%4==0,'unaligned source');self.bin.extend(data);self.bin.extend(b'\0'*((-len(data))%4));return off
 def clone_acc(self,d,b,i):
  a=copy.deepcopy(d['accessors'][i]);v=copy.deepcopy(d['bufferViews'][a['bufferView']]);raw=body(d,b,a['bufferView']);v['byteOffset']=self.add_bytes(raw);a['bufferView']=len(self.d['bufferViews']);self.d['bufferViews'].append(v);j=len(self.d['accessors']);self.d['accessors'].append(a);return j
 def append(self,asset):
  a,b=asdoc(asset);d=self.d
  offsets={k:len(d.setdefault(k,[])) for k in KEYS};off=self.add_bytes(b)
  for v in a.get('bufferViews',[]):d['bufferViews'].append({**v,'byteOffset':off+v.get('byteOffset',0)})
  for x in a.get('accessors',[]):d['accessors'].append({**x,'bufferView':x['bufferView']+offsets['bufferViews']})
  for x in a.get('images',[]):d['images'].append({**x,'bufferView':x['bufferView']+offsets['bufferViews']})
  for x in a.get('samplers',[]):d['samplers'].append(copy.deepcopy(x))
  for x in a.get('textures',[]):d['textures'].append({**x,'source':x['source']+offsets['images'],'sampler':x['sampler']+offsets['samplers']})
  for x in a.get('materials',[]):
   x=copy.deepcopy(x)
   for t in matrefs(x):t['index']+=offsets['textures']
   d['materials'].append(x)
  for m in a.get('meshes',[]):
   m=copy.deepcopy(m)
   for p in m['primitives']:
    p['indices']+=offsets['accessors'];p['material']+=offsets['materials'];p['attributes']={k:idx+offsets['accessors'] for k,idx in p['attributes'].items()}
   d['meshes'].append(m)
  for n in a.get('nodes',[]):
   n=copy.deepcopy(n)
   if 'mesh'in n:n['mesh']+=offsets['meshes']
   if 'children'in n:n['children']=[i+offsets['nodes'] for i in n['children']]
   d['nodes'].append(n)
  d['scenes'][d.get('scene',0)]['nodes'] += [i+offsets['nodes'] for i in a['scenes'][a.get('scene',0)]['nodes']]
  return offsets
 def mask(self,masks,meshOffset=0):
  removals=[]
  for m in masks:
   i,p=m['mesh']+meshOffset,m['primitive'];old=self.d['meshes'][i]['primitives'][p];a=self.d['accessors'][old['indices']]
   values=acc(self.d,self.bin,old['indices']).reshape(-1,3);req(len(values)==m['expectedTriangles'],'mask cardinality')
   remove=m['triangles'];req(len(set(remove))==len(remove) and all(0<=x<len(values) for x in remove),'invalid mask')
   take=np.ones(len(values),bool);take[remove]=False;kept=values[take].reshape(-1)
   if not len(kept):
    removals.append((i,p));continue
   off=self.add_bytes(kept.tobytes());v={'buffer':0,'byteLength':int(kept.nbytes),'byteOffset':off,'target':34963}
   j=len(self.d['bufferViews']);self.d['bufferViews'].append(v);aa={'bufferView':j,'componentType':a['componentType'],'count':len(kept),'type':'SCALAR','min':[int(kept.min())],'max':[int(kept.max())]}
   old['indices']=len(self.d['accessors']);self.d['accessors'].append(aa)
  for i,p in sorted(removals,reverse=True):self.d['meshes'][i]['primitives'].pop(p)
 def hide(self,name):
  ids=[i for i,n in enumerate(self.d['nodes']) if n['name']==name];req(len(ids)==1,'ambiguous hidden node')
  roots=self.d['scenes'][self.d.get('scene',0)]['nodes'];req(ids[0] in roots,'hidden node not root');roots.remove(ids[0])
 def bytes(self):return pack(self.d,bytes(self.bin))

def matrix(n):
 if 'matrix'in n:return np.array(n['matrix'],dtype=np.float64).reshape(4,4).T
 x,y,z,w=n.get('rotation',[0,0,0,1]);r=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
 mat=np.eye(4);mat[:3,:3]=r*np.array(n.get('scale',[1,1,1]));mat[:3,3]=n.get('translation',[0,0,0]);return mat
def visible(d):
 out={};seen=set()
 def walk(i,parent):
  req(i not in seen,'duplicate node graph');seen.add(i);n=d['nodes'][i];t=parent@matrix(n)
  if 'mesh'in n:out[i]=(n,t,d['meshes'][n['mesh']]['primitives'])
  for c in n.get('children',[]):walk(c,t)
 for i in d['scenes'][d.get('scene',0)]['nodes']:walk(i,np.eye(4))
 return out
def geometry_equal(a,ab,b,bb,allowUV,allowAttrs):
 va,vb=visible(a),visible(b);req(va.keys()==vb.keys(),'visible node set differs')
 report=[];degens=[];total=0
 for i,(n,t,ps) in va.items():
  nn,tt,qq=vb[i];req(n['name']==nn['name'] and np.array_equal(t,tt),'node name/world transform drift')
  req(len(ps)==len(qq),'primitive count drift')
  for pno,(p,q) in enumerate(zip(ps,qq)):
   k=(n['mesh'],pno); pa,qa=p['attributes'],q['attributes'];diffattrs=sorted(set(pa)^set(qa));expected_attrs=sorted(allowAttrs.get(k,[]))
   req(diffattrs==expected_attrs,f'attribute semantic drift mesh {k}: {diffattrs} vs {expected_attrs}')
   pi,qi=acc(a,ab,p['indices']),acc(b,bb,q['indices']);req(np.array_equal(pi,qi) and pi.dtype==qi.dtype,'index bytes drift')
   changed=[]
   for key in set(pa)&set(qa):
    ax,bx=acc(a,ab,pa[key]),acc(b,bb,qa[key]);same=(ax.dtype==bx.dtype and ax.shape==bx.shape and ax.tobytes()==bx.tobytes())
    if not same:
     req(key in allowUV.get(k,[]),f'unknown retained attribute drift {k} {key}');changed.append(key)
    else:req(accinfo(a,ab,pa[key])==accinfo(b,bb,qa[key]),f'attribute descriptor drift {k} {key}')
   req(sorted(changed)==sorted(allowUV.get(k,[])),f'expected UV adapter missing {k}')
   pos=acc(a,ab,pa['POSITION']).astype(np.float64);world=pos@t[:3,:3].T+t[:3,3];idx=pi.reshape(-1,3);tri=world[idx]
   # Source local float coordinates used for exact pre-existing degeneracy set.
   local=pos[idx];area=np.linalg.norm(np.cross(local[:,1]-local[:,0],local[:,2]-local[:,0]),axis=1)/2
   bad=np.flatnonzero(area==0).tolist()
   if bad:degens.append({'node':i,'name':n['name'],'primitive':pno,'ordinals':bad})
   total+=len(idx)
   report.append({'node':i,'mesh':n['mesh'],'name':n['name'],'primitive':pno,'triangleCount':len(idx),'worldTriangleSha256':sha(tri.astype('<f8').tobytes()),'indices':accinfo(a,ab,p['indices']),'position':accinfo(a,ab,pa['POSITION']),'normal':accinfo(a,ab,pa['NORMAL']),'allCanonicalAttributes':{key:accinfo(a,ab,val) for key,val in pa.items()},'allNativeAttributes':{key:accinfo(b,bb,val) for key,val in qa.items()},'allowlistedAttributeDifference':diffattrs+changed,'canonicalMaterial':a['materials'][p['material']]['name'],'canonicalMaterialSha256':matdigest(a,ab,p['material']),'nativeMaterial':b['materials'][q['material']]['name'],'nativeMaterialSha256':matdigest(b,bb,q['material'])})
 return {'triangles':total,'visibleMeshNodes':len(va),'primitives':len(report),'primitiveSnapshot':report,'degenerateLocalFaces':degens}
# Existing frozen native v4 per-primitive material grade adapter, not new topology.
BASE_UV={**{k:['TEXCOORD_0'] for k in [(9,0),(9,1),(15,0),(19,0),(21,0),(29,0),(37,0)]},(34,0):['TEXCOORD_1'],(34,1):['TEXCOORD_1']}
BASE_ATTR={**{k:['COLOR_0','TANGENT'] for k in [(9,0),(9,1),(15,0),(19,0),(21,0),(37,0),(36,0),(40,0),(41,0),(42,0)]},(29,0):['TANGENT'],**{k:['TANGENT'] for k in [(45,0),(46,0),(47,0)]},**{k:['TEXCOORD_1'] for k in [(25,0),(25,1),(25,2)]}}
def build(public,east_native):
 m=json.loads(MANIFEST.read_text());req(sha(json.dumps(m,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode())==MANIFEST_SEMANTIC_SHA,'canonical manifest drift');r=read(ROOT/m['sourceManifest']['path'],m['sourceManifest']['sha256']);review=json.loads(r)
 req(review['retainedOverlay'] is None and review['hideOverlayNames']==m['hiddenBaselineNodes'],'unexpected overlay state')
 req(review['add']==m['addOrder'],'add order or asset hash drift')
 protected={k:read(public/k,h) for k,h in m['protected'].items()}
 c=Builder(protected[m['canonicalBase']]);n=Builder(protected[m['nativeAppearanceSource']]);overlay=protected[m['baselineOverlay']];co=c.append(overlay)
 req(co['meshes']==48 and co['nodes']==54,'baseline overlay offsets')
 # Validate exact native baseline graph and known appearance differences before any canonical mask.
 baseParity=geometry_equal(c.d,c.bin,n.d,n.bin,BASE_UV,BASE_ATTR)
 req(baseParity['triangles']==118858,'unexpected baseline visible triangles')
 for backend in (c,n):
  backend.mask(review['canonicalMasks']);backend.mask(review['overlayMasks'],48)
  for hide in review['hideOverlayNames']:backend.hide(hide)
 east_doc,east_bin=asdoc(read(east_native,m['nativeEastAppearanceSource']['sha256']))
 offsets={}
 for a in review['add']:
  raw=read(public/a['url'].lstrip('/'),a['sha256']);req(len(raw)==a['bytes'],'add byte count mismatch')
  co,no=c.append(raw),n.append(raw);req(co['nodes']==no['nodes'] and co['meshes']==no['meshes'],'geometry ordering drift')
  offsets[a['url']]=(co,no)
  if a['url'].endswith('east-return-overlay.glb'):
   # Reuse only verified UV1 weather projection and compatible material bindings,
   # never native-east geometry as authority.
   d=n.d;wo=no['meshes']
   for i in range(5):
    p=d['meshes'][wo+i]['primitives'][0];q=east_doc['meshes'][east_doc['nodes'][59+i]['mesh']]['primitives'][0]
    req(np.array_equal(acc(d,n.bin,p['indices']),acc(east_doc,east_bin,q['indices'])),'east native index mismatch')
    for k,v in p['attributes'].items():req(acc(d,n.bin,v).tobytes()==acc(east_doc,east_bin,q['attributes'][k]).tobytes(),'east native attribute mismatch '+k)
    if i==0:p['attributes']['TEXCOORD_1']=n.clone_acc(east_doc,east_bin,q['attributes']['TEXCOORD_1']);p['material']=12
    elif i==4:p['material']=9
    else:
     req(resolvedmat(d,n.bin,p['material'])==resolvedmat(east_doc,east_bin,q['material']),'east factor material mismatch')
  if a['url'].endswith('entrance-pillars-review-overlay.glb'):
   for i in range(2):
    mat=n.d['materials'][no['materials']+i];p=n.d['meshes'][no['meshes']]['primitives'][i]
    req(acc(n.d,n.bin,p['attributes']['TEXCOORD_0']).tobytes()==acc(n.d,n.bin,p['attributes']['TEXCOORD_1']).tobytes(),'V3 UV copy mismatch')
    mat['pbrMetallicRoughness']['baseColorFactor']=n.d['materials'][22 if i==0 else 21]['pbrMetallicRoughness']['baseColorFactor']
    mat['pbrMetallicRoughness']['baseColorTexture']['texCoord']=0
 # AB only on frozen four legacy carved stones.
 mm=n.d['materials'][17]; req(mm['name']=='Portland_stone.002','AB material identity')
 owners=[]
 for mi,mesh in enumerate(n.d['meshes']):
  if any(p['material']==17 for p in mesh['primitives']):owners += [x['name'] for x in n.d['nodes'] if x.get('mesh')==mi]
 req(sorted(owners)==sorted(['EntranceLionMask_left','EntranceLionMask_right','HERO_end_RB_cartouche_left','HERO_end_RB_cartouche_right']),'AB owners')
 for x,y in [(22,0),(23,1),(24,2)]:req(n.d['textures'][x]==n.d['textures'][y],'AB alias mismatch')
 mm['pbrMetallicRoughness']['baseColorTexture']['index']=1;mm['pbrMetallicRoughness']['metallicRoughnessTexture']['index']=2;mm.pop('normalTexture')
 # Mesh25 primitive2 fully masked: drop its native UV1 exception.
 attr=dict(BASE_ATTR);attr.pop((25,2))
 east_mesh=offsets['/review-external-first/east-return-overlay.glb'][0]['meshes'];attr[(east_mesh,0)]=['TEXCOORD_1']
 parity=geometry_equal(c.d,c.bin,n.d,n.bin,BASE_UV,attr)
 rear=[x for x in parity['primitiveSnapshot'] if x['name'].startswith(('Rear E9 glass bay','Rear E10 glass bay'))]
 req(len(rear)==24,'rear count mismatch')
 for f in FLOOR_GROUPS:req(sum((' '+f+' ') in x['name'] for x in rear)==6,'rear floor count')
 req(len([x for x in parity['primitiveSnapshot'] if x['name']=='East access south replacement masonry (20 plan-photo supported apertures)'])==1,'east wall missing')
 req(len([x for x in parity['primitiveSnapshot'] if x['name']=='ENTRANCE_PILLARS_REVIEW'])==2,'entrance missing')
 req(len([x for x in parity['primitiveSnapshot'] if x['name']=='BarclayWestFireEscape'])==1,'west duplicate')
 req(len([x for x in parity['primitiveSnapshot'] if x['name'].startswith('East reentrant W-F3-37 ')])==5,'E1 proof missing')
 req(len([x for x in parity['primitiveSnapshot'] if x['name']=='FRONT_REVIEW_WFG10_D40B'])==1,'front WFG10 missing')
 req(len([x for x in parity['primitiveSnapshot'] if x['name']=='Registered upper Zinc coping - review only'])==1,'coping missing')
 added_mat_exceptions={'East access south replacement masonry (20 plan-photo supported apertures)','East access south glazing','ENTRANCE_PILLARS_REVIEW'}
 for x in parity['primitiveSnapshot']:
  if x['node']>=59 and x['name'] not in added_mat_exceptions:req(x['canonicalMaterialSha256']==x['nativeMaterialSha256'],'unexpected material drift on added scope '+x['name'])
 # Canonical additions cannot be silently omitted: count every triangle.
 removed=sum(len(x['triangles']) for x in review['canonicalMasks']+review['overlayMasks'])
 old_escape=2580
 adds=0
 for a in review['add']:
  d,b=asdoc(read(public/a['url'].lstrip('/'),a['sha256']));adds+=sum(d['accessors'][p['indices']]['count']//3 for x in d['meshes'] for p in x['primitives'])
 req(parity['triangles']==baseParity['triangles']-removed-old_escape+adds,'canonical triangle accounting mismatch')
 cb,nb=c.bytes(),n.bytes();cd,ci=asdoc(cb);nd,ni=asdoc(nb)
 after=geometry_equal(cd,ci,nd,ni,BASE_UV,attr);req(after==parity,'serialization parity mismatch')
 report={'manifestSha256':sha(MANIFEST.read_bytes()),'manifestSemanticSha256':MANIFEST_SEMANTIC_SHA,'sourceManifestSha256':sha(r),'canonicalSha256':sha(cb),'nativeSha256':sha(nb),'canonicalBytes':len(cb),'nativeBytes':len(nb),'baseTriangles':baseParity['triangles'],'maskedTriangles':removed,'hiddenWestTriangles':old_escape,'addedTriangles':adds,'featureCounts':m['features'],'geometryParity':parity,'appearanceExceptions':m['appearanceExceptions'],'nativeVisualGate':'HOLD; Three shader/AO not represented in merged proof, no actual Maps render','inputLocks':m['protected']}
 return cb,nb,report
def verify_against_snapshot(cbytes,nbytes,report):
 cd,ci=asdoc(cbytes);nd,ni=asdoc(nbytes);attrs=dict(BASE_ATTR);attrs.pop((25,2));attrs[(55,0)]=['TEXCOORD_1']
 actual=geometry_equal(cd,ci,nd,ni,BASE_UV,attrs)
 req(actual==report['geometryParity'],'geometry/material/attribute snapshot drift')
 req(sha(cbytes)==report['canonicalSha256'] and sha(nbytes)==report['nativeSha256'],'output bytes drift')
 return actual

def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--public',type=Path,required=True);ap.add_argument('--east-native',type=Path,required=True);ap.add_argument('--output',type=Path,required=True);args=ap.parse_args()
 req(not args.output.exists(),'refusing overwrite')
 c,n,r=build(args.public,args.east_native)
 args.output.mkdir(parents=True)
 (args.output/'canonical-scene.glb').write_bytes(c);(args.output/'native-scene-proof.glb').write_bytes(n);(args.output/'canonical-parity-report.json').write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
 print(json.dumps({k:v for k,v in r.items() if k not in ('geometryParity','appearanceExceptions','inputLocks')},indent=2));print('geometry', {k:v for k,v in r['geometryParity'].items() if k!='primitiveSnapshot'})
if __name__=='__main__':main()
