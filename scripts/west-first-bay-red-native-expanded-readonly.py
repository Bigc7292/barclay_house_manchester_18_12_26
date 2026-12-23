"""Audit only: expands rear_pbr's read-only 12-target decoder to exact 33 new canonical targets and native atlas overlap."""
import runpy, pathlib,json,collections,math,hashlib,io,argparse,numpy as np
from shapely.geometry import Polygon, box
from shapely.ops import unary_union,transform
from shapely.affinity import affine_transform
from shapely.strtree import STRtree
from PIL import Image
REPO=pathlib.Path(__file__).resolve().parents[1]
ap=argparse.ArgumentParser();ap.add_argument('--out',required=True,type=pathlib.Path);args=ap.parse_args();assert not args.out.exists()
K=runpy.run_path(str(REPO/'scripts/west-first-bay-red-native-mapping-readonly.py'))
load=K['load'];acc=K['acc'];pins=K['PINS'];root=K['ROOT'];instances=K['instances'];world=K['world'];sig=K['signature'];describe=K['describe'];sha=K['sha']
sd,sb,*_=load(root/'public/stage/plain.glb',pins['plain']);nd,nb,nl,prefix=load(root/'public/hybrid/canonical-review/native-scene-v3-packed.glb',pins['native']);assert sha((root/'public/stage/plain.ao.bin').read_bytes())==pins['ao'];assert sha((root/'public/stage/plain.ao.json').read_bytes())==pins['aoLayout'];si=list(instances(sd));ni=list(instances(nd));
new={(21,0):[226,227],(19,0):[262,263],(2,0):[32,33],(9,1):[184,185,186,188,190,191,193,194,195,196,307,308,309,310,311,314,442,443,444,445,446,447,448,449,450,451,452]}
old={(mi,pi):[x for pair in pairs for x in pair]for (mi,pi),pairs in K['TARGETS'].items()};assert sum(map(len,new.values()))==33 and sum(map(len,old.values()))==12
targets={};allsel={};attrs=[]
for group,tt in [('new',new),('prior',old)]:
 for (mi,pi),ords in tt.items():
  n,T=next((n,T)for n,m,T in si if m==mi);p=sd['meshes'][mi]['primitives'][pi];q=nd['meshes'][mi]['primitives'][pi];pos=acc(sd,sb,p['attributes']['POSITION']);ix=acc(sd,sb,p['indices']).reshape(-1,3);wp=world(pos,T);nx=acc(nd,nb,q['indices']).reshape(-1,3);assert np.array_equal(ix,nx)
  sa=describe(sd,sb,p);na=describe(nd,nb,q);attrs.append(dict(group=group,mesh=mi,primitive=pi,sourceTriangles=len(ix),nativeTriangles=len(nx),selected=len(ords),fullIndexExact=True,common={k:sa[k]['packedValuesSHA']==na[k]['packedValuesSHA']for k in sa.keys()&na.keys()},sourceOnly=sorted(sa.keys()-na.keys()),nativeOnly=sorted(na.keys()-sa.keys())))
  for t in ords:
   v=wp[ix[t]];s=sig(v);assert s not in targets; targets[s]=dict(group=group,srcNode=n,mesh=mi,primitive=pi,ordinal=t,sourceIds=ix[t].tolist(),world=v,local=pos[ix[t]].tolist(),matches=[]);allsel[mi,pi,t]=group
atlaspolys=[];atlaskeys=[];atlastex=38;atlasimg=nd['textures'][atlastex]['source'];im=nd['images'][atlasimg];vv=nd['bufferViews'][im['bufferView']];payload=nb[vv.get('byteOffset',0):vv.get('byteOffset',0)+vv['byteLength']];img=Image.open(io.BytesIO(payload));size=img.size
checked=0
for n,mi,T in ni:
 for pi,p in enumerate(nd['meshes'][mi]['primitives']):
  if p.get('mode',4)!=4:continue
  pos=acc(nd,nb,p['attributes']['POSITION']);ix=acc(nd,nb,p['indices']).reshape(-1,3);wp=world(pos,T);m=nd['materials'][p['material']];tex=m.get('pbrMetallicRoughness',{}).get('baseColorTexture',{}).get('index');uv=acc(nd,nb,p['attributes']['TEXCOORD_0'])if 'TEXCOORD_0'in p['attributes']else None
  usesatlas=tex is not None and nd['textures'][tex]['source']==atlasimg
  for t,ids in enumerate(ix):
   checked+=1;v=wp[ids];s=sig(v)
   if usesatlas:
    poly=Polygon(uv[ids]);
    if poly.is_valid and poly.area>1e-14: atlaspolys.append(poly);atlaskeys.append((n,mi,pi,t,p['material']))
   if s not in targets:continue
   item=targets[s];item['matches'].append(dict(node=n,mesh=mi,primitive=pi,ordinal=t,ids=ids.tolist(),worldError=float(np.max(np.abs(v-item['world']))),nativeUV0=uv[ids].tolist()if uv is not None else None,nativeUV1='TEXCOORD_1'in p['attributes'],nativeMaterial=p['material'],nativeTexture=tex,nativeImage=nd['textures'][tex]['source']if tex is not None else None,worldNormal=(np.cross(v[1]-v[0],v[2]-v[0])/np.linalg.norm(np.cross(v[1]-v[0],v[2]-v[0]))).tolist()))
rows=[]
for item in targets.values():
 assert len(item['matches'])==1; match=item['matches'][0];assert match['worldError']==0 and match['ids']==item['sourceIds'] and (match['mesh'],match['primitive'],match['ordinal'])==(item['mesh'],item['primitive'],item['ordinal']); item.pop('world');rows.append(item)
