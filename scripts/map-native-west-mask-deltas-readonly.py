import argparse,runpy,pathlib,json,numpy as np,collections,hashlib,subprocess
REPO=pathlib.Path(__file__).resolve().parents[1]
K=runpy.run_path(str(REPO/'scripts/west-first-bay-red-native-mapping-readonly.py'));root=K['ROOT'];load=K['load'];acc=K['acc'];inst=K['instances'];world=K['world'];sig=K['signature'];pins=K['PINS'];
ap=argparse.ArgumentParser();ap.add_argument('--standalone-checkout',required=True,type=pathlib.Path);ap.add_argument('--out',required=True,type=pathlib.Path);args=ap.parse_args();assert not args.out.exists();base=json.loads((root/'src/three/externalGeometryV3Manifest.json').read_text());other=args.standalone_checkout;v3=json.loads(subprocess.check_output(['git','-C',str(other),'show','154e613:src/three/westCornerReviewManifest.json']));assert hashlib.sha256(subprocess.check_output(['git','-C',str(other),'show','154e613:src/three/westCornerReviewManifest.json'])).hexdigest()=='07564ed598c32408bc1b6857008712386218abf6265d0a6f3d882a60b6368159'
sd,sb,*_=load(root/'public/stage/plain.glb',pins['plain']);od,ob,*_=load(other/'public/hybrid/side-rear-geometry-overlay.glb','e9c5874e249888a559f2620ca01a09061f27a5aa5a3e2e70a35dffd4cb298806');nd,nb,*_=load(root/'public/hybrid/canonical-review/native-scene-v3-packed.glb',pins['native']);targets=collections.defaultdict(list);delta=[]
for key,source,d,b in [('canonicalMasks','canonical',sd,sb),('overlayMasks','overlay',od,ob)]:
 prev={(x['mesh'],x['primitive']):x for x in base.get(key,[])};later={(x['mesh'],x['primitive']):x for x in v3.get(key,[])};assert set(prev)<=set(later)
 for (m,p),x in later.items():
  q=prev.get((m,p),{'triangles':[],'expectedTriangles':x['expectedTriangles']});assert q['expectedTriangles']==x['expectedTriangles']and set(q['triangles'])<=set(x['triangles']);new=sorted(set(x['triangles'])-set(q['triangles']));
  if not new:continue
  nodes=[(n,T)for n,mi,T in inst(d)if mi==m];assert len(nodes)==1;n,T=nodes[0];pr=d['meshes'][m]['primitives'][p];ix=acc(d,b,pr['indices']).reshape(-1,3);pos=world(acc(d,b,pr['attributes']['POSITION']),T);assert len(ix)==x['expectedTriangles'];delta.append(dict(source=source,mesh=m,primitive=p,sourceNode=n,sourceName=d['nodes'][n].get('name'),expectedTriangles=len(ix),newMasks=len(new),ordinals=new,material=d['materials'][pr['material']].get('name')))
  for ord in new:
   rows=pos[ix[ord]];targets[sig(rows)].append(dict(source=source,mesh=m,primitive=p,ordinal=ord,sourceNode=n,sourceIds=ix[ord].tolist(),world=rows,matches=[]))
assert sum(x['newMasks']for x in delta if x['source']=='canonical')==188;assert sum(x['newMasks']for x in delta if x['source']=='overlay')==1048
checked=0
for n,m,T in inst(nd):
 for p,q in enumerate(nd['meshes'][m]['primitives']):
  if q.get('mode',4)!=4:continue
  ix=acc(nd,nb,q['indices']).reshape(-1,3);pos=world(acc(nd,nb,q['attributes']['POSITION']),T)
  for o,ids in enumerate(ix):
   checked+=1;w=pos[ids];s=sig(w)
   if s not in targets:continue
   for t in targets[s]:
    # exact winding cyclic permutation, not reflection
    err=[float(np.max(np.abs(w-np.roll(t['world'],k,axis=0))))for k in range(3)];reverr=[float(np.max(np.abs(w-np.roll(t['world'][::-1],k,axis=0))))for k in range(3)];t['matches'].append(dict(nativeNode=n,nativeMesh=m,nativePrimitive=p,nativeOrdinal=o,nativeIds=ids.tolist(),sameWindingCyclicMaxError=min(err),cyclicPermutation=err.index(min(err)),reverseWindingMaxError=min(reverr),directMaxError=err[0],nativeMaterial=nd['materials'][q['material']].get('name'),nativeMaterialIndex=q['material'],nativeAttributes=sorted(q['attributes'])))
