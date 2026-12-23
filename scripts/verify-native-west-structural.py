"""Independent packed native WEST merge proof, reversible structural only."""
import argparse,collections,copy,hashlib,json,pathlib,struct,numpy as np
sha=lambda b:hashlib.sha256(b).hexdigest()
def load(p,pin):
 r=p.read_bytes();assert sha(r)==pin;magic,ver,total,n,tag=struct.unpack_from('<4sIII4s',r);assert (magic,ver,total,tag)==(b'glTF',2,len(r),b'JSON');d=json.loads(r[20:20+n]);bl,bt=struct.unpack_from('<I4s',r,20+n);assert (bt,bl+n+28)==(b'BIN\0',len(r));b=r[n+28:];assert d['buffers'][0]['byteLength']==len(b)and not d.get('extensionsUsed')and not d.get('extensionsRequired')and not any(z.get('uri')for z in d['buffers']+d.get('images',[]));return r,d,b,n+28

def ac(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];t=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1',5122:'<i2',5120:'i1'}[a['componentType']]);o=v.get('byteOffset',0)+a.get('byteOffset',0);return np.ndarray((a['count'],k),t,buffer=b,offset=o,strides=(v.get('byteStride',k*t.itemsize),t.itemsize))

def matrix(n):
 if 'matrix'in n:return np.asarray(n['matrix']).reshape(4,4,order='F')
 x,y,z,w=n.get('rotation',[0,0,0,1]);M=np.eye(4);M[:3,:3]=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])@np.diag(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M

def instances(d):
 def walk(i,T):
  n=d['nodes'][i];T=T@matrix(n)
  if 'mesh'in n:yield i,n['mesh'],T
  for k in n.get('children',[]):yield from walk(k,T)
 for i in d['scenes'][d.get('scene',0)]['nodes']:yield from walk(i,np.eye(4))

def world(v,T):return (T@np.c_[v,np.ones(len(v))].T).T[:,:3]

def signature(t):return tuple(sorted(map(tuple,np.rint(t*1e6).astype(np.int64))))

def revmaterial(mat,off):
 q=copy.deepcopy(mat);p=q.get('pbrMetallicRoughness',{})
 for k in ['baseColorTexture','metallicRoughnessTexture']:
  if k in p:p[k]['index']-=off['textures']
 for k in ['normalTexture','occlusionTexture','emissiveTexture']:
  if k in q:q[k]['index']-=off['textures']
 return q

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--source',type=pathlib.Path,required=True);ap.add_argument('--candidate',type=pathlib.Path,required=True);ap.add_argument('--manifest',type=pathlib.Path,required=True);ap.add_argument('--inventory',type=pathlib.Path,required=True);ap.add_argument('--standalone',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);a=ap.parse_args();m=json.loads(a.manifest.read_text());inventory=json.loads(a.inventory.read_text());sr,s,sb,_=load(a.source,m['sourceSHA']);cr,c,cb,cp=load(a.candidate,m['candidateSHA']);assert sha(sr)==inventory['nativeSHA']=='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03' and cp==m['candidatePrefix']and len(cr)==m['candidateBytes'];assert cb[:len(sb)]==sb
 for k in ['materials','images','textures','samplers','nodes','accessors','bufferViews']:assert c[k][:len(s[k])]==s[k]
 assert c['asset']==s['asset']and c['scene']==s['scene']and set(c)==set(s);sourceRoots=s['scenes'][s['scene']]['nodes'];newRoots=c['scenes'][c['scene']]['nodes'];assert newRoots==[x for x in sourceRoots if x!=57]+[i for z in m['assets']for i in z['rootNodes']]
 rows={(x['mesh'],x['primitive']):x for x in m['maskGroups']};intended={(x['nativeMesh'],x['nativePrimitive'],x['nativeOrdinal'])for x in inventory['mappingRows']};removed=set();protected=0;activeProtected=set();srcInstances={i:(mi,T)for i,mi,T in instances(s)};candInstances={i:(mi,T)for i,mi,T in instances(c)};assert 57 not in candInstances and srcInstances[57][0]==51
 originalMultiset=collections.Counter();candidateProtectedMultiset=collections.Counter();protected_world_signature=set()
 for mi,(sm,cm) in enumerate(zip(s['meshes'],c['meshes'][:len(s['meshes'])])):
  assert {k:v for k,v in sm.items()if k!='primitives'}=={k:v for k,v in cm.items()if k!='primitives'} and len(sm['primitives'])==len(cm['primitives'])
  for pi,(p,q) in enumerate(zip(sm['primitives'],cm['primitives'])):
   ix=ac(s,sb,p['indices']).reshape(-1,3);j=ac(c,cb,q['indices']).reshape(-1,3);targets=set(rows.get((mi,pi),{}).get('removedOrdinals',[]));removed.update((mi,pi,o)for o in targets);keep=[o for o in range(len(ix))if o not in targets];
   if (mi,pi)==(51,0):assert not keep and p==q and len(ix)==240;continue # entire source active node is deliberately dormant now
   if targets:assert {k:v for k,v in p.items()if k!='indices'}=={k:v for k,v in q.items()if k!='indices'}and np.array_equal(j,ix[keep])
   else:assert p==q and np.array_equal(ix,j)
   attrs=tuple(sorted(p['attributes'].items()));originalMultiset.update((mi,pi,p['material'],attrs,*t)for t in ix[keep]);candidateProtectedMultiset.update((mi,pi,q['material'],attrs,*t)for t in j);protected+=len(j)
 assert removed==intended and len(removed)==1236 and originalMultiset==candidateProtectedMultiset
 # Original active and retained world transforms/triangles exact including every unaffected source tile.
 active0=active1=0
 for node,(mi,T)in srcInstances.items():
  before=s['meshes'][mi]['primitives'];active0+=sum(s['accessors'][p['indices']]['count']//3 for p in before)
  if node==57:continue
  mi2,U=candInstances[node];assert mi==mi2 and np.array_equal(T,U);after=c['meshes'][mi]['primitives'];active1+=sum(c['accessors'][p['indices']]['count']//3 for p in after)
  for pi,p in enumerate(after):
   ids=ac(c,cb,p['indices']).reshape(-1,3);wp=world(ac(c,cb,p['attributes']['POSITION']),U)
   for q in ids:protected_world_signature.add(signature(wp[q]))
 assert active0==155053 and active1==155053-1236
 addCount=0;assetRows=[];newSignatures=collections.Counter();existingDup=0;minarea=float('inf')
 for z in m['assets']:
  path=a.standalone/'public'/z['url'][1:];ar,ad,ab,_=load(path,z['sourceSHA']);off=z['offsets'];bo=z['binStart'];assert cb[bo:bo+len(ab)]==ab and sha(ab)==z['binSHA'];
  for i,v in enumerate(ad.get('bufferViews',[])):
   other=copy.deepcopy(c['bufferViews'][off['bufferViews']+i]);other['byteOffset']-=bo
   if 'byteOffset'not in v and other['byteOffset']==0:other.pop('byteOffset');
   assert other==v
  for i,v in enumerate(ad.get('accessors',[])):
   other=copy.deepcopy(c['accessors'][off['accessors']+i]);other['bufferView']-=off['bufferViews'];assert other==v and np.array_equal(ac(ad,ab,i),ac(c,cb,off['accessors']+i))
  for i,v in enumerate(ad.get('images',[])):
   other=copy.deepcopy(c['images'][off['images']+i]);other['bufferView']-=off['bufferViews'];assert other==v
  for i,v in enumerate(ad.get('samplers',[])):assert c['samplers'][off['samplers']+i]==v
  for i,v in enumerate(ad.get('textures',[])):
   other=copy.deepcopy(c['textures'][off['textures']+i]);other['source']-=off['images'];
   if 'sampler'in other:other['sampler']-=off['samplers']
   assert other==v
  for i,v in enumerate(ad.get('materials',[])):assert revmaterial(c['materials'][off['materials']+i],off)==v
  for i,v in enumerate(ad['nodes']):
   other=copy.deepcopy(c['nodes'][off['nodes']+i]);
   if 'mesh'in other:other['mesh']-=off['meshes']
   if 'children'in other:other['children']=[x-off['nodes']for x in other['children']]
   assert other==v
  ntri=0;worldError=0.;area=float('inf');points=[]
  for node,mi,T in instances(ad):
   M,U=candInstances[off['nodes']+node];assert M==off['meshes']+mi and np.array_equal(T,U);sm=ad['meshes'][mi];cm=c['meshes'][M];assert {k:v for k,v in sm.items()if k!='primitives'}=={k:v for k,v in cm.items()if k!='primitives'}
   for p,q in zip(sm['primitives'],cm['primitives']):
    reverse=copy.deepcopy(q);reverse['attributes']={k:i-off['accessors']for k,i in reverse['attributes'].items()};reverse['indices']-=off['accessors'];reverse['material']-=off['materials'];assert reverse==p
    v=world(ac(ad,ab,p['attributes']['POSITION']),T);w=world(ac(c,cb,q['attributes']['POSITION']),U);ii=ac(ad,ab,p['indices']).reshape(-1,3);jj=ac(c,cb,q['indices']).reshape(-1,3);assert np.array_equal(ii,jj)and np.array_equal(v,w);tri=w[jj];ar=.5*np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1);assert ar.min()>1e-10;area=min(area,float(ar.min()));worldError=max(worldError,float(np.max(np.abs(v-w))));ntri+=len(jj);points.extend(tri.reshape(-1,3))
    for f in tri:
     sig=signature(f);newSignatures[sig]+=1;existingDup+=sig in protected_world_signature
  assert ntri==z['sourceTriangles'];addCount+=ntri;minarea=min(minarea,area);P=np.array(points);A=np.array([-23.23,-15.55]);t=np.array([-24.62,10])-A;t=t/np.linalg.norm(t);n=np.array([-t[1],t[0]]);ss=(P[:,[0,2]]-A)@t;nn=(P[:,[0,2]]-A)@n;assetRows.append(dict(url=z['url'],triangles=ntri,worldMaxError=worldError,minArea=area,worldBoundsLocalS=[float(ss.min()),float(ss.max())],worldBoundsLocalN=[float(nn.min()),float(nn.max())],worldBoundsY=[float(P[:,1].min()),float(P[:,1].max())],allRemappedDescriptorsExact=True,binSliceExact=True))
 assert addCount==1409 and active1+addCount==155226 and len(candInstances)==len(srcInstances)-1+sum(z['addedCounts']['meshes']for z in m['assets'])
 descriptorCount=sum(c['accessors'][p['indices']]['count']//3 for x in c['meshes']for p in x['primitives']);assert descriptorCount==158046
 # Duplicate exact world signatures: no added triangles may match protected native surfaces; inter-addin exact duplicates are reported and hold.
 duplicates=sum(v-1 for v in newSignatures.values()if v>1)
 out={'status':'PASS_NATIVE_WEST_STRUCTURAL_ONLY_APPEARANCE_HOLD'if existingDup==0 and duplicates==0 else 'HOLD_EXACT_DUPLICATE_WORLD_TRIANGLE','sourceSHA':sha(sr),'candidateSHA':sha(cr),'candidateBytes':len(cr),'candidatePrefix':cp,'sourceActiveTriangles':active0,'removedActiveExactly':len(removed),'protectedActiveExact':active1,'addedExactWorldTriangles':addCount,'candidateActiveTriangles':active1+addCount,'descriptorTrianglesIncludingDormant240TrimAndOriginal2580Stair':descriptorCount,'protectedDescriptorsExcludingMaskedAndDormantTrim':protected,'sourceDescriptorTupleMultisetExact':True,'originalBinPrefixAndAllOriginalAttributeImageTextureMaterialDescriptorsExact':True,'node57DormantOnlyOriginalNodeAndMeshPreserved':True,'allFiveAddinRemapsWorldAndSourceDescriptorsExact':True,'newExactDuplicatesWithProtectedNative':existingDup,'newInterAddinExactDuplicates':duplicates,'minAddedWorldTriangleArea':minarea,'assetRegistration':assetRows,'farWestNativeAppearanceHOLD':True,'noRedNoGainNoSDKNoRouteNoProduction':True};assert not a.out.exists();a.out.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out,indent=2))
if __name__=='__main__':main()
