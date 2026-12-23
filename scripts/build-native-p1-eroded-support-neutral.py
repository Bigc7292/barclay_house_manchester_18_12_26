"""Neutral exact coplanar p1 support split; hold if packed precision or scope invalid."""
import argparse,collections,copy,hashlib,json,pathlib,struct,math,numpy as np
from shapely.geometry import Polygon,box,Point,LineString
from shapely.ops import unary_union
from shapely import constrained_delaunay_triangles
PIN='619e5a00ba630ddd7a909dc8b2853f31e332cd5ac4e7e3b19405363b356a115f';sha=lambda b:hashlib.sha256(b).hexdigest(); ORIGINAL_SUPPORT=unary_union([box(0,6.35,1.177,19.62),box(0,16.35,4.15,16.80),box(0,16.98,4.15,17.44)])
def inward_low(x):
 q=np.float32(x);return float(np.nextafter(q,np.float32(np.inf)))if float(q)<x else float(q)
def inward_high(x):
 q=np.float32(x);return float(np.nextafter(q,np.float32(-np.inf)))if float(q)>x else float(q)
SNAPPED_X=1.1769070625305176
SUPPORT=unary_union([box(0,inward_low(6.35),SNAPPED_X,inward_high(19.62)),box(0,inward_low(16.35),inward_high(4.15),inward_high(16.80)),box(0,inward_low(16.98),inward_high(4.15),inward_high(17.44))])
assert SUPPORT.difference(ORIGINAL_SUPPORT).area<1e-12
def glb(p):
 raw=p.read_bytes();n=struct.unpack_from('<I',raw,12)[0];assert raw[:4]==b'glTF'and len(raw)==struct.unpack_from('<I',raw,8)[0]and raw[16:20]==b'JSON'and raw[24+n:28+n]==b'BIN\0';d=json.loads(raw[20:20+n]);b=raw[28+n:];assert d['buffers'][0]['byteLength']==len(b);return raw,d,b,28+n

def ac(d,b,i):
 a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];t=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']]);return np.ndarray((a['count'],k),t,buffer=b,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',k*t.itemsize),t.itemsize))

