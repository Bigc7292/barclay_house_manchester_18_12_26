"""Read-only exact canonical V3 native 12 red face mapping and west scope audit.
No source mutation, derivative, renderer, Maps or serving changes.
"""
import argparse,hashlib,json,struct,math,collections
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parents[1]
PINS={'plain':'bcced34ac72c3ce9765507455add9436fe5ec754dd4e3654098047e6c2f657b4','native':'6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03','ao':'ff959c8abcf2a8be4dba8c756a497466910bc10296e00b9a5c1892c22810bdde','aoLayout':'a6e212fa08c4d6ff950abc844446fbb6b2220a3447898789b8aecb13bbfee415'}
TARGETS={(9,0):[(8,9),(974,975),(1022,1023),(167,168),(183,184)],(29,0):[(2,3)]}
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(p,pin):
 b=p.read_bytes();assert sha(b)==pin;magic,ver,total,jlen,tag=struct.unpack_from('<4sIII4s',b);assert (magic,ver,total,tag)==(b'glTF',2,len(b),b'JSON');d=json.loads(b[20:20+jlen]);bl,bt=struct.unpack_from('<I4s',b,20+jlen);assert (bt,bl+jlen+28)==(b'BIN\0',len(b));buf=b[28+jlen:];assert d['buffers'][0]['byteLength']==len(buf);return d,buf,len(b),jlen+28

def acc(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5122:'<i2',5120:'i1'}[a['componentType']]);k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',dt.itemsize*k);assert o+(a['count']-1)*stride+dt.itemsize*k<=v.get('byteOffset',0)+v['byteLength'] and o>=v.get('byteOffset',0);return np.ndarray((a['count'],k),dt,buffer=b,offset=o,strides=(stride,dt.itemsize))

