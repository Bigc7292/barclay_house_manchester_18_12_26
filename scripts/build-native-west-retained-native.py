"""Retarget only exact493 existing-surface west fragments to native original attrs/materials. Keep supplied POSITION+world transforms exactly."""
import argparse,collections,copy,hashlib,json,pathlib,struct,numpy as np
PIN='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03';STRUCT='31150af11612af068789346de1ab6ca314edafe75520a1f2402d4b1ae6c0edd0';sha=lambda b:hashlib.sha256(b).hexdigest()
def parse(p,pin):
 r=p.read_bytes();assert sha(r)==pin;h=struct.unpack_from('<4sIII4s',r);assert h[:3]==(b'glTF',2,len(r)) and h[4]==b'JSON';n=h[3];d=json.loads(r[20:20+n]);bl,bt=struct.unpack_from('<I4s',r,20+n);b=r[n+28:];assert bt==b'BIN\0'and len(b)==bl==d['buffers'][0]['byteLength']and not d.get('extensionsUsed')and not d.get('extensionsRequired')and not any(x.get('uri')for x in d['images']+d['buffers']);return r,d,b,n+28

def ac(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];t=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);return np.ndarray((a['count'],k),t,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',k*t.itemsize),t.itemsize))

def matrix(n):
 if 'matrix'in n:return np.asarray(n['matrix']).reshape(4,4,order='F')
 x,y,z,w=n.get('rotation',[0,0,0,1]);M=np.eye(4);M[:3,:3]=np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w],[2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w],[2*x*z-2*y*w,2*y*z+2*x*w,1-2*x*x-2*y*y]])@np.diag(n.get('scale',[1,1,1]));M[:3,3]=n.get('translation',[0,0,0]);return M

def instances(d):
 def walk(i,T):
  n=d['nodes'][i];M=T@matrix(n)
  if 'mesh'in n:yield i,n['mesh'],M
  for z in n.get('children',[]):yield from walk(z,M)
 for i in d['scenes'][d.get('scene',0)]['nodes']:yield from walk(i,np.eye(4))