# Map only the nonzero gradient support of exact p1 local rectangles into the native atlas.
rect=unary_union([box(0,6.35,1.177,19.62),box(0,16.35,4.15,16.80),box(0,16.98,4.15,17.44)]);selected=[r for r in rows if r['group']=='new'and(r['mesh'],r['primitive'])==(9,1)]
regions=[];full=[];det=[];localarea=0.;uvsupport=[];mapped_by_id={}
for r in selected:
 lp=np.array(r['local']);uv=np.array(r['matches'][0]['nativeUV0']);assert np.all(np.abs(lp[:,2]-.4)<.0005);poly=Polygon(lp[:,:2]);assert poly.is_valid and poly.area>1e-9
 M=np.linalg.solve(np.column_stack((lp[:,:2],np.ones(3))),uv); x,y=M.T;am=[x[0],x[1],y[0],y[1],x[2],y[2]];mask=poly.intersection(rect);assert mask.area>1e-10
 mapped=affine_transform(mask,am);allmapped=affine_transform(poly,am);assert mapped.is_valid and mapped.area>1e-14 and abs(allmapped.area-Polygon(uv).area)<1e-8
 regions.append(mapped);full.append(allmapped);localarea+=mask.area;mapped_by_id[r['ordinal']]=mapped;det.append(float(np.linalg.det(M[:2,:])))
 uvsupport.append(dict(ordinal=r['ordinal'],localBounds=mask.bounds,localArea=mask.area,uvBounds=mapped.bounds,uvArea=mapped.area,wholeTriangleUVArea=allmapped.area,affineFromLocalXY=am))
U=unary_union(regions);F=unary_union(full);T=STRtree(atlaspolys);selids=set(r['ordinal']for r in selected);outside=[];othernew=[];selected_overlap=[];near=[]
for i in T.query(U):
 key=atlaskeys[i];p=atlaspolys[i];area=U.intersection(p).area
 if area<1e-14:continue
 n,m,pr,t,material=key
 if (m,pr)==(9,1)and t in selids:continue
 info=dict(node=n,mesh=m,primitive=pr,ordinal=t,material=material,intersectionAreaUV=area,intersectionPixelsApprox=area*size[0]*size[1]);(othernew if (m,pr,t)in allsel else outside).append(info)
# Isolating selected p1 in clone atlas: check same UV used by another selected face outside that other face's mask.
for r in selected:
 t=r['ordinal'];own=mapped_by_id[t];others=unary_union([mapped_by_id[x]for x in selids if x!=t]);fullpoly=Polygon(r['matches'][0]['nativeUV0']);a=others.intersection(fullpoly.difference(own)).area
 if a>1e-14:selected_overlap.append(dict(ordinal=t,otherMaskHitsOwnUnmarkedUVArea=a,pixels=a*size[0]*size[1]))
# Approximate filter apron around touched UV, report actual overlap to protected triangles even if area zero.
apron=U.buffer(2/max(size));
for i in T.query(apron):
 key=atlaskeys[i];n,m,pr,t,material=key
 if (m,pr)==(9,1)and t in selids:continue
 a=apron.intersection(atlaspolys[i]).area
 if a>1e-14:near.append(dict(mesh=m,primitive=pr,ordinal=t,area=a,selected=(m,pr,t)in allsel))
prior=json.loads((REPO/'docs/qa/west-first-bay-lookdev-2026-12-23/red-native-mapping-readonly.json').read_text());assert prior['nativeSHA']==pins['native'] and prior['all12UniqueExactWorldMatches']
report=dict(status='READ_ONLY_45_TARGET_MAPPING_PASS_NATIVE_APPEARANCE_HOLD',pins=pins,nativeBytes=nl,nativePrefix=prefix,globalNativeTriangles=checked,all33NewAnd12PriorUniqueExact=True,sourceWindingAndOrdinalsIdentical=True,attributeParity=attrs,rows=rows,atlas=dict(texture=atlastex,image=atlasimg,imageMime=im.get('mimeType'),imageSHA=sha(payload),dimensions=list(size),sampler=nd['textures'][atlastex].get('sampler'),atlasUsers=collections.Counter(str(k[4])for k in atlaskeys),atlasTrianglesAnalysed=len(atlaspolys),p1MaskLocalArea=localarea,p1MaskUVArea=U.area,p1MaskApproxTexelArea=U.area*size[0]*size[1],p1FullSelectedUVArea=F.area,individualMaskAreaSum=sum(x.area for x in regions),p1MaskUVBounds=U.bounds,maskWithinSelectedOverlap=selected_overlap,unmarkedNativeAtlasOverlap=outside,otherPriorOrNewSelectedAtlasOverlap=othernew,unmarkedApprox2TexelApronCount=sum(not x['selected']for x in near),apronOverlap=near,p1PerTriangle=uvsupport),priorWestScope={k:prior[k] for k in ['westStandaloneAddins','nativeWestReviewNamesFound','westAddinWorldTriangleOverlap','westReviewAlreadyInNative','nativeAppearanceEquivalentStandalone']})
out=args.out;out.write_text(json.dumps(report,indent=2)+'\n');print(json.dumps({k:v for k,v in report.items()if k not in ['rows','atlas','priorWestScope']},indent=2));print(json.dumps({k:v for k,v in report['atlas'].items()if k not in ['unmarkedNativeAtlasOverlap','otherPriorOrNewSelectedAtlasOverlap','apronOverlap','p1PerTriangle']},indent=2));print('unmarked overlaps',len(outside),'other selected overlap',len(othernew),'selected internal overlap',len(selected_overlap),'metadata',out)