def mat(n):
 if 'matrix'in n:return np.array(n['matrix']).reshape(4,4,order='F')
 x,y,z,w=n.get('rotation',[0,0,0,1]);M=np.eye(4);M[:3,:3]=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])@np.diag(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M

def instances(d):
 def walk(i,T):
  n=d['nodes'][i];T=T@mat(n)
  if 'mesh'in n:yield i,n['mesh'],T
  for c in n.get('children',[]):yield from walk(c,T)
 for i in d['scenes'][d.get('scene',0)]['nodes']:yield from walk(i,np.eye(4))

def world(v,T):return (T@np.c_[v,np.ones(len(v))].T).T[:,:3]
def signature(v,scale=1e6):return tuple(sorted(map(tuple,np.rint(v*scale).astype(np.int64))))
def describe(d,b,p):
 out={}
 for k,i in p['attributes'].items():
  a=acc(d,b,i);x=d['accessors'][i];out[k]={'count':len(a),'componentType':x['componentType'],'normalized':x.get('normalized',False),'packedValuesSHA':sha(a.tobytes())}
 return out

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--fixture',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args();assert not a.out.exists();r=a.fixture.resolve();assert r.name.startswith('west-visual-fixture-');sd,sb,sl,sp=load(ROOT/'public/stage/plain.glb',PINS['plain']);nd,nb,nl,nprefix=load(ROOT/'public/hybrid/canonical-review/native-scene-v3-packed.glb',PINS['native']);assert nl==22511836 and nprefix<=196608;assert sha((ROOT/'public/stage/plain.ao.bin').read_bytes())==PINS['ao'];assert sha((ROOT/'public/stage/plain.ao.json').read_bytes())==PINS['aoLayout']
 si=list(instances(sd));ni=list(instances(nd));targets={};rows=[]
 for (mi,pi),pairs in TARGETS.items():
  srcinst=[(n,T)for n,m,T in si if m==mi];assert len(srcinst)==1;n,T=srcinst[0];p=sd['meshes'][mi]['primitives'][pi];pos=acc(sd,sb,p['attributes']['POSITION']);ix=acc(sd,sb,p['indices']).reshape(-1,3);wp=world(pos,T)
  for pair in pairs:
   for t in pair:
    verts=wp[ix[t]];sig=signature(verts);assert sig not in targets;targets[sig]={'sourceNode':n,'sourceMesh':mi,'sourcePrimitive':pi,'sourceOrdinal':t,'triangleLocalVertexIds':ix[t].tolist(),'world':verts,'matches':[]}
 # Independent native absence proof: exact world triangles of the five west
 # fixture add-ins (old retained fragments may coincide with original surfaces).
 manifest=json.loads((r/'candidate/src/three/externalGeometryV3Manifest.json').read_text());west=[x for x in manifest['add']if x['url'].startswith('/review-west-corner/')];assert len(west)==5
 west_signatures=collections.defaultdict(list);west_counts=collections.Counter();west_matches=collections.Counter()
 for entry in west:
  key=entry['url'].rsplit('/',1)[-1];ad,ab,al,aprefix=load(r/'candidate/public'/entry['url'].lstrip('/'),entry['sha256']);assert al==entry['bytes']
  for an,am,AT in instances(ad):
   for prim in ad['meshes'][am]['primitives']:
    pos=acc(ad,ab,prim['attributes']['POSITION']);ix=acc(ad,ab,prim['indices']).reshape(-1,3);wp=world(pos,AT)
    for ids in ix:west_signatures[signature(wp[ids])].append(key);west_counts[key]+=1
 # Search all native instances/primitives globally, not just same mesh names.
 checked=0
 for n,mi,T in ni:
  for pi,p in enumerate(nd['meshes'][mi]['primitives']):
   if p.get('mode',4)!=4:continue
   pos=acc(nd,nb,p['attributes']['POSITION']);ix=acc(nd,nb,p['indices']).reshape(-1,3);wp=world(pos,T)
   for ord,ids in enumerate(ix):
    checked+=1;v=wp[ids];sig=signature(v)
    if sig in west_signatures:west_matches.update(west_signatures[sig])
    if sig not in targets:continue
    target=targets[sig];target['matches'].append({'node':n,'mesh':mi,'primitive':pi,'ordinal':ord,'ids':ids.tolist(),'positionMaxErrorDirect':float(np.max(np.abs(v-target['world']))),'positionMaxErrorMinPermutation':float(max(min(np.linalg.norm(q-r)for r in v)for q in target['world'])),'worldNormal':(np.cross(v[1]-v[0],v[2]-v[0])/np.linalg.norm(np.cross(v[1]-v[0],v[2]-v[0]))).tolist()})
 for target in targets.values():
  assert len(target['matches'])==1;match=target['matches'][0];assert (match['mesh'],match['primitive'],match['ordinal'])==(target['sourceMesh'],target['sourcePrimitive'],target['sourceOrdinal']);assert match['positionMaxErrorDirect']==0 and match['positionMaxErrorMinPermutation']==0;assert match['ids']==target['triangleLocalVertexIds'];target.pop('world');rows.append(target)
 assert len(rows)==12
 attrs=[]
 for (mi,pi),pairs in TARGETS.items():
  s=sd['meshes'][mi]['primitives'][pi];n=nd['meshes'][mi]['primitives'][pi];sa=describe(sd,sb,s);na=describe(nd,nb,n);common={k:{'sameValues':sa[k]['packedValuesSHA']==na[k]['packedValuesSHA'],'source':sa[k],'native':na[k]}for k in sa.keys()&na.keys()};assert common['POSITION']['sameValues'] and common['NORMAL']['sameValues'];sx=acc(sd,sb,s['indices']).reshape(-1,3);nx=acc(nd,nb,n['indices']).reshape(-1,3);assert np.array_equal(sx,nx);sel={t for pair in pairs for t in pair};keep=[i for i in range(len(nx))if i not in sel];reconstructed=np.empty_like(nx);reconstructed[keep]=nx[keep];reconstructed[sorted(sel)]=nx[sorted(sel)];assert np.array_equal(reconstructed,nx)
  attrs.append({'mesh':mi,'primitive':pi,'sourceTriangles':len(sx),'retainedNativeTriangles':len(keep),'selectedNativeTriangles':len(sel),'nativeIndexValuesExactSource':True,'reconstructedNativeIndexExact':True,'commonAttributes':common,'sourceOnlyAttributes':sorted(sa.keys()-na.keys()),'nativeOnlyAttributes':sorted(na.keys()-sa.keys()),'sourceMaterial':sd['materials'][s['material']],'nativeMaterial':nd['materials'][n['material']],'nativeMaterialIndex':n['material']})
 # Native currently does not contain reviewed west case asset/material/addin identities.
 manifest=json.loads((r/'candidate/src/three/externalGeometryV3Manifest.json').read_text());west=[x for x in manifest['add']if x['url'].startswith('/review-west-corner/')];assert len(west)==5;names=[x.get('name','')for x in nd['materials']]+[x.get('name','')for x in nd['nodes']]+[x.get('name','')for x in nd['meshes']];tokens=['west first-bay review','west first-bay raised trim review','west-corner-registered','west corner retained','west-corner-safe-raised','west first bay','west-corner'];found=[n for n in names if any(k in n.lower()for k in tokens)];assert not found
 # Explicit prior native western wall target remains original material: generic canal/render.
 westrow=[]
 for mi,ords in [(25,[31,32]),(34,[48,49])]:
  p=nd['meshes'][mi]['primitives'][0];matn=nd['materials'][p['material']];assert not any('west first-bay' in x.get('name','').lower()for x in nd['materials']);westrow.append({'mesh':mi,'primitive':0,'sourceOrdinals':ords,'nativeMaterialIndex':p['material'],'nativeMaterialName':matn.get('name'),'nativeMaterial':matn})
 out={'status':'READ_ONLY_NATIVE_MAPPING_PASS_SCOPE_AND_APPEARANCE_HOLD','canonicalStandaloneSHA':PINS['plain'],'standaloneAO_SHA':PINS['ao'],'nativeSHA':PINS['native'],'nativeByteLength':nl,'nativeJSONBINPrefixBytes':nprefix,'nativeRangeBytes':196608,'nativePrefixMargin':196608-nprefix,'nativeMeshes':len(nd['meshes']),'nativePrimitives':sum(len(m['primitives'])for m in nd['meshes']),'nativeWorldTrianglesGloballyChecked':checked,'signatureQuantizationMeters':1e-6,'all12UniqueExactWorldMatches':True,'all12NativeTriangleOrdinalAndWindingExactSource':True,'rows':rows,'attributeParity':attrs,'westStandaloneAddins':west,'nativeWestReviewNamesFound':found,'nativeWestOriginalWallTargets':westrow,'westAddinWorldTriangleOverlap':{k:{'fixtureTriangles':v,'nativeExactSignatureMatches':west_matches[k]}for k,v in west_counts.items()},'nativeDescriptorTriangleTotal':sum(nd['accessors'][p['indices']]['count']//3 for m in nd['meshes']for p in m['primitives']),'nativeUnreferencedMeshes':[{'mesh':i,'name':nd['meshes'][i].get('name'),'triangles':sum(nd['accessors'][p['indices']]['count']//3 for p in nd['meshes'][i]['primitives'])}for i in sorted(set(range(len(nd['meshes'])))-{m for _,m,_ in ni})],'westReviewAlreadyInNative':False,'nativeAppearanceEquivalentStandalone':False,'nextGate':'Separate red-only native derivative after approval: index partition native existing primitives, exact native attrs and texture descriptors unchanged, native-specific bounded albedo calibration and transport exact bytes; separate west combined geometry/appearance derivative required, no silent mix. No Maps or production.'}
 a.out.write_text(json.dumps(out,indent=2));print(json.dumps({k:v for k,v in out.items()if k not in ('rows','attributeParity')},indent=2));print(json.dumps(attrs,indent=2))
if __name__=='__main__':main()