def add(d,b,arr,typ):
 arr=np.ascontiguousarray(arr);dt=arr.dtype;ct=5125 if typ=='SCALAR'else 5126;assert dt==np.dtype('<u4'if typ=='SCALAR'else '<f4');b.extend(b'\0'*(-len(b)%4));off=len(b);payload=arr.tobytes();b.extend(payload);v=len(d['bufferViews']);d['bufferViews'].append(dict(buffer=0,byteOffset=off,byteLength=len(payload),target=34963 if typ=='SCALAR'else 34962));a={'bufferView':v,'componentType':ct,'count':len(arr),'type':typ};
 if typ=='SCALAR':a.update(min=[int(arr.min())],max=[int(arr.max())])
 elif typ=='VEC3':a.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
 ai=len(d['accessors']);d['accessors'].append(a);return ai

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--native',type=pathlib.Path,required=True);ap.add_argument('--structural',type=pathlib.Path,required=True);ap.add_argument('--structural-manifest',type=pathlib.Path,required=True);ap.add_argument('--retention-audit',type=pathlib.Path,required=True);ap.add_argument('--outdir',type=pathlib.Path,required=True);a=ap.parse_args();nr,nd,nb,_=parse(a.native,PIN);sr,sd,sb,prefix=parse(a.structural,STRUCT);assert len(sr)==28574012;d=copy.deepcopy(sd);b=bytearray(sb);m=json.loads(a.structural_manifest.read_text());audit=json.loads(a.retention_audit.read_text());assert m['candidateSHA']==STRUCT and audit['nativeSHA']==PIN and len(audit['rows'])==14 and sum(x['triangles']for x in audit['rows'])==493 and audit['jambCapsNewSurfacesExcluded']==252
 nativeInst={mi:(node,T)for node,mi,T in instances(nd)};structInst={node:(mi,T)for node,mi,T in instances(sd)};changes=[];idxOwners=set();maxproj=0.;maxweight=0.;maxattrclamp=0.;maxPotentialUVClamp=0.;maxRound=0.;maxNormalLengthError=0.;maxTangentLengthError=0.;total=0
 for row in audit['rows']:
  assert row['uniqueNativeSourceTriangle']==row['triangles'] and row['ambiguous']==row['noSingleSourceTriangle']==0;asset=m['assets'][{'wall':0,'slab':1,'retained':2}[row['label']]];start=asset['offsets']['nodes'];count=asset['addedCounts']['nodes'];hits=[(ni,mi,T)for ni,(mi,T)in structInst.items()if start<=ni<start+count and sd['nodes'][ni].get('name')==row['node']];assert len(hits)==1;node,mi,T=hits[0];pi=row['primitive'];assert (mi,pi)not in idxOwners;idxOwners.add((mi,pi));frag=sd['meshes'][mi]['primitives'][pi];assert sd['materials'][frag['material']]['name']==row['addInMaterial'];ix=ac(sd,sb,frag['indices']).reshape(-1,3);pos=ac(sd,sb,frag['attributes']['POSITION']);assert len(ix)==row['triangles'];oldmaterial=frag['material'];sources={x['fragmentTriangle']:x for x in row['trianglesDetail']};assert set(sources)==set(range(len(ix)));storage=None;material=None;types=None;rrows=[]
  for o,ids in enumerate(ix):
   source=sources[o];nm,np_,no=(source[k]for k in ['sourceNativeMesh','sourceNativePrimitive','sourceNativeOrdinal']);np0=nd['meshes'][nm]['primitives'][np_];assert np0['material']==source['nativeMaterial'];srcnode,U=nativeInst[nm];assert np.array_equal(U,T), 'source/fragment transform mismatch';nativeids=ac(nd,nb,np0['indices']).reshape(-1,3)[no];A={k:ac(nd,nb,v)[nativeids].astype(float)for k,v in np0['attributes'].items()};ty={k:nd['accessors'][v]['type']for k,v in np0['attributes'].items()};assert all(nd['accessors'][v]['componentType']==5126 and not nd['accessors'][v].get('normalized') and not nd['accessors'][v].get('sparse')for v in np0['attributes'].values());P=A['POSITION'];Q=pos[ids].astype(float);B=np.stack([P[1]-P[0],P[2]-P[0]],axis=1);xy=np.linalg.lstsq(B,(Q-P[0]).T,rcond=None)[0].T;W=np.column_stack([1-xy.sum(1),xy]);res=float(np.max(np.linalg.norm(W@P-Q,axis=1)));ext=max(0.,float(-W.min()),float(W.max()-1));assert res<=1e-5 and ext<=1e-4;wc=np.clip(W,0,1);wc/=wc.sum(1,keepdims=True);maxproj=max(maxproj,res);maxweight=max(maxweight,ext)
   if storage is None:storage={k:[]for k in A};material=np0['material'];types=ty
   assert storage.keys()==A.keys() and types==ty and material==np0['material'];rrow=dict(fragmentOrdinal=o,originalNativeMesh=nm,originalNativePrimitive=np_,originalNativeOrdinal=no,originalNativeNode=srcnode,material=material,localPlaneResidual_m=res,barycentricWeightExcursion=ext,firstVertex=3*o)
   for k,V in A.items():
    if k=='POSITION':z=pos[ids].copy();assert z.dtype==np.float32 # exact supplied position, same native world transform
    elif k in ['NORMAL','TANGENT']:
     assert np.array_equal(V,np.tile(V[0],(3,1)));lengthError=abs(float(np.linalg.norm(V[0,:3]))-1)
     if k=='NORMAL':maxNormalLengthError=max(maxNormalLengthError,lengthError);assert lengthError<1e-6
     else:maxTangentLengthError=max(maxTangentLengthError,lengthError);assert lengthError<3e-5
     if k=='TANGENT':assert V[0,3] in [-1,1]
     z=np.tile(V[0].astype('<f4'),(3,1))
    else:
     exact=W@V;maxPotentialUVClamp=max(maxPotentialUVClamp,float(np.max(np.abs(wc@V-exact))))
     z=exact.astype('<f4');rnd=float(np.max(np.abs(z.astype(float)-exact)));maxRound=max(maxRound,rnd)
     if k=='COLOR_0':
      assert z.min()>=-1e-6 and z.max()<=1+1e-6
      clipped=np.clip(z,0,1);maxattrclamp=max(maxattrclamp,float(np.max(np.abs(clipped-z))));z=clipped
    storage[k].extend(z.tolist())
   rrows.append(rrow)
  assert material in [2,8,12,20,33,34,35,36,37,38]and len(storage['POSITION'])==3*len(ix);new=copy.deepcopy(frag);new['material']=material;new['attributes']={k:add(d,b,np.asarray(z,dtype='<f4'),types[k])for k,z in storage.items()};new['indices']=add(d,b,np.arange(3*len(ix),dtype='<u4').reshape(-1,1),'SCALAR');d['meshes'][mi]['primitives'][pi]=new;total+=len(ix);changes.append(dict(label=row['label'],sourceAddinNode=node,structuralMesh=mi,primitive=pi,triangles=len(ix),oldAddinMaterial=oldmaterial,retargetOriginalNativeMaterial=material,worldTransformExactlyOriginal=True,positionTuplesExact=True,nativeAttributeKeys=sorted(storage),perTriangle=rrows))
 print('PREPACK',total,len(changes),maxattrclamp,maxRound,maxproj,maxweight,maxNormalLengthError,maxTangentLengthError,flush=True);assert total==493 and len(changes)==14 and maxattrclamp<2e-5 and maxRound<2e-6;b.extend(b'\0'*(-len(b)%4));d['buffers'][0]['byteLength']=len(b);j=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*(-len(j)%4);out=struct.pack('<4sII',b'glTF',2,28+len(j)+len(b))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(b),b'BIN\0')+b;h=sha(out);dst=a.outdir/f'native-scene-v3-west-first-bay-retained-native-r1-{h[:12]}.glb';note=a.outdir/'native-west-retained-native-manifest.json';assert a.outdir.is_dir()and not dst.exists()and not note.exists();dst.write_bytes(out);assert sha(a.native.read_bytes())==PIN and sha(a.structural.read_bytes())==STRUCT;pref=28+len(j);report={'status':'NATIVE_WEST_RETAINED_NATIVE_ATTR_MATERIAL_PROOF_ONLY','nativeSourceSHA':PIN,'structuralInputSHA':STRUCT,'structuralInputBytes':len(sr),'candidateSHA':h,'candidateFilename':dst.name,'candidateBytes':len(out),'candidatePrefix':pref,'old196608RangeMargin':196608-pref,'nextBounded64KiBRange':((pref+65535)//65536)*65536,'inputBinPrefixSHA':sha(sb),'inputBinBytes':len(sb),'addedAttributeIndexBytes':len(b)-len(sb),'retargetedFragments':total,'retargetedPrimitiveRoles':len(changes),'untouchedJambCaps':252,'maxLocalPlaneResidual_m':maxproj,'maxBarycentricWeightExcursion':maxweight,'maxActualColorClampDifference':maxattrclamp,'maxAvoidedHypotheticalBarycentricClampDifference':maxPotentialUVClamp,'sourceUVExactAffineNoBarycentricClamp':True,'maxAttributeFloat32Rounding':maxRound,'maxSourceAuthoredNormalLengthError':maxNormalLengthError,'maxSourceAuthoredTangentXYZLengthError':maxTangentLengthError,'officialKhronosValidatorVec3Tolerance':0.00674,'authoredVectorsPreservedWithoutNormalization':True,'allPositionTuplesAndNodeTransformsUnchanged':True,'noRedNoGainNoSDKNoRoute':True,'changes':changes};note.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items()if k!='changes'},indent=2))
if __name__=='__main__':main()
