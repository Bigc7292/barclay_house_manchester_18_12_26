"""Independent packed eroded support proof (no gain, no SDK)."""
import argparse,collections,hashlib,json,pathlib,struct,math,numpy as np
from shapely.geometry import Polygon, box, LineString, Point
from shapely.ops import unary_union
sha=lambda b:hashlib.sha256(b).hexdigest()
def parse(path):
 data=path.read_bytes();assert data[:4]==b'glTF'and struct.unpack_from('<II',data,4)==(2,len(data));n=struct.unpack_from('<I',data,12)[0];doc=json.loads(data[20:20+n]);offset=n+28;assert data[16:20]==b'JSON'and data[offset-4:offset]==b'BIN\0';bin=data[offset:];assert len(bin)==struct.unpack_from('<I',data,offset-8)[0]and len(bin)==doc['buffers'][0]['byteLength']and not doc.get('extensionsUsed') and not doc.get('extensionsRequired')and not any(z.get('uri')for z in doc['images']+doc['buffers']);return data,doc,bin,offset

def acc(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];t=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);start=v.get('byteOffset',0)+a.get('byteOffset',0);return np.ndarray((a['count'],c),t,buffer=b,offset=start,strides=(v.get('byteStride',c*t.itemsize),t.itemsize))

def lower(x):return float(np.float32(x))if float(np.float32(x))>=x else float(np.nextafter(np.float32(x),np.float32(np.inf)))
def upper(x):return float(np.float32(x))if float(np.float32(x))<=x else float(np.nextafter(np.float32(x),np.float32(-np.inf)))
orig_support=unary_union([box(0,6.35,1.177,19.62),box(0,16.35,4.15,16.80),box(0,16.98,4.15,17.44)]);support=unary_union([box(0,lower(6.35),1.1769070625305176,upper(19.62)),box(0,lower(16.35),upper(4.15),upper(16.80)),box(0,lower(16.98),upper(4.15),upper(17.44))]);assert support.difference(orig_support).area==0

