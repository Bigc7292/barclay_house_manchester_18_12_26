import argparse,runpy,pathlib,json,collections,numpy as np,hashlib
REPO=pathlib.Path(__file__).resolve().parents[1]
K=runpy.run_path(str(REPO/'scripts/west-first-bay-red-native-mapping-readonly.py'));r=K['ROOT'];load=K['load'];ac=K['acc'];world=K['world'];inst=K['instances'];nd,nb,*_=load(r/'public/hybrid/canonical-review/native-scene-v3-packed.glb',K['PINS']['native']);j=json.loads((r/'docs/qa/west-first-bay-lookdev-2026-12-23/native-west-mask-mapping-aggregate.json').read_text());
ap=argparse.ArgumentParser();ap.add_argument('--standalone',required=True,type=pathlib.Path);ap.add_argument('--out',required=True,type=pathlib.Path);args=ap.parse_args();assert not args.out.exists();p=args.standalone;targets=collections.defaultdict(list);nativeInst={m:T for _,m,T in inst(nd)};groups=collections.defaultdict(list)
for x in j['mappingRows']:groups[(x['source'],x['sourceMesh'],x['sourcePrimitive'])].append(x)
for key,rows in groups.items():
 for x in rows:
  mi,pi,o=x['nativeMesh'],x['nativePrimitive'],x['nativeOrdinal'];q=nd['meshes'][mi]['primitives'][pi];ids=ac(nd,nb,q['indices']).reshape(-1,3)[o];wv=world(ac(nd,nb,q['attributes']['POSITION']),nativeInst[mi])[ids];attrs={k:ac(nd,nb,q['attributes'][k])[ids].astype(float)for k in q['attributes'] if k not in ['POSITION']};targets[key].append((x,wv,attrs,q['material']))

def imagehash(d,b,mat):
 z=d['materials'][mat].get('pbrMetallicRoughness',{}).get('baseColorTexture');
 if z is None:return None
 im=d['images'][d['textures'][z['index']]['source']];v=d['bufferViews'][im['bufferView']];s=v.get('byteOffset',0);return hashlib.sha256(b[s:s+v['byteLength']]).hexdigest()

def source_match(tri,targets,mins,maxs):
 out=[]
 eligible=np.flatnonzero(np.all(mins<=tri.min(0)+1e-5,axis=1)&np.all(maxs>=tri.max(0)-1e-5,axis=1))
 for i in eligible:
  x,w,attrs,mat=targets[i]
  B=np.stack([w[1]-w[0],w[2]-w[0]],axis=1);W=np.linalg.lstsq(B,(tri-w[0]).T,rcond=None)[0].T;weights=np.column_stack([1-W.sum(1),W]);error=float(np.max(np.linalg.norm(weights@w-tri,axis=1)))
  if error<=1e-5 and weights.min()>=-1e-4 and weights.max()<=1+1e-4:out.append((x,weights,attrs,mat,error))
 return out

records=[];cases=[('wall',j['westAssets'][0]),('slab',j['westAssets'][1]),('retained',j['westAssets'][2])]
for label,z in cases:
 d,b,*_=load(p/'public'/z['url'][1:],z['sha256']);
 for node,m,T in inst(d):
  name=d['nodes'][node].get('name');extra=d['nodes'][node].get('extras',{});
  for pi,q in enumerate(d['meshes'][m]['primitives']):
   mat=d['materials'][q['material']].get('name');
   if label=='retained':
    if not name.startswith('Retained '):continue
    key=('canonical'if 'canonical' in name else 'overlay',extra['sourceMesh'],extra['sourcePrimitive']);pool=targets[key]
   elif label=='wall':
    if mat not in ('Concrete_block','Concrete_block.001'):continue
    key=('canonical',25 if mat=='Concrete_block'else 34,0);pool=targets[key]
   else:key=('canonical','slabs',0);pool=sum((targets['canonical',m,0]for m in [16,20,24]),[])
   pos=world(ac(d,b,q['attributes']['POSITION']),T);ix=ac(d,b,q['indices']).reshape(-1,3);nativeAttrs=collections.Counter();uvdiff=[];unique=miss=amb=0;maxerr=0.;mats=collections.Counter();imagePairs=set();factorPairs=set();triangleRows=[]
   mins=np.array([q[1].min(0)for q in pool]);maxs=np.array([q[1].max(0)for q in pool])
   auv=ac(d,b,q['attributes']['TEXCOORD_0']).astype(float)if 'TEXCOORD_0'in q['attributes']else None
   for i,ids in enumerate(ix):
    hit=source_match(pos[ids],pool,mins,maxs);miss+=len(hit)==0;amb+=len(hit)>1
    if len(hit)!=1:continue
    unique+=1;x,W,attrs,nmat,error=hit[0];maxerr=max(maxerr,error);mats[nmat]+=1;nativeAttrs.update(attrs.keys());imagePairs.add((imagehash(d,b,q['material']),imagehash(nd,nb,nmat)));factorPairs.add((tuple(d['materials'][q['material']].get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])),tuple(nd['materials'][nmat].get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1]))));diff=None
    if auv is not None and 'TEXCOORD_0'in attrs:diff=float(np.max(np.abs(auv[ids]-W@attrs['TEXCOORD_0'])));uvdiff.append(diff)
    triangleRows.append(dict(fragmentTriangle=i,sourceNativeMesh=x['nativeMesh'],sourceNativePrimitive=x['nativePrimitive'],sourceNativeOrdinal=x['nativeOrdinal'],barycentricWorldResidual_m=error,UV0MaxDifference=diff,nativeMaterial=nmat))
   records.append(dict(label=label,node=name,primitive=pi,addInMaterial=mat,triangles=len(ix),uniqueNativeSourceTriangle=unique,noSingleSourceTriangle=miss,ambiguous=amb,maxPlaneResidual_m=maxerr,nativeMaterialCounts=mats,nativeAttrsCounts=nativeAttrs,baseColorImageHashPairs=sorted(imagePairs,key=str),baseColorFactorPairs=sorted(factorPairs,key=str),uv0Compared=len(uvdiff),uv0MaxDifference=max(uvdiff,default=None),uv0MedianDifference=float(np.median(uvdiff))if uvdiff else None,trianglesDetail=triangleRows))
out={'status':'READ_ONLY_RETAINED_FRAGMENT_NATIVE_MATERIAL_UV_HOLD','nativeSHA':K['PINS']['native'],'geometricToleranceWorld_m':1e-5,'barycentricTolerance':1e-4,'rows':records,'jambCapsNewSurfacesExcluded':252,'design':'For each protected retained fragment, intersect against exact removed native source triangles in plane, split along original native triangulation and use native material and exact barycentric UV0/COLOR0/normal/tangent on each piece. For source triangle crossings, split before sampling attrs; no extrapolation across atlas seams. Keep cap surfaces at verified jamb separate (new surface) and west masonry/arch review side separate. Preserve exact nonmasked primitives and source atlas bytes.'};file=args.out;file.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps([ {k:v for k,v in row.items()if k not in ['trianglesDetail','baseColorImageHashPairs','baseColorFactorPairs','nativeAttrsCounts']}for row in records],indent=2))
