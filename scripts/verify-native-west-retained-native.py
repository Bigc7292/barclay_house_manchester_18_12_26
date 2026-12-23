"""Independent packed native 493 retained-fragment attribute/material/geometry audit."""
import argparse,collections,hashlib,json,pathlib,struct,numpy as np
sha=lambda b:hashlib.sha256(b).hexdigest()
def glb(path,expect):
 r=path.read_bytes();assert sha(r)==expect and r[:4]==b'glTF' and int.from_bytes(r[4:8],'little')==2 and int.from_bytes(r[8:12],'little')==len(r);n=int.from_bytes(r[12:16],'little');d=json.loads(r[20:20+n]);b=r[28+n:];assert r[16:20]==b'JSON' and r[24+n:28+n]==b'BIN\0' and d['buffers'][0]['byteLength']==len(b) and len(b)==int.from_bytes(r[20+n:24+n],'little');assert not d.get('extensionsUsed')and not d.get('extensionsRequired')and not any(x.get('uri')for x in d['images']+d['buffers']);return r,d,b,n+28

def acc(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']];dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);size=dt.itemsize*k;offset=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',size);assert offset+(a['count']-1)*stride+size<=v.get('byteOffset',0)+v['byteLength'];return np.ndarray((a['count'],k),dt,buffer=b,offset=offset,strides=(stride,dt.itemsize))

def transforms(d):
 def walk(i,T):
  n=d['nodes'][i]
  if 'matrix'in n:M=np.asarray(n['matrix']).reshape(4,4,order='F')
  else:
   x,y,z,w=n.get('rotation',[0,0,0,1]);M=np.eye(4);M[:3,:3]=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*n.get('scale',[1,1,1]);M[:3,3]=n.get('translation',[0,0,0])
  U=T@M
  if 'mesh'in n:yield i,n['mesh'],U
  for k in n.get('children',[]):yield from walk(k,U)
 for i in d['scenes'][d.get('scene',0)]['nodes']:yield from walk(i,np.eye(4))