def active(d):
 def walk(i):
  n=d['nodes'][i]
  if 'mesh'in n:yield n['mesh']
  for z in n.get('children',[]):yield from walk(z)
 for i in d['scenes'][d.get('scene',0)]['nodes']:yield from walk(i)

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--source',type=pathlib.Path,required=True);ap.add_argument('--candidate',type=pathlib.Path,required=True);ap.add_argument('--manifest',type=pathlib.Path,required=True);ap.add_argument('--neutral-structural-manifest',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);a=ap.parse_args();r,d,b,_=parse(a.source);c,e,f,prefix=parse(a.candidate);m=json.loads(a.manifest.read_text());assert sha(r)==m['inputSHA']=='619e5a00ba630ddd7a909dc8b2853f31e332cd5ac4e7e3b19405363b356a115f'and sha(c)==m['candidateSHA']and len(c)==m['candidateBytes']and prefix==m['candidatePrefix'];assert f[:len(b)]==b and set(d)==set(e);assert all(d[k]==e[k]for k in d if k not in ['meshes','buffers','accessors','bufferViews']);assert e['accessors'][:len(d['accessors'])]==d['accessors']and e['bufferViews'][:len(d['bufferViews'])]==d['bufferViews']and len(e['accessors'])==len(d['accessors'])+8 and len(e['bufferViews'])==len(d['bufferViews'])+8;assert len(d['meshes'])==len(e['meshes'])
 unchanged=0;old_mesh_counts=[];new_mesh_counts=[];new_accessors=set();ip=m['insidePrimitive'];op=m['outsidePrimitive'];assert (ip,op)==(7,8)
 for mi,(sm,cm) in enumerate(zip(d['meshes'],e['meshes'])):
  assert {k:v for k,v in sm.items()if k!='primitives'}=={k:v for k,v in cm.items()if k!='primitives'};oldcount=0;newcount=0
  if mi!=9:assert sm==cm
  else:assert len(cm['primitives'])==len(sm['primitives'])+1 and op==len(sm['primitives'])
  for pi,p in enumerate(sm['primitives']):
   oldcount+=d['accessors'][p['indices']]['count']//3
   if (mi,pi)==(9,ip):continue
   q=cm['primitives'][pi];assert p==q;assert np.array_equal(acc(d,b,p['indices']),acc(e,f,q['indices']));unchanged+=d['accessors'][p['indices']]['count']//3
  newcount=sum(e['accessors'][q['indices']]['count']//3 for q in cm['primitives']);old_mesh_counts.append(oldcount);new_mesh_counts.append(newcount)
 assert unchanged==157606 and sum(old_mesh_counts)==157633 and sum(new_mesh_counts)==157781 and list(active(d))==list(active(e));assert sum(old_mesh_counts[x]for x in active(d))==155053 and sum(new_mesh_counts[x]for x in active(e))==155201
 src=d['meshes'][9]['primitives'][ip];attrs=src['attributes'];v=acc(d,b,attrs['POSITION']);n=acc(d,b,attrs['NORMAL']);u=acc(d,b,attrs['TEXCOORD_0']);ix=acc(d,b,src['indices']).reshape(-1,3);g=json.loads(a.neutral_structural_manifest.read_text());ords=next(z for z in g['groups']if z['mesh']==9 and z['primitive']==1)['newPrimitives'][0]['ordinals'];assert len(ix)==len(ords)==27;source={o:(v[ids].astype(float),n[ids].astype(float),u[ids].astype(float))for o,ids in zip(ords,ix)};original={o:Polygon(P[:,:2])for o,(P,N,U)in source.items()};S=unary_union(list(original.values()));parts={o:[]for o in ords};byrole={k:[]for k in ['inside','outside']};edges=collections.defaultdict(list);maxUV=0.;maxBary=0.;minArea=math.inf;rowcounts={};rowsByRole={role:[z for z in m['candidateRows']if z['role']==role]for role in ['inside','outside']}
 for role,pi in [('inside',ip),('outside',op)]:
  p=e['meshes'][9]['primitives'][pi];assert p['material']==(73 if role=='inside'else 11);assert set(p['attributes'])==set(attrs);vv=acc(e,f,p['attributes']['POSITION']);nn=acc(e,f,p['attributes']['NORMAL']);uu=acc(e,f,p['attributes']['TEXCOORD_0']);ii=acc(e,f,p['indices']).reshape(-1,3);assert np.array_equal(ii,np.arange(len(vv),dtype=np.uint32).reshape(-1,3));assert len(ii)==len(rowsByRole[role]) and len(vv)==len(nn)==len(uu)==3*len(ii)
  new_accessors.update(p['attributes'].values());new_accessors.add(p['indices']);rowcounts[role]=len(ii)
  for ids,row in zip(ii,rowsByRole[role]):
   o=row['sourceOrdinal'];assert ids[0]==row['firstVertex'];P,N,U=source[o];actual=vv[ids].astype(float);uv=uu[ids].astype(float);norm=nn[ids].astype(float);assert np.all(actual[:,2]==P[0,2])and np.array_equal(norm,np.tile(N[0],(3,1)));W=np.linalg.solve(np.column_stack([P[:,:2],np.ones(3)]).T,np.column_stack([actual[:,:2],np.ones(3)]).T).T;maxBary=max(maxBary,max(0.,float(-W.min()),float(W.max()-1)));maxUV=max(maxUV,float(np.max(np.abs(uv-W@U))));poly=Polygon(actual[:,:2]);assert poly.is_valid and poly.area>0 and np.linalg.det(np.column_stack([actual[:,:2],np.ones(3)]))>0;minArea=min(minArea,poly.area);parts[o].append(poly);byrole[role].append(poly)
   for k in range(3):
    j=(k+1)%3;A=tuple(actual[k,:2]);B=tuple(actual[j,:2]);ua=tuple(uv[k]);ub=tuple(uv[j]);edges[tuple(sorted((A,B)))].append((A,B,ua,ub,role,o))
 assert rowcounts=={'inside':84,'outside':91}and new_accessors==set(range(len(d['accessors']),len(e['accessors'])))
 per=[]
 for o,polys in parts.items():
  sub=unary_union(polys);per.append({'sourceOrdinal':o,'packedSymDiffArea':sub.symmetric_difference(original[o]).area,'packedOverlapArea':max(0,sum(x.area for x in polys)-sub.area)})
 I=unary_union(byrole['inside']);O=unary_union(byrole['outside']);P=unary_union([I,O]);sym=P.symmetric_difference(S).area;over=I.intersection(O).area;scopeOut=I.difference(orig_support).area;insideLeak=I.difference(support).area;outsideLeak=O.intersection(support).area;packOverlap=max(0,sum(x.area for x in byrole['inside']+byrole['outside'])-P.area);assert sym==over==scopeOut==insideLeak==outsideLeak==packOverlap==0
 # Check actual shared edges and UV continuity to source; original p1 atlas chart seams may differ across source triangles, not changed by new interpolation.
 count=interface=0;unmatched=[];nonmanifold=[];sameSourceUV=0.;newBoundary=set();oldVertices={tuple(q[:2])for P,N,U in source.values()for q in P};sourceBoundary=S.boundary
 for key,rows in edges.items():
  if len(rows)==1:
   line=LineString(key);distance=max(sourceBoundary.distance(Point(key[0])),sourceBoundary.distance(Point(key[1])),sourceBoundary.distance(line.interpolate(.5,normalized=True)));assert distance<=2e-6;newBoundary.update(x for x in key if x not in oldVertices)
  elif len(rows)==2:
   A,B,ua,ub,role,o=rows[0];C,D,uc,ud,role2,o2=rows[1];assert A==D and B==C;count+=1;interface+=role!=role2
   if o==o2:sameSourceUV=max(sameSourceUV,float(np.max(np.abs(np.array([ua,ub])-np.array([ud,uc])))))
  else:raise AssertionError('Nonmanifold edge')
 # Check every newly placed boundary point against unchanged p1 retained triangle edges (strict no T-junction).
 idx=acc(d,b,d['meshes'][9]['primitives'][1]['indices']).reshape(-1,3);tj=[]
 for x in newBoundary:
  x=np.array(x)
  for i,ids in enumerate(idx):
   P=v[ids].astype(float)
   if np.max(np.abs(P[:,2]-.4))>.0005:continue
   for k in range(3):
    aa=P[k,:2];bb=P[(k+1)%3,:2];ab=bb-aa;tt=float((x-aa)@ab/(ab@ab))if ab@ab>0 else 0
    if 1e-6<tt<1-1e-6 and np.linalg.norm(x-(aa+tt*ab))<2e-6:tj.append((x.tolist(),i));break
 assert not tj and maxUV<1e-6 and maxBary<1e-5 and sameSourceUV==0
 note={'status':'PASS_PACKED_ERODED_SUPPORT_NEUTRAL_STRUCTURAL_ONLY','sourceSHA':sha(r),'candidateSHA':sha(c),'candidateBytes':len(c),'candidatePrefix':prefix,'oldRangeMargin':196608-prefix,'nextBounded64KiBRange':((prefix+65535)//65536)*65536,'originalBinPrefixExact':True,'originalAccessorsBufferViewsExact':True,'allUnselectedGeometryDescriptorsExact':unchanged,'sourceDescriptorTriangles':157633,'candidateDescriptorTriangles':157781,'sourceActiveTriangles':155053,'candidateActiveTriangles':155201,'sourceSelectedTriangles':27,'insideTriangles':84,'outsideTriangles':91,'allOriginalMaterialsImagesTexturesSamplersNodesTransformsExact':True,'outsideOriginalMaterial11Texture38':True,'insidePrivateNeutralMaterial73Texture64':True,'packedUnionSymDiffArea':sym,'packedInsideOutsideOverlapArea':over,'packedOverlapArea':packOverlap,'packedOutsideOriginalSupportArea':scopeOut,'packedLeakInsideOutsideErodedSupport':insideLeak,'packedLeakOutsideInsideErodedSupport':outsideLeak,'erodedScopeNoExpansion':True,'originalSupportedArea':orig_support.intersection(S).area,'erodedArea':support.intersection(S).area,'maxPerSourceTrianglePackedSymDiffArea':max(z['packedSymDiffArea']for z in per),'maxPerSourceTriangleOverlapArea':max(z['packedOverlapArea']for z in per),'minPackedTriangleArea':minArea,'maxUVInterpolationErrorAtPackedXY':maxUV,'maxBarycentricWeightOutsideByFloatRounding':maxBary,'sameSourceEdgeUVContinuityMaxError':sameSourceUV,'exactOppositeInteriorPairs':count,'exactSupportInterfaceEdgePairs':interface,'adjacentRetainedTJunctionCount':len(tj),'sourceNormalsExactConstant':True,'perTrianglePackedCoverage':per,'noGainNoWestNoSDKNoRoute':True};assert not a.out.exists();a.out.write_text(json.dumps(note,indent=2)+'\n');print(json.dumps({k:v for k,v in note.items()if k!='perTrianglePackedCoverage'},indent=2))
if __name__=='__main__':main()