def add(d,b,arr,kind):
 arr=np.ascontiguousarray(arr);dt=arr.dtype;target=34963 if kind=='SCALAR'else 34962;ct=5125 if kind=='SCALAR'else 5126;assert dt==np.dtype('<u4'if kind=='SCALAR'else '<f4');b.extend(b'\0'*(-len(b)%4));off=len(b);raw=arr.tobytes();b.extend(raw);vi=len(d['bufferViews']);d['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(raw),'target':target});a={'bufferView':vi,'componentType':ct,'count':len(arr),'type':kind}
 if kind=='SCALAR':a.update(min=[int(arr.min())],max=[int(arr.max())])
 elif kind=='VEC3':a.update(min=arr.min(0).tolist(),max=arr.max(0).tolist())
 ai=len(d['accessors']);d['accessors'].append(a);return ai

def polys(geom):
 if geom.is_empty:return []
 if geom.geom_type=='Polygon':return [geom]
 if hasattr(geom,'geoms'):return [p for g in geom.geoms for p in polys(g)]
 return []

def det(a):return float(np.linalg.det(np.column_stack([a,np.ones(3)])))

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--private',type=pathlib.Path,required=True);ap.add_argument('--neutral-structural-manifest',type=pathlib.Path,required=True);ap.add_argument('--outdir',type=pathlib.Path,required=True);a=ap.parse_args();r,d,b,prefix=glb(a.private);assert sha(r)==PIN and len(r)==23463032;old=copy.deepcopy(d);m=json.loads(a.neutral_structural_manifest.read_text());group=next(x for x in m['groups'] if x['mesh']==9 and x['primitive']==1)['newPrimitives'][0];pi=group['candidatePrimitive'];assert pi==7;src=d['meshes'][9]['primitives'][pi];assert src['material']==73 and d['materials'][73]['pbrMetallicRoughness']['baseColorTexture']['index']==64 and d['materials'][11]['pbrMetallicRoughness']['baseColorTexture']['index']==38;assert set(src['attributes'])=={'POSITION','NORMAL','TEXCOORD_0'}
 v=ac(d,b,src['attributes']['POSITION']);n=ac(d,b,src['attributes']['NORMAL']);u=ac(d,b,src['attributes']['TEXCOORD_0']);ix=ac(d,b,src['indices']).reshape(-1,3);assert len(ix)==27 and np.all(v[ix][:,:,2]==np.float32(.4)) and np.array_equal(np.unique(n[ix].reshape(-1,3),axis=0),np.array([[0.,0.,1.]]))
 storage={role:{k:[]for k in src['attributes']}for role in ['inside','outside']};sourcePolys=[];packedByRole={'inside':[],'outside':[]};doubleByRole={'inside':[],'outside':[]};qa=[];minArea=math.inf;maxUV=0.;maxXY=0.;edgeRows=[];sourceTriangles=[];candidateRows=[]
 for ord,ids in zip(group['ordinals'],ix):
  V=v[ids].astype(float);N=n[ids].astype(float);U=u[ids].astype(float);xy=V[:,:2];orig=Polygon(xy);assert orig.is_valid and orig.area>1e-10 and det(xy)>0;sourcePolys.append(orig);sourceTriangles.append((ord,xy));A=np.column_stack([xy,np.ones(3)]);inv=np.linalg.inv(A);regions={'inside':orig.intersection(SUPPORT),'outside':orig.difference(SUPPORT)};localPolys=[];localPacked=[];counts={};rows=[]
  assert abs(sum(z.area for z in regions.values())-orig.area)<1e-9
  for role,geom in regions.items():
   counts[role]=0
   for poly in polys(geom):
    assert poly.area>1e-12
    for tri in constrained_delaunay_triangles(poly).geoms:
     assert tri.area>1e-12 and poly.covers(tri);xx=np.asarray(tri.exterior.coords)[:-1];assert len(xx)==3
     if det(xx)<0:xx=xx[::-1]
     # Float32 coordinates are shared across same geometric intersections; original z fixed exactly.
     packedxy=xx.astype('<f4').astype(float);W=np.column_stack([xx,np.ones(3)])@inv;assert np.min(W)>-1e-8 and np.max(W)<1+1e-8;packedW=np.column_stack([packedxy,np.ones(3)])@inv
     packedV=np.column_stack([packedxy,np.full(3,V[0,2])]).astype('<f4');packedU=(W@U).astype('<f4');packedN=(W@N).astype('<f4');assert np.array_equal(packedN,np.tile(np.array([0.,0.,1.],dtype='<f4'),(3,1)))
     ppoly=Polygon(packedV[:,:2].astype(float));assert ppoly.is_valid and det(packedV[:,:2])>0 and ppoly.area>1e-11
     maxUV=max(maxUV,float(np.max(np.abs(packedU.astype(float)-packedW@U))));maxXY=max(maxXY,float(np.max(np.abs(packedxy-xx))));minArea=min(minArea,ppoly.area);assert maxUV<1e-6
     row={'sourceOrdinal':ord,'role':role,'firstVertex':len(storage[role]['POSITION']),'doubleArea':tri.area,'packedArea':ppoly.area};candidateRows.append(row);rows.append(row);counts[role]+=1
     for k,z in [('POSITION',packedV),('NORMAL',packedN),('TEXCOORD_0',packedU)]:storage[role][k].extend(z.tolist())
     localPolys.append(tri);localPacked.append(ppoly);doubleByRole[role].append(tri);packedByRole[role].append(ppoly)
     for i in range(3):
      aa=tuple(packedxy[i]);bb=tuple(packedxy[(i+1)%3]);edgeRows.append((aa,bb,role,ord))
  exactunion=unary_union(localPolys);packunion=unary_union(localPacked);assert exactunion.symmetric_difference(orig).area<1e-9 and abs(sum(q.area for q in localPolys)-orig.area)<1e-9
  qa.append({'ordinal':ord,'sourceArea':orig.area,'insideDoubleArea':regions['inside'].area,'outsideDoubleArea':regions['outside'].area,'triangles':counts,'analyticSymDiffArea':exactunion.symmetric_difference(orig).area,'packedSymDiffArea':packunion.symmetric_difference(orig).area,'packedOverlapArea':max(0,sum(q.area for q in localPacked)-packunion.area)})
 S=unary_union(sourcePolys);D=unary_union(doubleByRole['inside']+doubleByRole['outside']);I=unary_union(packedByRole['inside']);O=unary_union(packedByRole['outside']);P=unary_union([I,O]);assert abs(sum(z.area for z in sourcePolys)-S.area)<1e-8;analytic=D.symmetric_difference(S).area;assert analytic<1e-8;insideLeak=I.difference(SUPPORT).area;outsideLeak=O.intersection(SUPPORT).area;packedSym=P.symmetric_difference(S).area;inter=I.intersection(O).area;packOverlap=max(0,sum(z.area for z in packedByRole['inside']+packedByRole['outside'])-P.area)
 # Exact float32 shared edge-pair counts and original union boundary classification; any unmatched interior edge is a crack/T-junction HOLD.
 edges=collections.defaultdict(list)
 for aa,bb,role,ord in edgeRows: edges[tuple(sorted((aa,bb)))].append((aa,bb,role,ord))
 interiorUnmatched=[];nonManifold=[];opposite=0;boundary=[];interfaces=0
 for key,ls in edges.items():
  line=LineString(key)
  if len(ls)==1:
   distance=max(S.boundary.distance(Point(key[0])),S.boundary.distance(Point(key[1])),S.boundary.distance(line.interpolate(.5,normalized=True)))
   if distance>2e-6:interiorUnmatched.append({'length':line.length,'distance':distance,'owners':[(x[2],x[3])for x in ls]})
   else:boundary.append(line)
  elif len(ls)==2:
   if ls[0][0]!=ls[1][1]or ls[0][1]!=ls[1][0]:nonManifold.append({'owners':[(x[2],x[3])for x in ls]})
   else:opposite+=1;interfaces+=ls[0][2]!=ls[1][2]
  else:nonManifold.append({'owners':[(x[2],x[3])for x in ls]})
 # Source union boundary T-junction check: new points in interior of original external boundary edge create possible adjacent untouched triangle raster T-junction.
 sourceOriginalKeys={tuple(x)for _,xy in sourceTriangles for x in xy};newBoundaryPoints={tuple(x)for l in boundary for x in l.coords if tuple(x)not in sourceOriginalKeys};newBoundaryPointDetails=[]
 for x in sorted(newBoundaryPoints):
  mind=min((Point(x).distance(LineString([xy[i],xy[(i+1)%3]])),ord)for ord,xy in sourceTriangles for i in range(3));newBoundaryPointDetails.append({'xy':x,'nearestOriginalEdgeError_m':mind[0],'sourceOrdinal':mind[1]})
 # Adjacent untouched p1 faces: actual original retained primitive9p1 index list, geometric adjacency even if vertex IDs duplicated.
 unchanged=d['meshes'][9]['primitives'][1];oi=ac(d,b,unchanged['indices']).reshape(-1,3);tj=[]
 for z in newBoundaryPointDetails:
  x=np.array(z['xy']);found=[]
  for i,ids in enumerate(oi):
   vv=v[ids].astype(float)
   if np.max(np.abs(vv[:,2]-.4))>.0005:continue
   for k in range(3):
    aa=vv[k,:2];bb=vv[(k+1)%3,:2];ab=bb-aa;tt=float((x-aa)@ab/(ab@ab))if ab@ab>0 else 0
    if 1e-6<tt<1-1e-6 and np.linalg.norm(x-(aa+tt*ab))<2e-6:found.append(i);break
  if found:tj.append({'xy':z['xy'],'adjacentRetainedP1TriangleOrdinals':found})
 report={'status':'ANALYTIC_SUPPORT_SPLIT_CHECK','inputSHA':PIN,'sourceTriangles':27,'sourceArea':S.area,'insideAnalyticArea':sum(p.area for p in doubleByRole['inside']),'outsideAnalyticArea':sum(p.area for p in doubleByRole['outside']),'analyticUnionSymDiffArea':analytic,'packedUnionSymDiffArea':packedSym,'packedInsideOutsideOverlapArea':inter,'packedOverlapArea':packOverlap,'packedInsideOutsideScopeLeakArea':insideLeak,'packedOutsideInsideScopeLeakArea':outsideLeak,'maxFloat32XYQuantization_m':maxXY,'maxUVInterpolationAtPackedXYError':maxUV,'minPackedTriangleArea_m2':minArea,'interiorEdgePairsOpposite':opposite,'supportInterfaceEdgePairs':interfaces,'unmatchedInteriorEdges':interiorUnmatched,'nonManifoldOrWindingEdges':nonManifold,'newPointsOnOriginalSelectedUnionBoundary':newBoundaryPointDetails,'adjacentUntouchedRetainedP1TJunctions':tj,'sourceNormalsExactlyConstant':[0,0,1],'sourceZFloat32':float(v[ix[0,0],2]),'insideTriangles':len(packedByRole['inside']),'outsideTriangles':len(packedByRole['outside']),'triangleQA':qa,'rows':candidateRows}
 # Strict geometry scope: no cracks or T-junctions on retained adjacent faces. Floating precision alone must remain bounded and disclosed.
 report['originalSupportAreaOnSelected']=ORIGINAL_SUPPORT.intersection(S).area;report['erodedSupportAreaChangeOnSelected']=ORIGINAL_SUPPORT.intersection(S).area-SUPPORT.intersection(S).area;report['snappedX']=SNAPPED_X;report['guaranteedNoSupportExpansion']=SUPPORT.difference(ORIGINAL_SUPPORT).area;report['packedOutsideOriginalSupportArea']=I.difference(ORIGINAL_SUPPORT).area;report['passPackedTopology']=not interiorUnmatched and not nonManifold and not tj and inter<1e-8 and packOverlap<1e-7 and packedSym<1e-5 and insideLeak<1e-5 and outsideLeak<1e-5
 dest=a.outdir/'native-p1-support-eroded-alternative-geometric-qa.json';assert not dest.exists();dest.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items()if k not in ['triangleQA','rows','newPointsOnOriginalSelectedUnionBoundary']},indent=2))
 if not report['passPackedTopology']:return # HOLD, no GLB when proof fails.
 blob=bytearray(b);prims={}
 for role,attr in storage.items():
  attrs={k:add(d,blob,np.asarray(arr,dtype='<f4'),'VEC2'if k=='TEXCOORD_0'else 'VEC3')for k,arr in attr.items()};count=len(attr['POSITION']);assert count%3==0;ind=add(d,blob,np.arange(count,dtype='<u4').reshape(-1,1),'SCALAR');prims[role]={'attributes':attrs,'indices':ind,'material':73 if role=='inside'else 11}
 d['meshes'][9]['primitives'][pi]=prims['inside'];outsidePi=len(d['meshes'][9]['primitives']);d['meshes'][9]['primitives'].append(prims['outside']);blob.extend(b'\0'*(-len(blob)%4));d['buffers'][0]['byteLength']=len(blob);j=json.dumps(d,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*(-len(j)%4);out=struct.pack('<4sII',b'glTF',2,28+len(j)+len(blob))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(blob),b'BIN\0')+blob;h=sha(out);dest=a.outdir/f'native-scene-v3-red45-neutral-private-eroded-support-r1-{h[:12]}.glb';assert not dest.exists();dest.write_bytes(out);assert sha(a.private.read_bytes())==PIN
 transport={'status':'NEUTRAL_SUPPORT_SUBDIVISION_ONLY','inputSHA':PIN,'candidateSHA':h,'candidateFilename':dest.name,'candidateBytes':len(out),'candidatePrefix':28+len(j),'range196608Margin':196608-28-len(j),'nextBounded64KiBRange':((28+len(j)+65535)//65536)*65536,'inputBinPrefixExact':True,'inputBinBytes':len(b),'addedBytes':len(blob)-len(b),'insidePrimitive':pi,'outsidePrimitive':outsidePi,'insideMaterial':73,'outsideMaterial':11,'insideTriangles':report['insideTriangles'],'outsideTriangles':report['outsideTriangles'],'sourceSelectedTriangles':27,'sourcePrimitiveCount':sum(len(z['primitives'])for z in old['meshes']),'candidatePrimitiveCount':sum(len(z['primitives'])for z in d['meshes']),'candidateRows':candidateRows,'noGain':True,'noWestOrRouteChanges':True};(a.outdir/'native-p1-support-subdivision-manifest.json').write_text(json.dumps(transport,indent=2)+'\n');print(json.dumps({k:v for k,v in transport.items()if k!='candidateRows'},indent=2))
if __name__=='__main__':main()