def barycentric(p,tri):
 e1=tri[1]-tri[0];e2=tri[2]-tri[0];v=p-tri[0];a=e1@e1;b=e1@e2;c=e2@e2;den=a*c-b*b;assert den>1e-18;d=v@e1;e=v@e2;y=(c*d-b*e)/den;z=(a*e-b*d)/den;return np.column_stack([1-y-z,y,z])

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--native',type=pathlib.Path,required=True);ap.add_argument('--structural',type=pathlib.Path,required=True);ap.add_argument('--candidate',type=pathlib.Path,required=True);ap.add_argument('--manifest',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);a=ap.parse_args();m=json.loads(a.manifest.read_text());nr,nd,nb,_=glb(a.native,m['nativeSourceSHA']);sr,sd,sb,_=glb(a.structural,m['structuralInputSHA']);cr,cd,cb,pref=glb(a.candidate,m['candidateSHA']);assert sha(nr)=='6910f02cff4c4cc11f48f7397b20565db26cd0ba5b07e37664b50d7eee1e9e03'and sha(sr)=='31150af11612af068789346de1ab6ca314edafe75520a1f2402d4b1ae6c0edd0'and sha(cr)=='188295a45c7cb5ee32010835877cfb4001655b93788cdbf6110dd7893f5812e5'and len(cr)==m['candidateBytes']and pref==m['candidatePrefix'];assert cb[:len(sb)]==sb and sb[:len(nb)]==nb;assert set(sd)==set(cd) and all(sd[k]==cd[k]for k in sd if k not in ['meshes','buffers','accessors','bufferViews']);assert cd['accessors'][:len(sd['accessors'])]==sd['accessors'] and cd['bufferViews'][:len(sd['bufferViews'])]==sd['bufferViews'];assert len(sd['meshes'])==len(cd['meshes'])
 change={(z['structuralMesh'],z['primitive']):z for z in m['changes']};assert len(change)==14 and sum(z['triangles']for z in change.values())==493;nativeT={mi:(node,T)for node,mi,T in transforms(nd)};structT={mi:(node,T)for node,mi,T in transforms(sd)};candidateT={mi:(node,T)for node,mi,T in transforms(cd)};assert set(structT)==set(candidateT)and all(structT[k][0]==candidateT[k][0] and np.array_equal(structT[k][1],candidateT[k][1])for k in structT)
 protected=0;changed=0;geomCounts=[];errors=collections.defaultdict(float);perMaterial=collections.Counter();seamPairs=0;seamError=collections.defaultdict(float);roleQA=[];usedAccessors=set();minarea=float('inf')
 for mi,(sm,cm)in enumerate(zip(sd['meshes'],cd['meshes'])):
  assert {k:v for k,v in sm.items()if k!='primitives'}=={k:v for k,v in cm.items()if k!='primitives'}and len(sm['primitives'])==len(cm['primitives']);count=0
  for pi,(p,q)in enumerate(zip(sm['primitives'],cm['primitives'])):
   ix=acc(sd,sb,p['indices']).reshape(-1,3);jx=acc(cd,cb,q['indices']).reshape(-1,3);assert len(ix)==len(jx);count+=len(ix);P=acc(sd,sb,p['attributes']['POSITION']);Q=acc(cd,cb,q['attributes']['POSITION']);assert np.array_equal(P[ix],Q[jx]);assert P[ix].tobytes()==Q[jx].tobytes() # exact supplied positions incl sign-zero
   if (mi,pi)not in change:
    assert p==q and np.array_equal(ix,jx);protected+=len(ix);continue
   z=change[mi,pi];assert len(ix)==z['triangles'];assert q['material']==z['retargetOriginalNativeMaterial'] and p['material']==z['oldAddinMaterial'];assert q['material']<len(nd['materials'])and cd['materials'][q['material']]==nd['materials'][q['material']];assert {k:v for k,v in p.items()if k not in ['attributes','indices','material']}=={k:v for k,v in q.items()if k not in ['attributes','indices','material']};assert sorted(q['attributes'])==z['nativeAttributeKeys'];usedAccessors.update(q['attributes'].values());usedAccessors.add(q['indices']);assert np.array_equal(jx,np.arange(len(jx)*3,dtype=np.uint32).reshape(-1,3));assert structT[mi][0]==z['sourceAddinNode'];local=collections.defaultdict(list);roleErrors=collections.defaultdict(float)
   attrs={k:acc(cd,cb,v)for k,v in q['attributes'].items()};
   for i,row in enumerate(z['perTriangle']):
    assert i==row['fragmentOrdinal']and jx[i,0]==row['firstVertex'];nm,np_,no=[row[k]for k in ['originalNativeMesh','originalNativePrimitive','originalNativeOrdinal']];p0=nd['meshes'][nm]['primitives'][np_];assert q['material']==p0['material']==row['material'];assert nativeT[nm][0]==row['originalNativeNode']and np.array_equal(nativeT[nm][1],structT[mi][1]);ident=acc(nd,nb,p0['indices']).reshape(-1,3)[no];orig={k:acc(nd,nb,v)[ident]for k,v in p0['attributes'].items()};assert attrs.keys()==orig.keys();actual=Q[jx[i]].astype(float);W=barycentric(actual,orig['POSITION'].astype(float));dist=float(np.max(np.linalg.norm(W@orig['POSITION'].astype(float)-actual,axis=1)));assert dist<=1e-5 and W.min()>=-1e-4 and W.max()<=1+1e-4;area=.5*float(np.linalg.norm(np.cross(actual[1]-actual[0],actual[2]-actual[0])));assert area>1e-10;minarea=min(minarea,area);expected={}
    for k,V in orig.items():
     attr=cd['accessors'][q['attributes'][k]];native=nd['accessors'][p0['attributes'][k]];assert attr['componentType']==native['componentType']==5126 and attr['type']==native['type']and not attr.get('normalized')and not native.get('normalized');real=attrs[k][jx[i]]
     if k=='POSITION':continue
     if k in ['NORMAL','TANGENT']:
      exp=np.tile(V[0],(3,1));assert V.tobytes()==exp.tobytes() and real.tobytes()==exp.tobytes();expected[k]=exp.astype(float)
     else:
      exp=W@V.astype(float);expected[k]=exp;error=float(np.max(np.abs(real.astype(float)-exp)));errors[k]=max(errors[k],error);roleErrors[k]=max(roleErrors[k],error);assert error<1e-6
      if k=='COLOR_0':assert real.min()>=0 and real.max()<=1
    for ii,x in enumerate(actual):local[tuple(x)].append({k:(attrs[k][jx[i,ii]].astype(float),v[ii])for k,v in expected.items()})
   for key,vals in local.items():
    if len(vals)<2:continue
    for other in vals[1:]:
     for k in ['TEXCOORD_0','TEXCOORD_1','COLOR_0','NORMAL','TANGENT']:
      if k not in vals[0]:continue
      actualDelta=vals[0][k][0]-other[k][0];expectedDelta=vals[0][k][1]-other[k][1];err=float(np.max(np.abs(actualDelta-expectedDelta)));seamError[k]=max(seamError[k],err);assert err<2e-6
     seamPairs+=1
   roleQA.append(dict(mesh=mi,primitive=pi,triangles=len(ix),originalNativeMaterial=q['material'],exactPositionTupleBytes=True,sourceWorldTransformExact=True,maximumIndependentAttrError=roleErrors));changed+=len(ix);perMaterial[q['material']]+=len(ix)
  geomCounts.append(count)
 assert changed==493 and protected==158046-493 and sum(geomCounts)==158046 and sum(geomCounts[k]for k in candidateT)==155226;assert usedAccessors==set(range(len(sd['accessors']),len(cd['accessors'])))
 note={'status':'PASS_NATIVE_WEST_493_RETAINED_ATTR_MATERIAL_POSITION_TUPLES_ONLY_APPEARANCE_HOLD','nativeSourceSHA':sha(nr),'structuralInputSHA':sha(sr),'candidateSHA':sha(cr),'candidateBytes':len(cr),'candidatePrefix':pref,'oldRangeMargin':196608-pref,'nextBoundedRange64KiB':((pref+65535)//65536)*65536,'nativeAndStructuralOriginalBinPrefixesExact':True,'allOriginalDescriptorsExcept14RetainedPrimitiveAttributeIndexMaterialRefsExact':True,'allSourceAndCandidateNodeWorldTransformsExact':True,'all158046DescriptorTrianglePositionTupleBytesExact':True,'155226ActiveTrianglesExact':True,'retargeted493FragmentsExact':changed,'retargetedPrimitiveRoles':len(change),'protectedOtherDescriptorTrianglesExact':protected,'all252JambCapsUnchanged':True,'allOtherNewTargetGeometryUnchanged':True,'sourceMaterialCounts':perMaterial,'constantAuthoredNormalAndTangentBitsExact':True,'independentNativeAffineAttrMaxError':errors,'samePositionSeamPairChecks':seamPairs,'seamDifferenceVersusOriginalNativeAffineMaxError':seamError,'minimumRetainedFragmentArea':minarea,'roleQA':roleQA,'nativeVisualSDKParityNotProved':True,'noGainNoRedNoRouteNoProduction':True};assert not a.out.exists();a.out.write_text(json.dumps(note,indent=2)+'\n');print(json.dumps({k:v for k,v in note.items()if k!='roleQA'},indent=2))
if __name__=='__main__':main()