rows=[];stats={};nativeOwned=collections.defaultdict(list)
for group in targets.values():
 for t in group:
  t.pop('world');rows.append(t);s=t['source'];z=stats.setdefault(s,collections.Counter());z['total']+=1;matches=t['matches'];z['unique']+=len(matches)==1;z['missing']+=len(matches)==0;z['ambiguous']+=len(matches)>1
  if len(matches)==1:
   q=matches[0];z['sameWindingExact']+=q['sameWindingCyclicMaxError']==0;z['sameWindingWithin1um']+=q['sameWindingCyclicMaxError']<=1e-6;z['directExact']+=q['directMaxError']==0;z['sameOrdinal']+=q['nativeOrdinal']==t['ordinal'];nativeOwned[(q['nativeMesh'],q['nativePrimitive'],q['nativeOrdinal'])].append((t['source'],t['mesh'],t['primitive'],t['ordinal']))
redpath=REPO/'docs/qa/west-first-bay-lookdev-2026-12-23/native-expanded-45-mapping-aggregate.json';red=json.loads(redpath.read_text());redids={tuple(x['native'][1:])for x in red['mappingRows']};overlap=[key for key in nativeOwned if key in redids];duplicates={str(k):v for k,v in nativeOwned.items()if len(v)>1};roles=[]
for q in delta:
 rr=[x for x in rows if (x['source'],x['mesh'],x['primitive'])==(q['source'],q['mesh'],q['primitive'])];counts=collections.Counter((x['matches'][0]['nativeMesh'],x['matches'][0]['nativePrimitive'],x['matches'][0]['nativeMaterialIndex'])for x in rr if len(x['matches'])==1);roles.append({**q,'matchedUnique':sum(len(x['matches'])==1 for x in rr),'missing':sum(not x['matches']for x in rr),'ambiguous':sum(len(x['matches'])>1 for x in rr),'nativeRoleCounts':[{'mesh':m,'primitive':p,'material':mat,'count':v}for (m,p,mat),v in counts.items()]})
assets=[]
for ent in v3['add'][7:]:
 path=other/'public'/ent['url'][1:];a,ab,al,_=load(path,ent['sha256']);assert al==ent['bytes'];ps=[]
 for j,x in enumerate(a['materials']):
  ps.append(dict(material=j,name=x.get('name'),pbr=x.get('pbrMetallicRoughness'),normal=x.get('normalTexture'),occlusion=x.get('occlusionTexture'),extensions=list(x.get('extensions',{}))))
 assets.append(dict(url=ent['url'],sha256=ent['sha256'],bytes=al,triangles=sum(len(acc(a,ab,p['indices']).reshape(-1,3))for mesh in a['meshes']for p in mesh['primitives']),extensionsUsed=a.get('extensionsUsed',[]),extensionsRequired=a.get('extensionsRequired',[]),externalURIs=[z.get('uri')for z in a.get('images',[])+a.get('buffers',[])if z.get('uri')],imageCount=len(a.get('images',[])),materials=ps,primitiveAttributeSets=sorted(set(tuple(sorted(p['attributes']))for mesh in a['meshes']for p in mesh['primitives']))))
out=dict(status='READ_ONLY_NATIVE_WEST_MASK_MAPPING_AND_SCOPE',nativeSHA=pins['native'],globallyChecked=checked,manifestSHA='07564ed598c32408bc1b6857008712386218abf6265d0a6f3d882a60b6368159',stats=stats,duplicateNativeTargets=duplicates,overlapWithRed45=overlap,roleInventory=roles,westAssets=assets,rows=rows);file=args.out;file.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps({'stats':stats,'duplicates':len(duplicates),'overlapRed':overlap,'roleCounts':[{k:v for k,v in q.items()if k!='ordinals'}for q in roles],'assetSummary':[{k:v for k,v in z.items()if k!='materials'}for z in assets]},indent=2))
